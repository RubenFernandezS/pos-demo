import { Component, OnInit } from '@angular/core';
import { Negocio } from 'src/app/models/negocio';
import { AvisosService } from 'src/app/services/avisos.service';
import { NegocioService } from 'src/app/services/negocio.service';
import { mensajeError } from 'src/app/utils/http';

@Component({
    selector: 'app-negocio',
    templateUrl: './negocio.component.html',
    standalone: false
})
export class NegocioComponent implements OnInit {
  negocio: Negocio | null = null; // Sin cargar no hay formulario: guardarlo borraría los datos
  guardando: boolean = false;
  error: string | null = null;

  constructor(
    private negocioService: NegocioService,
    private avisos: AvisosService
  ) {}

  ngOnInit(): void {
    this.negocioService.get().subscribe({
      next: (data) => (this.negocio = data),
      error: (err) =>
        (this.error = mensajeError(err, 'Error al cargar los datos del negocio')),
    });
  }

  guardar(): void {
    if (!this.negocio?.nombre.trim() || this.guardando) return;
    this.guardando = true;
    this.negocioService.put(this.negocio).subscribe({
      next: (data) => {
        this.guardando = false;
        this.negocio = data;
        this.avisos.exito('Datos del negocio guardados');
      },
      error: (err) => {
        this.guardando = false;
        this.avisos.error(mensajeError(err, 'Error al guardar los datos del negocio'));
      },
    });
  }
}
