import { Component, OnInit, OnDestroy } from '@angular/core';
import { InactivityService } from './services/inactivity.service';
import { AuthService } from './services/auth.service';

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
    private authService: AuthService
  ) {}

  ngOnInit() {
    // Vigilar la inactividad solo mientras haya sesión (emite también al iniciar)
    this.authService.user$.subscribe((user) => {
      if (user) {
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
