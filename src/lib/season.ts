// the collection label: "ss" for january–june, "fw" for july–december
export function season(date: Date): string {
  const half = date.getUTCMonth() < 6 ? "ss" : "fw";
  return `${half}${String(date.getUTCFullYear()).slice(-2)}`;
}
