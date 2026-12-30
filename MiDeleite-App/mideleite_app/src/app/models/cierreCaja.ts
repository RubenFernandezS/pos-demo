export interface CierreCaja {
  id: number;
  horaApertura: string;
  horaCierre: string | null;
  total: number;
  montoEfectivo: number;
  montoTarjeta: number;
  montoSinpe: number;
  totalTiquetes: number;
  montoApertura: number;
  version: number;
  cajero?: string | null;
  cajeroCierre?: string | null; // Quien la cerró
}
