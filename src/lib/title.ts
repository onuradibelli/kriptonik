/** layout.tsx title.template zaten " | Kriptonik" ekler; çift marka adını önlemek için sondaki markayı çıkarır. */
export function stripBrandSuffix(title: string): string {
  return title.replace(/\s*\|\s*Kriptonik\s*$/i, '');
}
