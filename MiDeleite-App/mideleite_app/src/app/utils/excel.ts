import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { Bill } from '../models/bill';

export function exportarFacturas(bills: Bill[], desde: string, hasta: string) {
  const filas = bills.map((bill) => ({
    ID: bill.id,
    Cliente: bill.cliente || `Cliente ${bill.idClient}`,
    Fecha: new Date(bill.date).toLocaleDateString('es-CR', {
      timeZone: 'America/Costa_Rica',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }),
    Total: bill.total,
    Efectivo: bill.montoEfectivo,
    Tarjeta: bill.montoTarjeta,
    SINPE: bill.montoSinpe,
    Estado: bill.status === 1 ? 'Activa' : 'Anulada',
    Cajero: bill.cajero || '',
    'Motivo de anulación': bill.motivoAnulacion || '',
  }));

  const libro: XLSX.WorkBook = {
    Sheets: { Facturas: XLSX.utils.json_to_sheet(filas) },
    SheetNames: ['Facturas'],
  };
  const contenido = XLSX.write(libro, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([contenido], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const periodo = desde && hasta ? `${desde}_al_${hasta}` : 'todas';
  FileSaver.saveAs(blob, `Facturas_${periodo}.xlsx`);
}
