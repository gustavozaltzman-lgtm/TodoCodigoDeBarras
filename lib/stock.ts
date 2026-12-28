export function hasStock(stock: number | null | undefined): boolean {
  return (stock ?? 0) >= 1;
}
