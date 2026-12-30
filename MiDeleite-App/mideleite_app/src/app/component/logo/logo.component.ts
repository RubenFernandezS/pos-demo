import { Component, inject } from '@angular/core';
import { LogoService } from 'src/app/services/logo.service';

/** El tamaño lo pone quien lo usa, con las variables --logo-alto y --logo-ancho. */
@Component({
    selector: 'app-logo',
    template: `
    <img
      [src]="logo.src()"
      [class.redondo]="logo.porDefecto()"
      alt=""
      (error)="logo.noDisponible()"
      />
    `,
    styles: `
    :host {
      display: inline-flex;
    }

    img {
      width: var(--logo-ancho, auto);
      max-width: 100%;
      height: var(--logo-alto);
      border-radius: 8px;
      background: #fff;
      object-fit: contain;
    }

    /* El de la App es un círculo con las esquinas blancas */
    img.redondo {
      border-radius: 50%;
    }
    `,
    standalone: false
})
export class LogoComponent {
  protected readonly logo = inject(LogoService);
}
