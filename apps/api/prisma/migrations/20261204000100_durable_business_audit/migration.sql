-- Row events run in the transaction that changes the record, including nested
-- writes, bulk writes, offline acceptance, and background jobs.
CREATE INDEX IF NOT EXISTS audit_logs_business_request_idx ON audit_logs(business_id, request_id);
-- QR credentials previously lived inside audit JSON. Keep operational secrets in
-- a separate table so new audit events can always redact credentials.
CREATE TABLE IF NOT EXISTS branch_loyalty_credentials (
  branch_id uuid PRIMARY KEY REFERENCES branches(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  qr_payload text NOT NULL,
  token_hash char(64) NOT NULL
);
INSERT INTO branch_loyalty_credentials(branch_id, business_id, qr_payload, token_hash)
SELECT DISTINCT ON (a.entity_id) a.entity_id, a.business_id, a."after"->>'qrPayload', a."after"->>'tokenHash'
FROM audit_logs a JOIN branches b ON b.id = a.entity_id AND b.business_id = a.business_id
WHERE a.action = 'loyalty.qr.created' AND a."after"->>'tokenHash' ~ '^[a-f0-9]{64}$'
  AND a."after"->>'qrPayload' LIKE '{%'
ORDER BY a.entity_id, a.created_at DESC, a.id DESC
ON CONFLICT DO NOTHING;
CREATE OR REPLACE FUNCTION audit_safe_json(value jsonb) RETURNS jsonb
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE result jsonb; k text; v jsonb;
BEGIN
  IF value IS NULL THEN RETURN NULL; END IF;
  IF jsonb_typeof(value) = 'object' THEN
    result := '{}'::jsonb;
    FOR k, v IN SELECT * FROM jsonb_each(value) LOOP
      IF k ~* 'password|secret|token|otp|verification|private.?key|api.?key|authorization|cookie|(^|_)pin$|cvv|card.?number|document|kyc|passport|aadhaar|aadhar|base64|content|raw.?body|qr.?payload|^file$|^code$' THEN
        result := result || jsonb_build_object(k, '[REDACTED]');
      ELSE result := result || jsonb_build_object(k, audit_safe_json(v)); END IF;
    END LOOP;
    RETURN result;
  ELSIF jsonb_typeof(value) = 'array' THEN
    SELECT COALESCE(jsonb_agg(audit_safe_json(element)), '[]'::jsonb) INTO result
      FROM (SELECT element FROM jsonb_array_elements(value) AS element LIMIT 50) limited;
    RETURN result;
  ELSIF jsonb_typeof(value) = 'string' AND
      (length(value::text) > 2048 OR value #>> '{}' ~* '^data:') THEN
    RETURN to_jsonb('[CONTENT_OMITTED]'::text);
  END IF;
  RETURN value;
END $$;

-- Follow declared foreign keys for child records without business_id, such as
-- hotel room amenities. Never attribute a row using client supplied tenant data.
CREATE OR REPLACE FUNCTION audit_row_business(tbl regclass, row_data jsonb, depth int DEFAULT 0)
RETURNS uuid LANGUAGE plpgsql STABLE AS $$
DECLARE fk record; parent jsonb; resolved uuid;
BEGIN
  IF depth > 8 OR row_data IS NULL THEN RETURN NULL; END IF;
  IF tbl = 'businesses'::regclass THEN RETURN (row_data->>'id')::uuid; END IF;
  IF row_data->>'business_id' IS NOT NULL THEN
    IF row_data->>'business_id' ~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN
      RETURN (row_data->>'business_id')::uuid;
    END IF;
    SELECT id INTO resolved FROM businesses WHERE business_code = row_data->>'business_id';
    RETURN resolved;
  END IF;
  FOR fk IN
    SELECT c.confrelid AS parent_table, a.attname AS child_col, p.attname AS parent_col
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
    JOIN pg_attribute p ON p.attrelid = c.confrelid AND p.attnum = c.confkey[1]
    WHERE c.conrelid = tbl AND c.contype = 'f' AND cardinality(c.conkey) = 1
      AND c.confrelid <> tbl AND c.confrelid <> 'users'::regclass
  LOOP
    IF row_data->>fk.child_col IS NULL THEN CONTINUE; END IF;
    EXECUTE format('SELECT to_jsonb(p) FROM %s p WHERE %I::text = $1', fk.parent_table::regclass, fk.parent_col)
      INTO parent USING row_data->>fk.child_col;
    resolved := audit_row_business(fk.parent_table, parent, depth + 1);
    IF resolved IS NOT NULL THEN RETURN resolved; END IF;
  END LOOP;
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION capture_business_row_audit() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE prior jsonb; current_row jsonb; row_data jsonb; biz uuid; code text;
  ctx jsonb; fields text[]; record_key text; actor uuid; request uuid;
BEGIN
  IF TG_OP <> 'INSERT' THEN prior := audit_safe_json(to_jsonb(OLD)); END IF;
  IF TG_OP <> 'DELETE' THEN current_row := audit_safe_json(to_jsonb(NEW)); END IF;
  IF TG_OP = 'UPDATE' AND
    (to_jsonb(OLD) - ARRAY['updated_at','last_seen_at','last_sync_cursor','last_used_at']) =
    (to_jsonb(NEW) - ARRAY['updated_at','last_seen_at','last_sync_cursor','last_used_at']) THEN RETURN NEW; END IF;
  row_data := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  biz := audit_row_business(TG_RELID, row_data);
  IF biz IS NULL THEN RETURN COALESCE(NEW, OLD); END IF;
  SELECT business_code INTO code FROM businesses WHERE id = biz;
  -- A parent delete may have removed the business already; retain its ledger ID.
  IF code IS NULL THEN SELECT business_code INTO code FROM allocated_business_codes WHERE business_id = biz; END IF;
  IF code IS NULL THEN RETURN COALESCE(NEW, OLD); END IF;
  ctx := COALESCE(NULLIF(current_setting('app.audit_context', true), ''), '{}')::jsonb;
  actor := NULLIF(ctx->>'actorId', '')::uuid;
  request := COALESCE(NULLIF(ctx->>'requestId', '')::uuid, gen_random_uuid());
  record_key := row_data->>'id';
  IF record_key IS NULL THEN
    SELECT jsonb_object_agg(a.attname, row_data->a.attname)::text INTO record_key
    FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
    WHERE c.conrelid = TG_RELID AND c.contype = 'p';
  END IF;
  SELECT COALESCE(array_agg(k ORDER BY k), ARRAY[]::text[]) INTO fields
    FROM (SELECT jsonb_object_keys(COALESCE(prior, '{}') || COALESCE(current_row, '{}')) AS k) keys
    WHERE (CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD)->k END) IS DISTINCT FROM
      (CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW)->k END) AND k NOT IN ('created_at', 'updated_at');
  INSERT INTO audit_logs (id, business_id, business_code, actor_id, actor_role,
    source_panel, action, entity_type, record_id, outcome, changed_fields,
    "before", "after", request_id, ip_address)
  VALUES (gen_random_uuid(), CASE WHEN EXISTS (SELECT 1 FROM businesses WHERE id = biz) THEN biz ELSE NULL END,
    code, actor, COALESCE(ctx->>'actorRole', 'SYSTEM'), COALESCE(ctx->>'sourcePanel', 'SYSTEM'),
    upper(TG_TABLE_NAME || '_' || TG_OP), TG_TABLE_NAME, left(record_key, 160), 'SUCCESS', fields,
    prior, current_row, request, NULLIF(ctx->>'ipAddress', '')::inet);
  RETURN COALESCE(NEW, OLD);
