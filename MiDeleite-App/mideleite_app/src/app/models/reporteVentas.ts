/** Totales de un período, sin contar las facturas anuladas. */
export interface ReporteVentas {
  total: number;
  efectivo: number;
  tarjeta: number;
  sinpe: number;
  productos: { nombre: string; cantidad: number }[];
}

export const reporteVacio = (): ReporteVentas => ({
  total: 0,
  efectivo: 0,
  tarjeta: 0,
  sinpe: 0,
  productos: [],
});
