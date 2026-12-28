import { z } from "zod";

// "1.867,45" y "1867,45" y "1867.45" -> 1867.45. Con coma decimal, los puntos
// son separadores de miles.
function parseNumber(text: string): number {
  const t = text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text;
  return Number(t);
}

// Importe opcional: texto del formulario -> "1234.50" (2 decimales) o null.
function moneyField(label: string) {
  return z
    .string()
    .trim()
    .nullable()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = parseNumber(v);
      if (!Number.isFinite(n) || n < 0 || n > 99999999) {
        ctx.addIssue({ code: "custom", message: `${label}: ingresá un importe válido` });
        return z.NEVER;
      }
      return n.toFixed(2);
    });
}

export const productSchema = z.object({
  name: z.string().trim().min(2, "Ingresa un nombre"),
  slug: z.string().trim().min(2, "Ingresa un slug"),
  brandId: z.coerce.number().int().positive().optional(),
  // La primera es la principal. Vacio = sin categoria.
  categoryIds: z.array(z.coerce.number().int().positive()).default([]),
  model: z.string().trim().optional(),
  mpn: z.string().trim().optional(),
  // Codigo y precio. Vacio = null (borra el dato). Los numeros aceptan coma.
  sku: z.string().trim().max(50, "El SKU es demasiado largo").nullable(),
  currency: z.enum(["USD", "ARS"]).default("USD"),
  price: moneyField("Precio de lista"),
  costPrice: moneyField("Costo"),
  vatCoefficient: z
    .string()
    .trim()
    .nullable()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = parseNumber(v);
      if (!Number.isFinite(n) || n < 1 || n > 2) {
        ctx.addIssue({
          code: "custom",
          message: "El coeficiente de IVA debe estar entre 1 y 2 (ej. 1,21 o 1,105)",
        });
        return z.NEVER;
      }
      return n.toFixed(3);
    }),
  condition: z.enum(["new", "refurbished", "used"]).default("new"),
  stock: z
    .string()
    .trim()
    .nullable()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v);
      if (!Number.isInteger(n) || Math.abs(n) > 1000000) {
        ctx.addIssue({ code: "custom", message: "Stock: ingresá un número entero" });
        return z.NEVER;
      }
      return n;
    }),
  shortDescription: z.string().trim().optional(),
  description: z.string().trim().optional(),
  status: z.enum(["draft", "published", "hidden", "archived"]),
  isFeatured: z.coerce.boolean().default(false),
  sortOrder: z.coerce.number().int().default(0),
  seoTitle: z.string().trim().optional(),
  seoDescription: z.string().trim().optional(),
});

export type ProductInput = z.infer<typeof productSchema>;

export const specificationSchema = z.object({
  groupName: z.string().trim().optional(),
  label: z.string().trim().min(1, "Ingresa una etiqueta"),
  value: z.string().trim().min(1, "Ingresa un valor"),
});

export const documentSchema = z.object({
  type: z.enum(["datasheet", "manual", "other"]),
  title: z.string().trim().min(1, "Ingresa un titulo"),
});
