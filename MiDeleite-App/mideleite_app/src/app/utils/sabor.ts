import { Category } from '../models/category';

const SABORES = 6; // Colores definidos en styles.css

/** Clase con el color de la categoría, según su orden. */
export function claseSabor(idCategoria: number, categorias: Category[]): string {
  return 'sabor-' + (categorias.filter((c) => c.id < idCategoria).length % SABORES);
}
