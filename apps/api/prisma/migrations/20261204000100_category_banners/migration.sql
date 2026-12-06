CREATE TABLE "category_banner_configs" (
    "category" VARCHAR(24) NOT NULL,
    "slides" JSONB NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "category_banner_configs_pkey" PRIMARY KEY ("category")
);
