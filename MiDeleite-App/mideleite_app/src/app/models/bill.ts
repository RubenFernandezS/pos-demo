export interface Bill {
  id: number;
  idClient: number;
  date: string;
  total: number;
  status: number;
  montoEfectivo: number;
  montoTarjeta: number;
  montoSinpe: number;
  noReferenciaTarjeta: string | null;
  noReferenciaSinpe: string | null;
  cliente?: string | null;
  cajero?: string | null;
  motivoAnulacion?: string | null;
  idCaja?: number | null; // Sin caja: venta antigua, no mueve inventario
}
