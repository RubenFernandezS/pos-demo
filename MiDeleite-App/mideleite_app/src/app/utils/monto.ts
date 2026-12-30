/** A dos decimales, sin los restos de sumar en coma flotante. */
export const redondear = (monto: number) => Math.round(monto * 100) / 100;
