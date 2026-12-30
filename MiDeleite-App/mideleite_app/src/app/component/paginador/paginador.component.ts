import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Pagina } from 'src/app/models/pagina';

@Component({
    selector: 'app-paginador',
    template: `
    @if (datos.total > datos.tamano) {
      <nav
        class="d-flex justify-content-end align-items-center gap-3 mb-3"
        aria-label="Páginas"
        >
        <span class="text-muted">
          {{ (datos.pagina - 1) * datos.tamano + 1 }}–{{
          (datos.pagina - 1) * datos.tamano + datos.items.length
          }}
          de {{ datos.total }}
        </span>
        <div class="btn-group">
          <button
            type="button"
            class="btn btn-outline-secondary"
            [disabled]="datos.pagina <= 1"
            (click)="cambio.emit(datos.pagina - 1)"
            >
            Anterior
          </button>
          <button
            type="button"
            class="btn btn-outline-secondary"
            [disabled]="datos.pagina * datos.tamano >= datos.total"
            (click)="cambio.emit(datos.pagina + 1)"
            >
            Siguiente
          </button>
        </div>
      </nav>
    }
    `,
    standalone: false
})
export class PaginadorComponent {
  @Input() datos!: Pagina<unknown>;
  @Output() cambio = new EventEmitter<number>();
}
