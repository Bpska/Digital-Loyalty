-- Lane Chat and Lane Vibe reviews move out of the branch record into their own tables.
CREATE TABLE lane_chat_threads (
  id              text PRIMARY KEY,
  business_id     uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  customer_id     text,
  customer_name   text NOT NULL,
  customer_phone  text,
  phone_digits    text,
  channel         text NOT NULL DEFAULT 'LANE_CHAT',
  type            text,
  unread_count    int  NOT NULL DEFAULT 0,
  last_message    text NOT NULL DEFAULT '',
  updated_at      timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lane_chat_threads_business_idx ON lane_chat_threads(business_id, updated_at DESC);
CREATE INDEX lane_chat_threads_customer_idx ON lane_chat_threads(customer_id, updated_at DESC);
CREATE INDEX lane_chat_threads_phone_idx ON lane_chat_threads(phone_digits);

CREATE TABLE lane_chat_messages (
  id           text NOT NULL,
  thread_id    text NOT NULL REFERENCES lane_chat_threads(id) ON DELETE CASCADE,
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  sender       text NOT NULL,
  sender_name  text,
  text         text NOT NULL DEFAULT '',
  type         text NOT NULL DEFAULT 'text',
  metadata     jsonb NOT NULL DEFAULT '{}'::jsonb,
  seen         boolean NOT NULL DEFAULT false,
  seen_at      timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (thread_id, id)
);
CREATE INDEX lane_chat_messages_thread_idx ON lane_chat_messages(thread_id, created_at DESC);
-- Inside a business, row security adds business_id to every query; this index answers both together.
CREATE INDEX lane_chat_messages_business_thread_idx ON lane_chat_messages(business_id, thread_id, created_at DESC);

CREATE TABLE lane_chat_statuses (
  id           text PRIMARY KEY,
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  media_url    text,
  expires_at   timestamptz NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  data         jsonb NOT NULL
);
CREATE INDEX lane_chat_statuses_business_idx ON lane_chat_statuses(business_id, created_at DESC);
CREATE INDEX lane_chat_statuses_expiry_idx ON lane_chat_statuses(expires_at);

CREATE TABLE lane_chat_campaigns (
  id           text PRIMARY KEY,
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  data         jsonb NOT NULL
);
CREATE INDEX lane_chat_campaigns_business_idx ON lane_chat_campaigns(business_id, created_at DESC);

CREATE TABLE lane_vibe_reviews (
  id           text PRIMARY KEY,
  business_id  uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  branch_id    uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  user_id      text,
  rating       numeric(3,1) NOT NULL,
  replied      boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  data         jsonb NOT NULL
);
CREATE INDEX lane_vibe_reviews_business_idx ON lane_vibe_reviews(business_id, created_at DESC);
CREATE INDEX lane_vibe_reviews_branch_idx ON lane_vibe_reviews(branch_id, created_at DESC);
CREATE INDEX lane_vibe_reviews_user_idx ON lane_vibe_reviews(user_id);
CREATE INDEX lane_vibe_reviews_recent_idx ON lane_vibe_reviews(created_at DESC);
CREATE INDEX lane_vibe_reviews_guest_idx ON lane_vibe_reviews((lower(btrim(data->>'guestName')))) WHERE user_id IS NULL;
CREATE INDEX lane_chat_messages_image_idx ON lane_chat_messages((metadata->>'imageUrl')) WHERE metadata->>'imageUrl' IS NOT NULL;

-- Copy what is stored today. Bad or missing dates must not stop the migration.
CREATE FUNCTION lane_safe_time(value text) RETURNS timestamptz LANGUAGE plpgsql AS $$
BEGIN RETURN value::timestamptz; EXCEPTION WHEN others THEN RETURN NULL; END $$;
CREATE FUNCTION lane_list(value jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN jsonb_typeof(value) = 'array' THEN value ELSE '[]'::jsonb END $$;

CREATE TEMP TABLE lane_old_threads AS
SELECT b.business_id, t.value AS thread,
       coalesce(t.value->>'id', 'chat-' || gen_random_uuid()) AS old_id,
       row_number() OVER (PARTITION BY t.value->>'id' ORDER BY b.is_primary DESC, b.created_at) AS copy
  FROM branches b CROSS JOIN LATERAL jsonb_array_elements(lane_list(b.metadata->'laneChat'->'threads')) t
 WHERE jsonb_typeof(t.value) = 'object';
ALTER TABLE lane_old_threads ADD COLUMN new_id text;
UPDATE lane_old_threads SET new_id = CASE WHEN copy = 1 THEN old_id ELSE old_id || '-' || copy END;

INSERT INTO lane_chat_threads (id, business_id, customer_id, customer_name, customer_phone, phone_digits, channel, type, unread_count, last_message, updated_at, created_at)
SELECT new_id, business_id, thread->>'customerId', coalesce(thread->>'customerName', 'Guest'), thread->>'customerPhone',
       nullif(right(regexp_replace(coalesce(thread->>'customerPhone', ''), '\D', '', 'g'), 10), ''),
       coalesce(thread->>'channel', 'LANE_CHAT'), thread->>'type',
       CASE WHEN thread->>'unreadCount' ~ '^\d{1,6}$' THEN (thread->>'unreadCount')::int ELSE 0 END,
       coalesce(thread->>'lastMessage', ''),
       coalesce(lane_safe_time(thread->>'updatedAt'), now()), coalesce(lane_safe_time(thread->>'updatedAt'), now())
  FROM lane_old_threads;

INSERT INTO lane_chat_messages (id, thread_id, business_id, sender, sender_name, text, type, metadata, seen, seen_at, created_at)
SELECT coalesce(m.value->>'id', 'msg-' || m.ordinality), o.new_id, o.business_id,
       coalesce(m.value->>'sender', 'BUSINESS'), m.value->>'senderName', coalesce(m.value->>'text', ''),
       coalesce(m.value->>'type', 'text'),
       CASE WHEN jsonb_typeof(m.value->'metadata') = 'object' THEN m.value->'metadata' ELSE '{}'::jsonb END,
       coalesce(m.value->>'seen' = 'true', false), lane_safe_time(m.value->>'seenAt'),
       coalesce(lane_safe_time(m.value->>'createdAt'), now())
  FROM lane_old_threads o CROSS JOIN LATERAL jsonb_array_elements(lane_list(o.thread->'messages')) WITH ORDINALITY m
 WHERE jsonb_typeof(m.value) = 'object'
ON CONFLICT DO NOTHING;

INSERT INTO lane_chat_statuses (id, business_id, media_url, expires_at, created_at, data)
SELECT coalesce(s.value->>'id', 'status-' || gen_random_uuid()), b.business_id, s.value->>'mediaUrl',
       coalesce(lane_safe_time(s.value->>'expiresAt'), lane_safe_time(s.value->>'createdAt') + interval '24 hours', now()),
       coalesce(lane_safe_time(s.value->>'createdAt'), now()), s.value
  FROM branches b CROSS JOIN LATERAL jsonb_array_elements(lane_list(b.metadata->'laneChat'->'statuses')) s
 WHERE jsonb_typeof(s.value) = 'object'
ON CONFLICT DO NOTHING;

INSERT INTO lane_chat_campaigns (id, business_id, created_at, data)
SELECT coalesce(c.value->>'id', 'camp-' || gen_random_uuid()), b.business_id,
       coalesce(lane_safe_time(c.value->>'createdAt'), now()), c.value
  FROM branches b CROSS JOIN LATERAL jsonb_array_elements(lane_list(b.metadata->'laneChat'->'campaigns')) c
 WHERE jsonb_typeof(c.value) = 'object'
ON CONFLICT DO NOTHING;

INSERT INTO lane_vibe_reviews (id, business_id, branch_id, user_id, rating, replied, created_at, data)
SELECT coalesce(r.value->>'id', 'vibe-' || gen_random_uuid()), b.business_id, b.id, r.value->>'userId',
       CASE WHEN r.value->>'rating' ~ '^\d(\.\d+)?$' THEN (r.value->>'rating')::numeric ELSE 5 END,
       coalesce(r.value->>'reply', '') <> '',
       coalesce(lane_safe_time(r.value->>'createdAt'), to_timestamp(substring(r.value->>'id' FROM '^vibe-(\d{13})')::bigint / 1000.0), b.updated_at),
       r.value
  FROM branches b CROSS JOIN LATERAL jsonb_array_elements(lane_list(b.metadata->'vibeReviews')) r
 WHERE jsonb_typeof(r.value) = 'object'
ON CONFLICT DO NOTHING;

-- The old copies are kept aside, in case anything needs to be checked or restored.
CREATE TABLE branch_lane_backup (
  branch_id    uuid PRIMARY KEY,
  business_id  uuid NOT NULL,
  metadata     jsonb NOT NULL,
  saved_at     timestamptz NOT NULL DEFAULT now()
);
INSERT INTO branch_lane_backup (branch_id, business_id, metadata)
SELECT id, business_id, jsonb_strip_nulls(jsonb_build_object('laneChat', metadata->'laneChat', 'vibeReviews', metadata->'vibeReviews'))
  FROM branches WHERE metadata ?| array['laneChat', 'vibeReviews'];
UPDATE branches SET metadata = metadata - 'laneChat' - 'vibeReviews' WHERE metadata ?| array['laneChat', 'vibeReviews'];

DROP TABLE lane_old_threads;
DROP FUNCTION lane_safe_time(text);
DROP FUNCTION lane_list(jsonb);
