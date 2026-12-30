import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AvisosService } from 'src/app/services/avisos.service';

@Component({
    selector: 'app-avisos',
    template: `
    <div class="avisos" aria-live="polite">
      @for (aviso of servicio.avisos(); track aviso.id) {
        <div
          class="aviso"
          [class.aviso-exito]="aviso.tipo === 'exito'"
          [class.aviso-error]="aviso.tipo === 'error'"
          [attr.role]="aviso.tipo === 'error' ? 'alert' : null"
          >
          <i
            class="bi"
            [class.bi-check-circle-fill]="aviso.tipo === 'exito'"
            [class.bi-exclamation-triangle-fill]="aviso.tipo === 'error'"
            [class.bi-info-circle-fill]="aviso.tipo === 'info'"
            aria-hidden="true"
          ></i>
          <span>{{ aviso.texto }}</span>
          <button
            type="button"
            class="btn-close"
            aria-label="Cerrar aviso"
            (click)="servicio.cerrar(aviso.id)"
          ></button>
        </div>
      }
    </div>
    `,
    styleUrls: ['./avisos.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class AvisosComponent {
  protected readonly servicio = inject(AvisosService);
}
