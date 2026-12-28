// Solo dice si hay stock o hay que consultar: la cantidad nunca se publica.
export function StockBadge({
  inStock,
  className = "",
}: {
  inStock: boolean;
  className?: string;
}) {
  const color = inStock
    ? "bg-green-50 text-green-700 ring-1 ring-green-600/20"
    : "bg-orange-50 text-orange-700 ring-1 ring-orange-600/20";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${color} ${className}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {inStock ? "En stock" : "Consultar stock"}
    </span>
  );
}
