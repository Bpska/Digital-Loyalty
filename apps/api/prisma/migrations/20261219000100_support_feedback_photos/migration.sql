CREATE TABLE "hl_support_ticket_photos" (
  "id" UUID NOT NULL,
  "ticket_id" UUID NOT NULL,
  "mime_type" VARCHAR(32) NOT NULL,
  "bytes" BYTEA NOT NULL,
  CONSTRAINT "hl_support_ticket_photos_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "hl_support_ticket_photos_ticket_id_fkey"
    FOREIGN KEY ("ticket_id") REFERENCES "hl_support_tickets"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "hl_support_ticket_photos_ticket_id_idx"
  ON "hl_support_ticket_photos"("ticket_id");
