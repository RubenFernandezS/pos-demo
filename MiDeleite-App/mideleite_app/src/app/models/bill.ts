export interface Bill {
  id: number;
  idClient: number;
  date: string;
  total: number;
  status: number;
  montoEfectivo: number;
  montoTarjeta: number;
  montoSinpe: number;
  noReferenciaTarjeta: number;
  noReferenciaSinpe: number;
  cajero?: string | null;
  motivoAnulacion?: string | null;
}
