CREATE TYPE "DiningTableStatus" AS ENUM ('AVAILABLE','OCCUPIED','RESERVED','OUT_OF_SERVICE');
CREATE TYPE "TableSessionStatus" AS ENUM ('OPEN','BILLED','CLOSED','CANCELLED');
CREATE TYPE "KitchenTicketStatus" AS ENUM ('NEW','ACCEPTED','PREPARING','READY','SERVED','CANCELLED');
CREATE TYPE "KitchenLineStatus" AS ENUM ('NEW','PREPARING','READY','SERVED','CANCELLED');
CREATE TYPE "ModifierSelectionMode" AS ENUM ('SINGLE','MULTIPLE');

ALTER TABLE "items" ADD COLUMN "kitchen_station_id" UUID;
ALTER TABLE "sales_documents" ADD COLUMN "dining_table_id" UUID, ADD COLUMN "table_session_id" UUID;
ALTER TABLE "sales_lines" ADD COLUMN "modifiers" JSONB NOT NULL DEFAULT '[]', ADD COLUMN "kitchen_status" "KitchenLineStatus";

CREATE TABLE "kitchen_stations" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"branch_id" UUID NOT NULL,"name" VARCHAR(120) NOT NULL,"printer_config" JSONB NOT NULL DEFAULT '{}',"is_active" BOOLEAN NOT NULL DEFAULT true,"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updated_at" TIMESTAMPTZ(3) NOT NULL);
CREATE TABLE "dining_tables" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"branch_id" UUID NOT NULL,"code" VARCHAR(40) NOT NULL,"name" VARCHAR(100) NOT NULL,"area" VARCHAR(100),"capacity" INTEGER NOT NULL DEFAULT 2,"status" "DiningTableStatus" NOT NULL DEFAULT 'AVAILABLE',"position_x" INTEGER,"position_y" INTEGER,"is_active" BOOLEAN NOT NULL DEFAULT true,"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updated_at" TIMESTAMPTZ(3) NOT NULL);
CREATE TABLE "table_sessions" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"branch_id" UUID NOT NULL,"table_id" UUID NOT NULL,"status" "TableSessionStatus" NOT NULL DEFAULT 'OPEN',"guest_count" INTEGER NOT NULL,"opened_by" UUID NOT NULL,"closed_by" UUID,"opened_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"closed_at" TIMESTAMPTZ(3));
CREATE TABLE "modifier_groups" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"name" VARCHAR(120) NOT NULL,"selection_mode" "ModifierSelectionMode" NOT NULL,"min_selections" INTEGER NOT NULL DEFAULT 0,"max_selections" INTEGER NOT NULL DEFAULT 1,"is_required" BOOLEAN NOT NULL DEFAULT false,"is_active" BOOLEAN NOT NULL DEFAULT true);
CREATE TABLE "modifiers" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"group_id" UUID NOT NULL,"name" VARCHAR(120) NOT NULL,"price_delta" DECIMAL(14,2) NOT NULL DEFAULT 0,"ingredient_variant_id" UUID,"ingredient_qty" DECIMAL(14,4),"is_active" BOOLEAN NOT NULL DEFAULT true);
CREATE TABLE "item_modifier_groups" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"item_id" UUID NOT NULL,"group_id" UUID NOT NULL,"sort_order" INTEGER NOT NULL DEFAULT 0);
CREATE TABLE "recipes" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"item_id" UUID NOT NULL,"yield_qty" DECIMAL(14,4) NOT NULL DEFAULT 1,"version" INTEGER NOT NULL DEFAULT 1,"is_active" BOOLEAN NOT NULL DEFAULT true);
CREATE TABLE "recipe_lines" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"recipe_id" UUID NOT NULL,"ingredient_variant_id" UUID NOT NULL,"unit_id" UUID NOT NULL,"qty" DECIMAL(14,4) NOT NULL,"wastage_pct" DECIMAL(14,4) NOT NULL DEFAULT 0);
CREATE TABLE "kitchen_order_tickets" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"branch_id" UUID NOT NULL,"station_id" UUID NOT NULL,"document_id" UUID NOT NULL,"table_session_id" UUID,"sequence" INTEGER NOT NULL,"status" "KitchenTicketStatus" NOT NULL DEFAULT 'NEW',"notes" VARCHAR(500),"created_by" UUID NOT NULL,"created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"accepted_at" TIMESTAMPTZ(3),"ready_at" TIMESTAMPTZ(3),"served_at" TIMESTAMPTZ(3));
CREATE TABLE "kitchen_order_ticket_lines" ("id" UUID PRIMARY KEY,"business_id" UUID NOT NULL,"ticket_id" UUID NOT NULL,"sales_line_id" UUID NOT NULL,"item_name" VARCHAR(200) NOT NULL,"qty" DECIMAL(14,4) NOT NULL,"modifiers" JSONB NOT NULL DEFAULT '[]',"note" VARCHAR(500),"status" "KitchenLineStatus" NOT NULL DEFAULT 'NEW');

