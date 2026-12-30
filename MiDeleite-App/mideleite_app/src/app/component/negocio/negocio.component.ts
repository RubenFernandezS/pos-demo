import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { Negocio } from 'src/app/models/negocio';
import { AvisosService } from 'src/app/services/avisos.service';
import { NegocioService } from 'src/app/services/negocio.service';
import { DemoService } from 'src/app/services/demo.service';
import { DialogoService } from 'src/app/services/dialogo.service';
import { LogoService } from 'src/app/services/logo.service';
import { mensajeError } from 'src/app/utils/http';
import { reducirImagen } from 'src/app/utils/imagen';

const LADO_LOGO = 320; // Más del doble de lo que mide en pantalla

@Component({
    selector: 'app-negocio',
    templateUrl: './negocio.component.html',
    styleUrls: ['./negocio.component.css'],
    standalone: false
})
export class NegocioComponent implements OnInit {
  negocio: Negocio | null = null; // Sin cargar no hay formulario: guardarlo borraría los datos
  guardando: boolean = false;
  guardandoLogo: boolean = false;
  readonly demo = this.demoService.datos;
  error: string | null = null;

  constructor(
    private negocioService: NegocioService,
    private avisos: AvisosService,
    private dialogo: DialogoService,
    private logoService: LogoService,
    private demoService: DemoService
  ) {}

  ngOnInit(): void {
    this.negocioService.get().subscribe({
      next: (data) => (this.negocio = data),
      error: (err) =>
        (this.error = mensajeError(err, 'Error al cargar los datos del negocio')),
    });
  }

  // Se guarda al elegirlo; lo escrito en el formulario no se toca
  async cambiarLogo(entrada: HTMLInputElement): Promise<void> {
    const archivo = entrada.files?.[0];
    entrada.value = ''; // Permite elegir otra vez el mismo archivo
    if (!archivo || this.guardandoLogo) return;

    this.guardandoLogo = true;
    let imagen: Blob;
    try {
      imagen = await reducirImagen(archivo, LADO_LOGO);
    } catch {
      this.guardandoLogo = false;
      this.avisos.error('No se pudo leer la imagen. Elija un archivo PNG, JPG, WebP o SVG.');
      return;
    }
    this.enviarLogo(this.logoService.subir(imagen), true, 'Logo cambiado');
  }

  async quitarLogo(): Promise<void> {
    const confirmado = await this.dialogo.confirmar({
      titulo: 'Quitar el logo',
      mensaje: 'Se volverá a usar el logo original de la aplicación.',
      accion: 'Quitar',
      peligro: true,
    });
    if (!confirmado || this.guardandoLogo) return;
    this.guardandoLogo = true;
    this.enviarLogo(this.logoService.quitar(), false, 'Logo quitado');
  }

  private enviarLogo(peticion: Observable<void>, tieneLogo: boolean, mensaje: string): void {
    peticion.subscribe({
      next: () => {
        this.guardandoLogo = false;
        this.negocio!.tieneLogo = tieneLogo;
        this.avisos.exito(mensaje);
      },
      error: (err) => {
        this.guardandoLogo = false;
        this.avisos.error(mensajeError(err, 'Error al guardar el logo'));
      },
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
