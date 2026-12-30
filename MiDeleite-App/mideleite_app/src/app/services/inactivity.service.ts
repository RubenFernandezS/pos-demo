import { Injectable, NgZone } from '@angular/core';
import { Subscription, fromEvent, interval, merge } from 'rxjs';
import { throttleTime } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { AvisosService } from './avisos.service';
import { environment } from 'src/environments/environment';

// Lo que se considera actividad del usuario
const EVENTOS = [
  'mousedown',
  'mousemove',
  'keydown',
  'scroll',
  'touchstart',
  'click',
];

@Injectable({
  providedIn: 'root',
})
export class InactivityService {
  private vigilancia: Subscription | null = null;
  private ultimaActividad: number = Date.now();

  constructor(
    private authService: AuthService,
    private avisos: AvisosService,
    private ngZone: NgZone
  ) {}

  startWatching() {
    this.stopWatching(); // Nunca más de una vigilancia a la vez
    this.ultimaActividad = Date.now();

    // Fuera de Angular para no refrescar la pantalla con cada movimiento
    this.ngZone.runOutsideAngular(() => {
      this.vigilancia = merge(...EVENTOS.map((e) => fromEvent(document, e)))
        .pipe(throttleTime(1000))
        .subscribe(() => (this.ultimaActividad = Date.now()));
      this.vigilancia.add(interval(60000).subscribe(() => this.revisar()));
    });
  }

  stopWatching() {
    this.vigilancia?.unsubscribe();
    this.vigilancia = null;
  }

  private revisar() {
    if (Date.now() - this.ultimaActividad < environment.inactivityTimeout) {
      return;
    }
    this.ngZone.run(() => {
      this.authService.logout();
      this.avisos.info('La sesión se cerró por inactividad. Ingrese de nuevo.');
    });
  }
}
