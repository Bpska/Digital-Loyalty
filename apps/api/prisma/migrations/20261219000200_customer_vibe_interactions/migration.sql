CREATE TABLE "hl_customer_vibe_reactions" (
  "review_id" VARCHAR(120) NOT NULL,
  "user_id" UUID NOT NULL,
  "liked" BOOLEAN NOT NULL DEFAULT false,
  "saved" BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY ("review_id", "user_id"),
  CONSTRAINT "hl_customer_vibe_reactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "hl_customer_vibe_comments" (
  "id" UUID PRIMARY KEY,
  "review_id" VARCHAR(120) NOT NULL,
  "user_id" UUID NOT NULL,
  "body" VARCHAR(1000) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "hl_customer_vibe_comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "hl_customer_vibe_reactions_user_id_idx" ON "hl_customer_vibe_reactions"("user_id");
CREATE INDEX "hl_customer_vibe_comments_review_id_created_at_idx" ON "hl_customer_vibe_comments"("review_id", "created_at");
CREATE INDEX "hl_customer_vibe_comments_user_id_idx" ON "hl_customer_vibe_comments"("user_id");
