import { CategoryForm } from "@/components/admin/category-form";
import { createCategoryAction } from "@/features/categories/actions";

export default function NewCategoryPage() {
  return (
    <div>
      <h1 className="text-xl font-semibold text-primary">Nueva categoría padre</h1>
      <div className="mt-6">
        <CategoryForm action={createCategoryAction} />
      </div>
    </div>
  );
}