CREATE UNIQUE INDEX "kitchen_stations_business_branch_name_key" ON "kitchen_stations"("business_id","branch_id","name");
CREATE INDEX "kitchen_stations_business_branch_active_idx" ON "kitchen_stations"("business_id","branch_id","is_active");
CREATE UNIQUE INDEX "dining_tables_business_branch_code_key" ON "dining_tables"("business_id","branch_id","code");
CREATE INDEX "dining_tables_business_branch_status_idx" ON "dining_tables"("business_id","branch_id","status");
CREATE UNIQUE INDEX "table_sessions_one_open_per_table" ON "table_sessions"("business_id","table_id") WHERE "status"='OPEN';
CREATE INDEX "table_sessions_business_branch_status_idx" ON "table_sessions"("business_id","branch_id","status");
CREATE UNIQUE INDEX "modifier_groups_business_name_key" ON "modifier_groups"("business_id","name");
CREATE UNIQUE INDEX "modifiers_business_group_name_key" ON "modifiers"("business_id","group_id","name");
CREATE UNIQUE INDEX "item_modifier_groups_item_group_key" ON "item_modifier_groups"("item_id","group_id");
CREATE UNIQUE INDEX "recipes_business_item_key" ON "recipes"("business_id","item_id");
CREATE UNIQUE INDEX "recipe_lines_recipe_ingredient_unit_key" ON "recipe_lines"("recipe_id","ingredient_variant_id","unit_id");
CREATE UNIQUE INDEX "kot_document_station_sequence_key" ON "kitchen_order_tickets"("document_id","station_id","sequence");
CREATE INDEX "kot_business_branch_status_created_idx" ON "kitchen_order_tickets"("business_id","branch_id","status","created_at");
CREATE UNIQUE INDEX "kot_lines_ticket_sales_line_key" ON "kitchen_order_ticket_lines"("ticket_id","sales_line_id");

ALTER TABLE "dining_tables" ADD CONSTRAINT "dining_table_capacity_positive" CHECK ("capacity">0);
ALTER TABLE "table_sessions" ADD CONSTRAINT "table_session_guests_positive" CHECK ("guest_count">0);
ALTER TABLE "modifier_groups" ADD CONSTRAINT "modifier_selection_bounds" CHECK ("min_selections">=0 AND "max_selections">="min_selections");
ALTER TABLE "recipes" ADD CONSTRAINT "recipe_yield_positive" CHECK ("yield_qty">0);
ALTER TABLE "recipe_lines" ADD CONSTRAINT "recipe_line_qty_positive" CHECK ("qty">0 AND "wastage_pct">=0);
ALTER TABLE "modifiers" ADD CONSTRAINT "modifier_ingredient_pair" CHECK (("ingredient_variant_id" IS NULL)=("ingredient_qty" IS NULL));

ALTER TABLE "items" ADD CONSTRAINT "items_kitchen_station_fk" FOREIGN KEY("kitchen_station_id") REFERENCES "kitchen_stations"("id") ON DELETE SET NULL;
ALTER TABLE "sales_documents" ADD CONSTRAINT "sales_documents_dining_table_fk" FOREIGN KEY("dining_table_id") REFERENCES "dining_tables"("id") ON DELETE RESTRICT;
ALTER TABLE "sales_documents" ADD CONSTRAINT "sales_documents_table_session_fk" FOREIGN KEY("table_session_id") REFERENCES "table_sessions"("id") ON DELETE RESTRICT;
ALTER TABLE "kitchen_stations" ADD CONSTRAINT "kitchen_stations_business_fk" FOREIGN KEY("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE;
ALTER TABLE "dining_tables" ADD CONSTRAINT "dining_tables_business_fk" FOREIGN KEY("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE;
ALTER TABLE "table_sessions" ADD CONSTRAINT "table_sessions_table_fk" FOREIGN KEY("table_id") REFERENCES "dining_tables"("id") ON DELETE RESTRICT;
ALTER TABLE "modifiers" ADD CONSTRAINT "modifiers_group_fk" FOREIGN KEY("group_id") REFERENCES "modifier_groups"("id") ON DELETE CASCADE;
ALTER TABLE "item_modifier_groups" ADD CONSTRAINT "img_item_fk" FOREIGN KEY("item_id") REFERENCES "items"("id") ON DELETE CASCADE;
ALTER TABLE "item_modifier_groups" ADD CONSTRAINT "img_group_fk" FOREIGN KEY("group_id") REFERENCES "modifier_groups"("id") ON DELETE CASCADE;
ALTER TABLE "recipes" ADD CONSTRAINT "recipes_item_fk" FOREIGN KEY("item_id") REFERENCES "items"("id") ON DELETE CASCADE;
ALTER TABLE "recipe_lines" ADD CONSTRAINT "recipe_lines_recipe_fk" FOREIGN KEY("recipe_id") REFERENCES "recipes"("id") ON DELETE CASCADE;
ALTER TABLE "kitchen_order_tickets" ADD CONSTRAINT "kot_station_fk" FOREIGN KEY("station_id") REFERENCES "kitchen_stations"("id") ON DELETE RESTRICT;
ALTER TABLE "kitchen_order_tickets" ADD CONSTRAINT "kot_document_fk" FOREIGN KEY("document_id") REFERENCES "sales_documents"("id") ON DELETE RESTRICT;
ALTER TABLE "kitchen_order_ticket_lines" ADD CONSTRAINT "kot_lines_ticket_fk" FOREIGN KEY("ticket_id") REFERENCES "kitchen_order_tickets"("id") ON DELETE CASCADE;
ALTER TABLE "kitchen_order_ticket_lines" ADD CONSTRAINT "kot_lines_sales_line_fk" FOREIGN KEY("sales_line_id") REFERENCES "sales_lines"("id") ON DELETE RESTRICT;

DO $$ DECLARE table_name text; BEGIN
  FOREACH table_name IN ARRAY ARRAY['kitchen_stations','dining_tables','table_sessions','modifier_groups','modifiers','item_modifier_groups','recipes','recipe_lines','kitchen_order_tickets','kitchen_order_ticket_lines'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('CREATE POLICY %I ON %I USING (business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid) WITH CHECK (business_id = NULLIF(current_setting(''app.business_id'', true), '''')::uuid)', table_name || '_tenant_policy', table_name);
  END LOOP;
END $$;
