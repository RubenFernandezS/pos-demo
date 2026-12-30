export interface Pagina<T> {
  items: T[];
  total: number; // Registros en todas las páginas
  pagina: number;
  tamano: number;
}

export function paginaVacia<T>(): Pagina<T> {
  return { items: [], total: 0, pagina: 1, tamano: 25 };
}
