const ENTIDADES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Para insertar texto escrito por usuarios en el HTML de los tiquetes. */
export function escaparHtml(texto: string | null | undefined): string {
  return (texto ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);
}
