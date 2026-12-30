import { Component, OnInit, OnDestroy } from '@angular/core';
import { InactivityService } from './services/inactivity.service';
import { AuthService } from './services/auth.service';
import { AvisosService } from './services/avisos.service';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.css'],
    standalone: false
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'POS';
  user$ = this.authService.user$;

  constructor(
    private inactivityService: InactivityService,
    private authService: AuthService,
    private avisos: AvisosService
  ) {}

  ngOnInit() {
    // Vigilar la inactividad solo mientras haya sesión (emite también al iniciar)
    this.authService.user$.subscribe((user) => {
      if (user) {
        this.avisos.limpiar();
        this.inactivityService.startWatching();
      } else {
        this.inactivityService.stopWatching();
      }
    });
  }

  ngOnDestroy() {
    this.inactivityService.stopWatching();
  }
}
