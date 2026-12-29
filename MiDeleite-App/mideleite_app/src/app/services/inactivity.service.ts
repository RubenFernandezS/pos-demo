import { Injectable, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, fromEvent, merge, timer } from 'rxjs';
import { debounceTime, tap } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class InactivityService {
  private inactivityTime = environment.inactivityTimeout;
  private inactivityTimer$ = new Subject<void>();
  private lastActivity: number = Date.now();

  constructor(
    private authService: AuthService,
    private router: Router,
    private ngZone: NgZone
  ) {}

  startWatching() {
    // Eventos que consideramos como "actividad"
    const events = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
    ];

    // Combinar todos los eventos en un solo observable
    const activityEvents$ = merge(
      ...events.map((event) => fromEvent(document, event))
    );

    // Ejecutar fuera de Angular zone para mejor performance
    this.ngZone.runOutsideAngular(() => {
      // Detectar actividad del usuario
      activityEvents$
        .pipe(
          debounceTime(1000), // Evitar demasiadas actualizaciones
          tap(() => this.resetTimer())
        )
        .subscribe();

      // Verificar inactividad cada minuto
      this.checkInactivity();
    });
  }

  private resetTimer() {
    this.lastActivity = Date.now();
    sessionStorage.setItem('lastActivity', this.lastActivity.toString());
  }

  private logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
    alert('Tu sesión ha expirado por inactividad');
  }

  stopWatching() {
    this.inactivityTimer$.next();
    this.inactivityTimer$.complete();
    sessionStorage.removeItem('lastActivity');
  }

  private checkInactivity() {
    setInterval(() => {
      const now = Date.now();
      const storedLastActivity = localStorage.getItem('lastActivity');
      const lastActivityTime = storedLastActivity
        ? parseInt(storedLastActivity)
        : this.lastActivity;

      const inactiveTime = now - lastActivityTime;
      const warningTime = this.inactivityTime - 2 * 60 * 1000; // 2 min antes

      // Advertencia 2 minutos antes
      /* if (inactiveTime >= warningTime && inactiveTime < this.inactivityTime) {
        this.ngZone.run(() => {
          this.showWarning();
        });
      }*/

      // Cerrar sesión
      if (inactiveTime >= this.inactivityTime) {
        this.ngZone.run(() => {
          this.logout();
        });
      }
    }, 60000);
  }

  private showWarning() {
    // Puedes usar un modal o snackbar
    const keepSession = confirm(
      'Tu sesión expirará en 2 minutos. ¿Deseas continuar?'
    );
    if (keepSession) {
      this.resetTimer();
    }
  }
}
