import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CierreCaja } from '../models/cierreCaja';
import { Observable, BehaviorSubject } from 'rxjs';
import { environment } from 'src/environments/environment';

const httpOption = {
  headers: new HttpHeaders({
    'Contend-Type': 'application/json',
  }),
};

interface CajaState {
  estado: boolean;
  fechaHoraApertura: Date | null; // Cambiamos a Date | null
  montoApertura: number;
}

@Injectable({
  providedIn: 'root',
})
export class CierrecajaService {
  //url: string = 'http://localhost:84/api/CierreCaja';
  //url: string = 'https://localhost:7203/api/CierreCaja';
  //url: string = 'https://ferseg.site/pos-api/api/CierreCaja';
  private url: string = environment.apiUrl + '/CierreCaja';

  private readonly CAJA_KEY = 'cajaInfo';

  constructor(private http: HttpClient) {
    this.loadInitialState();
  }

  // BehaviorSubject para mantener el estado reactivo
  private cajaState = new BehaviorSubject<CajaState | null>(null);
  public cajaState$ = this.cajaState.asObservable();

  // Cargar el estado inicial desde localStorage
  private loadInitialState(): void {
    const cajaData = localStorage.getItem(this.CAJA_KEY);
    if (cajaData) {
      const parsedData = JSON.parse(cajaData);

      // Convertir el string de fecha a objeto Date
      let fechaApertura: Date | null = null;
      if (parsedData.fechaHoraApertura) {
        // Si la fecha viene con el formato ISO y offset (-06:00), la convertimos correctamente
        fechaApertura = new Date(parsedData.fechaHoraApertura);
      }

      this.cajaState.next({
        estado: parsedData.estado,
        fechaHoraApertura: fechaApertura,
        montoApertura: parsedData.montoApertura || 0,
      });
    }
  }

  // Abrir o cerrar la caja
  public toggleCaja(estado: boolean, montoApertura: number = 0): void {
    let fechaHoraApertura: Date | null = null;

    if (estado) {
      // Al abrir caja, creamos una nueva fecha con el offset correcto para Costa Rica
      fechaHoraApertura = new Date();
    }

    const cajaData: CajaState = {
      estado: estado,
      fechaHoraApertura: fechaHoraApertura,
      montoApertura: estado ? montoApertura : 0, // Guardamos el monto solo al abrir
    };

    // Actualizar el BehaviorSubject
    this.cajaState.next(cajaData);

    // Guardar en localStorage (guardamos la fecha tal cual)
    if (estado) {
      const dataToStore = {
        estado: cajaData.estado,
        fechaHoraApertura: cajaData.fechaHoraApertura
          ? cajaData.fechaHoraApertura.toISOString()
          : null,
        montoApertura: cajaData.montoApertura,
      };
      localStorage.setItem(this.CAJA_KEY, JSON.stringify(dataToStore));
    } else {
      localStorage.removeItem(this.CAJA_KEY);
    }
  }

  // Obtener el estado actual (para uso sincrónico si es necesario)
  public getCajaState(): CajaState | null {
    return this.cajaState.value;
  }

  get(): Observable<CierreCaja[]> {
    return this.http.get<CierreCaja[]>(this.url);
  }

  post(cierre: CierreCaja): Observable<CierreCaja> {
    return this.http.post<CierreCaja>(this.url, cierre, httpOption);
  }

  put(cierre: CierreCaja): Observable<CierreCaja> {
    return this.http.put<CierreCaja>(this.url, cierre, httpOption);
  }

  delete(id: number): Observable<CierreCaja> {
    return this.http.delete<CierreCaja>(this.url + '/' + id);
  }
}
