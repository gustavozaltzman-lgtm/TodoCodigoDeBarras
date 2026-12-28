CREATE TABLE "product_categories" (
	"product_id" integer NOT NULL,
	"category_id" integer NOT NULL,
	CONSTRAINT "product_categories_product_id_category_id_pk" PRIMARY KEY("product_id","category_id")
);
--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "show_in_menu" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_categories_category_idx" ON "product_categories" USING btree ("category_id");--> statement-breakpoint
-- Cada producto queda en su categoria actual y tambien en la que la contenia.
INSERT INTO "product_categories" ("product_id", "category_id")
SELECT "id", "category_id" FROM "products" WHERE "category_id" IS NOT NULL
UNION
SELECT p."id", c."parent_id" FROM "products" p
  JOIN "categories" c ON c."id" = p."category_id"
  WHERE c."parent_id" IS NOT NULL
ON CONFLICT DO NOTHING;--> statement-breakpoint
-- En el menu siguen apareciendo solo las que eran principales.
UPDATE "categories" SET "show_in_menu" = true WHERE "parent_id" IS NULL;