END $$;

CREATE OR REPLACE FUNCTION install_business_audit_triggers() RETURNS void LANGUAGE plpgsql AS $$ DECLARE tbl record;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('install_business_audit_triggers'));
  FOR tbl IN
    WITH RECURSIVE tenant_tables(oid) AS (
      SELECT 'businesses'::regclass::oid
      UNION SELECT attrelid FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE a.attname = 'business_id' AND NOT a.attisdropped AND c.relkind = 'r' AND n.nspname = current_schema()
      UNION SELECT c.conrelid FROM pg_constraint c JOIN tenant_tables t ON t.oid = c.confrelid WHERE c.contype = 'f'
    )
    SELECT t.oid::regclass AS name FROM tenant_tables t
    WHERE t.oid NOT IN ('audit_logs'::regclass, 'outbox_events'::regclass, 'idempotency_keys'::regclass, 'branch_loyalty_credentials'::regclass, 'allocated_business_codes'::regclass)
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_capture_business_audit ON %s', tbl.name);
    -- BEFORE DELETE lets child rows still resolve their parent foreign keys.
    EXECUTE format('CREATE TRIGGER trg_capture_business_audit AFTER INSERT OR UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION capture_business_row_audit()', tbl.name);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_capture_business_delete_audit ON %s', tbl.name);
    EXECUTE format('CREATE TRIGGER trg_capture_business_delete_audit BEFORE DELETE ON %s FOR EACH ROW EXECUTE FUNCTION capture_business_row_audit()', tbl.name);
  END LOOP;
END $$;
SELECT install_business_audit_triggers();

CREATE OR REPLACE FUNCTION enforce_business_audit_logs_append_only() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.business_id IS NOT NULL OR OLD.business_code IS NOT NULL THEN
    -- Only PostgreSQL's referential action may clear the deleted business FK.
    IF TG_OP = 'UPDATE' THEN
      IF pg_trigger_depth() > 1 AND NEW.business_id IS NULL AND OLD.business_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM businesses WHERE id = OLD.business_id)
        AND (to_jsonb(NEW) - 'business_id') = (to_jsonb(OLD) - 'business_id') THEN RETURN NEW; END IF;
    END IF;
    RAISE EXCEPTION 'Business audit logs are append-only';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;

