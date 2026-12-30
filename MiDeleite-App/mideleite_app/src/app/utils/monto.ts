/** A dos decimales, sin los restos de sumar en coma flotante. */
export const redondear = (monto: number) => Math.round(monto * 100) / 100;

const formato = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** ₡29,100.00: el mismo formato que las pantallas, para los tiquetes. */
export const colones = (monto: number) => '₡' + formato.format(monto);
