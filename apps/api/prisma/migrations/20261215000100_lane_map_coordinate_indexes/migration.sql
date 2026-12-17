CREATE INDEX "branches_lane_map_latitude_idx" ON "branches" ("latitude", "longitude")
WHERE "is_active" AND "deleted_at" IS NULL;

CREATE INDEX "branches_lane_map_longitude_idx" ON "branches" ("longitude", "latitude")
WHERE "is_active" AND "deleted_at" IS NULL;
