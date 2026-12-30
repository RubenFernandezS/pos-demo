import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DialogoService } from 'src/app/services/dialogo.service';

@Component({
    selector: 'app-dialogo',
    template: `
    <dialog #dialogo aria-labelledby="dialogoTitulo" (close)="servicio.cerrar(null)">
      @if (servicio.pregunta(); as pregunta) {
        <form (submit)="confirmar($event)">
          <h2 id="dialogoTitulo">{{ pregunta.titulo }}</h2>
          @if (pregunta.mensaje) {
            <p>{{ pregunta.mensaje }}</p>
          }
          @if (pregunta.campo) {
            <label class="form-label" for="dialogoTexto">{{ pregunta.campo }}</label>
            <input
              id="dialogoTexto"
              class="form-control"
              maxlength="200"
              autocomplete="off"
              autofocus
              [value]="texto()"
              (input)="escribir($event)"
              />
          }
          <div class="acciones">
            <button
              type="button"
              class="btn btn-outline-secondary"
              (click)="servicio.cerrar(null)"
              >
              Cancelar
            </button>
            <button
              type="submit"
              class="btn"
              [class.btn-danger]="pregunta.peligro"
              [class.btn-primary]="!pregunta.peligro"
              [disabled]="!!pregunta.campo && !texto().trim()"
              >
              {{ pregunta.accion }}
            </button>
          </div>
        </form>
      }
    </dialog>
    `,
    styleUrls: ['./dialogo.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class DialogoComponent {
  protected readonly servicio = inject(DialogoService);
  protected readonly texto = signal('');
  private readonly dialogo =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    // Tras pintar el contenido, para que el foco inicial caiga en él
    afterRenderEffect(() => {
      const dialogo = this.dialogo().nativeElement;
      if (this.servicio.pregunta()) {
        this.texto.set('');
        if (!dialogo.open) dialogo.showModal();
      } else if (dialogo.open) {
        dialogo.close();
      }
    });
  }

  protected escribir(evento: Event): void {
    this.texto.set((evento.target as HTMLInputElement).value);
  }

  protected confirmar(evento: Event): void {
    evento.preventDefault();
    this.servicio.cerrar(this.texto().trim());
  }
}
