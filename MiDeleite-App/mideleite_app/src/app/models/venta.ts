/** Lo que se envía al cobrar. Los precios y el total los pone el servidor. */
export interface Venta {
  claveVenta: string;
  idClient: number;
  lineas: { idProduct: number; quantity: number }[];
  montoEfectivo: number;
  montoTarjeta: number;
  montoSinpe: number;
  noReferenciaTarjeta: string | null;
  noReferenciaSinpe: string | null;
}
