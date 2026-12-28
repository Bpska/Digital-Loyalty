-- Deduplicate any existing rows with the same (property_id, pack_hours), keeping the most recently updated row.
DELETE FROM "hourly_stay_configs" a
USING "hourly_stay_configs" b
WHERE a.id <> b.id
  AND a.property_id = b.property_id
  AND a.pack_hours = b.pack_hours
  AND (a.updated_at < b.updated_at OR (a.updated_at = b.updated_at AND a.id::text < b.id::text));

-- Enforce one hourly stay config row per (property_id, pack_hours) tier.
CREATE UNIQUE INDEX IF NOT EXISTS "hourly_stay_configs_property_id_pack_hours_key"
  ON "hourly_stay_configs" ("property_id", "pack_hours");
