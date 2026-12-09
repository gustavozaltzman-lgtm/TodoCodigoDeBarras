// Precio de lista: siempre en la moneda del producto (hoy USD) y SIN IVA. La
// aclaracion de que el dolar es el del BNA (vendedor, cierre del dia anterior
// a la facturacion) va una sola vez en el pie del sitio, no en cada producto.
export function formatPrice(price: string | number, currency = "USD"): string {
  const amount = Number(price).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currency} ${amount}`;
}

export function ProductPrice({
  price,
  currency = "USD",
  size = "sm",
}: {
  price: string | null | undefined;
  currency?: string;
  size?: "sm" | "lg";
}) {
  if (price === null || price === undefined) {
    return (
      <p className={size === "lg" ? "text-base text-secondary" : "text-xs text-secondary"}>
        Consultar precio
      </p>
    );
  }
  return (
    <p className="font-mono-data text-primary">
      <span className={size === "lg" ? "text-2xl font-semibold" : "text-sm font-semibold"}>
        {formatPrice(price, currency)}
      </span>{" "}
      <span className={size === "lg" ? "text-sm text-secondary" : "text-xs text-secondary"}>
        + IVA
      </span>
    </p>
  );
}
