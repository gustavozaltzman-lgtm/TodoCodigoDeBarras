"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db/client";
import { categories, products } from "@/lib/db/schema";
import { requireAdminSession } from "@/lib/auth/session";
import { categorySchema } from "@/lib/validation/category";
import { slugify } from "@/lib/slugify";

export type CategoryFormState = { error: string | null };

function parseCategoryForm(formData: FormData) {
  return categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") || undefined,
    imageUrl: formData.get("imageUrl") || undefined,
    status: formData.get("status"),
    sortOrder: formData.get("sortOrder") || 0,
    showInMenu: formData.get("showInMenu") === "on",
    seoTitle: formData.get("seoTitle") || undefined,
    seoDescription: formData.get("seoDescription") || undefined,
  });
}

export async function createCategoryAction(
  _prevState: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  await requireAdminSession();

  const parsed = parseCategoryForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos invalidos" };
  }

  try {
    await db.insert(categories).values(parsed.data);
  } catch {
    return { error: "No se pudo guardar. ¿Ya existe una categoría con ese slug?" };
  }
  revalidatePath("/admin/categorias");
  revalidatePath("/");
  updateTag("catalog-nav");
  redirect("/admin/categorias");
}

export async function updateCategoryAction(
  id: number,
  _prevState: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  await requireAdminSession();

  const parsed = parseCategoryForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos invalidos" };
  }

  await db
    .update(categories)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(categories.id, id));

  revalidatePath("/admin/categorias");
  revalidatePath("/");
  updateTag("catalog-nav");
  redirect("/admin/categorias");
}

export async function deleteCategoryAction(id: number) {
  await requireAdminSession();
  // Los productos que la tenian como principal pasan a otra de sus categorias
  // (o quedan sin ninguna). Las filas de product_categories caen en cascada.
  await db.batch([
    db
      .update(products)
      .set({
        categoryId: sql`(select pc.category_id from product_categories pc
          where pc.product_id = "products"."id" and pc.category_id <> ${id}
          order by pc.category_id limit 1)`,
      })
      .where(eq(products.categoryId, id)),
    db.delete(categories).where(eq(categories.id, id)),
  ]);
  revalidatePath("/admin/categorias");
  revalidatePath("/");
  updateTag("catalog-nav");
}

export type QuickCategoryResult =
  | { category: { id: number; name: string }; error?: undefined }
  | { error: string; category?: undefined };

// Alta rapida desde la ficha de un producto. Si ya existe una con el mismo
// nombre, se devuelve esa en vez de duplicarla.
export async function createQuickCategoryAction(name: string): Promise<QuickCategoryResult> {
  await requireAdminSession();

  const clean = String(name).trim();
  const slug = slugify(clean);
  if (clean.length < 2 || !slug) return { error: "Ingresá un nombre" };
  if (clean.length > 255) return { error: "El nombre es demasiado largo" };

  const [existing] = await db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);
  if (existing) return { category: existing };

  const [created] = await db
    .insert(categories)
    .values({ name: clean, slug, status: "published", showInMenu: true })
    .returning({ id: categories.id, name: categories.name });

  revalidatePath("/admin/categorias");
  updateTag("catalog-nav");
  return { category: created };
}

export async function setCategoryStatusAction(
  id: number,
  status: "draft" | "published" | "hidden" | "archived"
) {
  await requireAdminSession();
  await db
    .update(categories)
    .set({ status, updatedAt: new Date() })
    .where(eq(categories.id, id));
  revalidatePath("/admin/categorias");
  revalidatePath("/");
  updateTag("catalog-nav");
}