CREATE OR REPLACE FUNCTION protect_allocated_business_codes() RETURNS trigger
LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Allocated Business IDs are permanent'; END $$;
DROP TRIGGER IF EXISTS trg_permanent_business_codes ON allocated_business_codes;
CREATE TRIGGER trg_permanent_business_codes BEFORE UPDATE OR DELETE ON allocated_business_codes
FOR EACH ROW EXECUTE FUNCTION protect_allocated_business_codes();

-- Cover scripts and nested business creates as well as the application allocator.
CREATE OR REPLACE FUNCTION reserve_inserted_business_code() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE reserved text;
BEGIN
  SELECT business_code INTO reserved FROM allocated_business_codes WHERE business_id = NEW.id;
  IF NEW.business_code IS NULL THEN
    IF reserved IS NULL THEN
      LOOP
        NEW.business_code := (100000000 + floor(random() * 900000000)::bigint)::text;
        INSERT INTO allocated_business_codes (business_code, business_id) VALUES (NEW.business_code, NEW.id)
          ON CONFLICT DO NOTHING RETURNING business_code INTO reserved;
        EXIT WHEN reserved IS NOT NULL;
        SELECT business_code INTO reserved FROM allocated_business_codes WHERE business_id = NEW.id;
        IF reserved IS NOT NULL THEN NEW.business_code := reserved; EXIT; END IF;
      END LOOP;
    ELSE NEW.business_code := reserved; END IF;
  END IF;
  IF reserved IS NULL THEN
    INSERT INTO allocated_business_codes (business_code, business_id) VALUES (NEW.business_code, NEW.id);
  ELSIF reserved <> NEW.business_code THEN RAISE EXCEPTION 'Business ID differs from permanent allocation'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_reserve_business_code ON businesses;
CREATE TRIGGER trg_reserve_business_code BEFORE INSERT ON businesses FOR EACH ROW EXECUTE FUNCTION reserve_inserted_business_code();

-- Existing services can still append semantic events directly. Enrich and
-- sanitize those events at the database boundary as well.
CREATE OR REPLACE FUNCTION enrich_business_audit_event() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ctx jsonb;
BEGIN
  IF NEW.business_id IS NULL THEN RETURN NEW; END IF;
  ctx := COALESCE(NULLIF(current_setting('app.audit_context', true), ''), '{}')::jsonb;
  SELECT business_code INTO NEW.business_code FROM businesses WHERE id = NEW.business_id;
  NEW.actor_id := COALESCE(NEW.actor_id, NULLIF(ctx->>'actorId', '')::uuid);
  NEW.actor_role := COALESCE(NEW.actor_role, ctx->>'actorRole', 'SYSTEM');
  IF NEW.source_panel = 'SYSTEM' THEN NEW.source_panel := COALESCE(ctx->>'sourcePanel', 'SYSTEM'); END IF;
  NEW.record_id := COALESCE(NEW.record_id, NEW.entity_id::text);
  NEW."before" := audit_safe_json(NEW."before");
  NEW."after" := audit_safe_json(NEW."after");
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_enrich_business_audit ON audit_logs;
CREATE TRIGGER trg_enrich_business_audit BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION enrich_business_audit_event();

-- Shared account changes affect every business in which the account is a member.
CREATE OR REPLACE FUNCTION capture_business_user_audit() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE member record; prior jsonb; current_row jsonb; ctx jsonb; fields text[];
BEGIN
  prior := audit_safe_json(to_jsonb(OLD));
  current_row := audit_safe_json(to_jsonb(NEW));
  IF to_jsonb(OLD) = to_jsonb(NEW) THEN RETURN NEW; END IF;
  ctx := COALESCE(NULLIF(current_setting('app.audit_context', true), ''), '{}')::jsonb;
  SELECT COALESCE(array_agg(k ORDER BY k), ARRAY[]::text[]) INTO fields
    FROM jsonb_object_keys(to_jsonb(OLD) || to_jsonb(NEW)) AS k
    WHERE to_jsonb(OLD)->k IS DISTINCT FROM to_jsonb(NEW)->k AND k NOT IN ('created_at', 'updated_at');
  FOR member IN SELECT DISTINCT m.business_id, b.business_code FROM memberships m
    JOIN businesses b ON b.id = m.business_id WHERE m.user_id = NEW.id AND m.deleted_at IS NULL
  LOOP
    INSERT INTO audit_logs(id, business_id, business_code, actor_id, actor_role, source_panel,
      action, entity_type, entity_id, record_id, outcome, changed_fields, "before", "after", request_id)
    VALUES(gen_random_uuid(), member.business_id, member.business_code, NULLIF(ctx->>'actorId', '')::uuid,
      COALESCE(ctx->>'actorRole', 'SYSTEM'), COALESCE(ctx->>'sourcePanel', 'SYSTEM'),
      'USER_UPDATE', 'User', NEW.id, NEW.id::text, 'SUCCESS', fields, prior, current_row,
      COALESCE(NULLIF(ctx->>'requestId', '')::uuid, gen_random_uuid()));
  END LOOP;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_capture_business_user_audit ON users;
CREATE TRIGGER trg_capture_business_user_audit AFTER UPDATE ON users FOR EACH ROW EXECUTE FUNCTION capture_business_user_audit();
