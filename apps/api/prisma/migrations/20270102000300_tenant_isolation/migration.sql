-- The row-level security policies were never applied, because the API connects as the table owner
-- and owners bypass them. Tenant transactions now switch to this restricted role (see
-- tenant-prisma.service.ts), so a query that forgets its business filter still sees one business only.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'heylane_app') THEN
    CREATE ROLE heylane_app NOLOGIN NOSUPERUSER NOBYPASSRLS;
  END IF;
END $$;
GRANT heylane_app TO CURRENT_USER;

GRANT USAGE ON SCHEMA public TO heylane_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO heylane_app;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO heylane_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO heylane_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO heylane_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO heylane_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO heylane_app;

-- Every other table that belongs to one business gets the same rule. Audit and outbox rows may
-- have no business (platform events), and stay writable for that case.
DO $$ DECLARE t record; own text; BEGIN
  FOR t IN
    SELECT c.relname AS name, a.attnotnull AS required
      FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'business_id' AND NOT a.attisdropped
     WHERE c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace AND NOT c.relrowsecurity
       AND a.atttypid = 'uuid'::regtype AND c.relname <> 'audit_logs'
  LOOP
    own := 'business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid';
    IF NOT t.required THEN own := '(business_id IS NULL OR ' || own || ')'; END IF;
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t.name);
    EXECUTE format('CREATE POLICY %I ON %I USING (%s) WITH CHECK (%s)', t.name || '_tenant_policy', t.name, own, own);
  END LOOP;
END $$;

-- Every policy filters on business_id, so each such table needs an index that starts with it.
DO $$ DECLARE t record; BEGIN
  FOR t IN
    SELECT c.oid, c.relname AS name, a.attnum
      FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'business_id' AND NOT a.attisdropped
     WHERE c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace AND c.relrowsecurity
       AND NOT EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = c.oid AND i.indkey[0] = a.attnum)
  LOOP
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I (business_id)', left(t.name, 45) || '_business_id_idx', t.name);
  END LOOP;
END $$;

-- The audit trail copies whole rows. Private chat messages must not be duplicated into it.
DO $$ DECLARE definition text; BEGIN
  SELECT pg_get_functiondef('install_business_audit_triggers()'::regprocedure) INTO definition;
  EXECUTE replace(definition, '''allocated_business_codes''::regclass)',
    '''allocated_business_codes''::regclass, to_regclass(''lane_chat_threads''), to_regclass(''lane_chat_messages''), to_regclass(''lane_chat_statuses''), to_regclass(''branch_lane_backup''))');
END $$;
SELECT install_business_audit_triggers();
