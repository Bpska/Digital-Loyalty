ALTER TABLE hotel_rooms ADD COLUMN IF NOT EXISTS uses_own_media boolean NOT NULL DEFAULT false;
ALTER TABLE property_media_assets ADD COLUMN IF NOT EXISTS room_id uuid;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='property_media_assets_room_id_fkey') THEN
  ALTER TABLE property_media_assets ADD CONSTRAINT property_media_assets_room_id_fkey FOREIGN KEY (room_id) REFERENCES hotel_rooms(id) ON DELETE CASCADE ON UPDATE CASCADE;
 END IF;
END $$;
CREATE INDEX IF NOT EXISTS property_media_assets_room_id_sort_order_idx ON property_media_assets(room_id, sort_order);
