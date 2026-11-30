// Contenido de las paginas "Soluciones por Industria". Copy provisto
// directamente por el cliente (no inventado) -- ver docs/ROADMAP.md.
// Las paginas "Soluciones por industria" estan ocultas por ahora (decision del
// cliente, a retomar como casos de exito de hardware). Con `false` no aparecen
// en el menu, la Home ni el sitemap, y las URLs responden 404. Para volver a
// mostrarlas alcanza con ponerlo en `true`.
export const SOLUTIONS_ENABLED = false;

export type IndustrySolution = {
  slug: string;
  title: string;
  description: string;
};

export const INDUSTRY_SOLUTIONS: IndustrySolution[] = [
  {
    slug: "logistica-y-depositos",
    title: "Logística y Depósitos",
    description: "Control de inventario, recepción y despachos.",
  },
  {
    slug: "retail-y-punto-de-venta",
    title: "Retail y Punto de Venta",
    description: "Etiquetado y lectura rápida.",
  },
  {
    slug: "manufactura-e-industria",
    title: "Manufactura e Industria",
    description: "Trazabilidad de planta y activos.",
  },
  {
    slug: "salud-y-laboratorios",
    title: "Salud y Laboratorios",
    description: "Identificación de muestras y pacientes.",
  },
  {
    slug: "control-de-activos",
    title: "Control de Activos",
    description: "Seguimiento RFID de bienes de uso.",
  },
];

export function getIndustrySolution(slug: string) {
  return INDUSTRY_SOLUTIONS.find((s) => s.slug === slug) ?? null;
}
