"use client";

import { useState, useTransition } from "react";
import { createQuickCategoryAction } from "@/features/categories/actions";
import { inputClass, labelClass, secondaryButtonClass } from "./form-styles";

type Option = { id: number; name: string };

// Categorias padre de un producto: se pueden marcar varias. La primera de la
// lista enviada es la principal (ruta de navegacion de la ficha).
export function CategoryPicker({
  categories,
  principalId,
  selectedIds,
}: {
  categories: Option[];
  principalId: number | null;
  selectedIds: number[];
}) {
  const [options, setOptions] = useState<Option[]>(categories);
  const [selected, setSelected] = useState<number[]>(() => {
    const rest = selectedIds.filter((id) => id !== principalId);
    return principalId === null ? rest : [principalId, ...rest];
  });
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const toggle = (id: number) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const makePrincipal = (id: number) =>
    setSelected((prev) => [id, ...prev.filter((x) => x !== id)]);

  const add = () => {
    if (!name.trim() || pending) return;
    startTransition(async () => {
      const result = await createQuickCategoryAction(name);
      if (!result.category) {
        setError(result.error);
        return;
      }
      const created = result.category;
      setOptions((prev) =>
        prev.some((o) => o.id === created.id) ? prev : [...prev, created]
      );
      setSelected((prev) =>
        prev.includes(created.id) ? prev : [...prev, created.id]
      );
      setName("");
      setError(null);
    });
  };

  return (
    <fieldset className="space-y-3 rounded-lg border border-border bg-white p-4">
      <legend className="px-1 text-sm font-semibold text-primary">
        Categorías padre
      </legend>

      {/* El orden de estos campos define la principal. */}
      {selected.map((id) => (
        <input key={id} type="hidden" name="categoryIds" value={id} />
      ))}

      <ul className="grid gap-x-4 sm:grid-cols-2">
        {options.map((option) => {
          const checked = selected.includes(option.id);
          return (
            <li key={option.id} className="flex min-h-9 items-center gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-secondary">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(option.id)}
                  className="cursor-pointer"
                />
                {option.name}
              </label>
              {checked &&
                (selected[0] === option.id ? (
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-primary">
                    Principal
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makePrincipal(option.id)}
                    className="cursor-pointer text-xs text-accent hover:underline"
                  >
                    Hacer principal
                  </button>
                ))}
            </li>
          );
        })}
      </ul>

      <div className="space-y-1">
        <label htmlFor="newCategory" className={labelClass}>
          Agregar categoría padre
        </label>
        <div className="flex gap-2">
          <input
            id="newCategory"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              // Enter agrega la categoria; no envia el formulario del producto.
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder="Nombre de la nueva categoría"
            className={inputClass}
          />
          <button
            type="button"
            onClick={add}
            disabled={pending || !name.trim()}
            className={secondaryButtonClass}
          >
            {pending ? "Agregando..." : "Agregar"}
          </button>
        </div>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <p className="text-xs text-secondary">
          Se crea publicada y visible en el menú. Guardá el producto para que
          quede asignada.
        </p>
      </div>
    </fieldset>
  );
}
