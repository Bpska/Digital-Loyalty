CREATE TABLE "customer_circle_follows" (
  "follower_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "following_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY ("follower_id", "following_id")
);
CREATE INDEX "customer_circle_follows_following_id_idx" ON "customer_circle_follows"("following_id");

CREATE TABLE "customer_circle_picks" (
  "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "branch_id" UUID NOT NULL REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY ("user_id", "branch_id")
);
CREATE INDEX "customer_circle_picks_branch_id_idx" ON "customer_circle_picks"("branch_id");
