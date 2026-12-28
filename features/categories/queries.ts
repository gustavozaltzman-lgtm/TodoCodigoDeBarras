import { cache } from "react";
import { unstable_cache } from "next/cache";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { categories } from "@/lib/db/schema";

// Categorias sin productos publicados no se muestran en la navegacion publica:
// una categoria vacia transmite que el sitio esta incompleto.
const hasPublishedProducts = sql`exists (
  select 1 from product_categories pc
  join products p on p.id = pc.product_id
  where pc.category_id = "categories"."id" and p.status = 'published'
)`;

// Las que se muestran en Home, pie y pastillas del catalogo.
async function getPublishedTopCategoriesUncached() {
  return db
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.status, "published"),
        eq(categories.showInMenu, true),
        hasPublishedProducts
      )
    )
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

async function getCategoryBySlugUncached(slug: string) {
  const [category] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.slug, slug), eq(categories.status, "published")))
    .limit(1);
  return category ?? null;
}

// Otras categorias que comparten productos publicados con esta (ej. en
// "Impresion": Escritorio, Industriales). Sirven para afinar la busqueda.
export async function getRelatedCategories(categoryId: number) {
  return db
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.status, "published"),
        ne(categories.id, categoryId),
        sql`exists (
          select 1 from product_categories a
          join product_categories b on b.product_id = a.product_id
          join products p on p.id = a.product_id
          where a.category_id = ${categoryId}
            and b.category_id = "categories"."id"
            and p.status = 'published'
        )`
      )
    )
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function getAllPublishedCategorySlugs() {
  return db
    .select({ slug: categories.slug, updatedAt: categories.updatedAt })
    .from(categories)
    .where(and(eq(categories.status, "published"), hasPublishedProducts));
}

// Memoizada por request: generateMetadata y la pagina comparten el resultado.
// Navegacion (footer, Home, filtros): se repite en cada pagina dinamica y cambia
// poco. Cache entre requests 5 min; el admin la invalida al guardar
// (updateTag "catalog-nav").
export const getPublishedTopCategories = cache(
  unstable_cache(getPublishedTopCategoriesUncached, ["top-categories"], {
    revalidate: 300,
    tags: ["catalog-nav"],
  })
);

// Memoizada por request: generateMetadata y la pagina comparten el resultado.
export const getCategoryBySlug = cache(getCategoryBySlugUncached);
