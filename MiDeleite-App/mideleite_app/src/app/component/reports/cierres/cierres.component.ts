import { Component, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { CierreCaja } from 'src/app/models/cierreCaja';
import { paginaVacia } from 'src/app/models/pagina';
import { AuthService } from 'src/app/services/auth.service';
import { CierrecajaService } from 'src/app/services/cierrecaja.service';
import { diaCR } from 'src/app/utils/fecha';
import { DialogoService } from 'src/app/services/dialogo.service';
import { colones, redondear } from 'src/app/utils/monto';
import { mensajeError } from 'src/app/utils/http';

@Component({
    selector: 'app-cierres',
    templateUrl: './cierres.component.html',
    styleUrls: ['./cierres.component.css'],
    standalone: false
})
export class CierresComponent implements OnInit {
  cierres = paginaVacia<CierreCaja>();
  abiertas: CierreCaja[] = []; // Solo las ve el administrador
  isAdmin: boolean = this.authService.userData?.role === 'admin';
  loading: boolean = false;
  cerrando: boolean = false;
  error: string | null = null;
  errorAbiertas: string | null = null;
  private carga?: Subscription;

  // Filtros de fecha
  fechaInicio: string = '';
  fechaFin: string = '';

  constructor(
    private cierreCajaService: CierrecajaService,
    private authService: AuthService,
    private dialogo: DialogoService
  ) {}

  ngOnInit(): void {
    this.inicializarFiltroUltimoMes();
    this.loadCierresCaja();
    this.loadAbiertas();
  }

  // Inicializar filtro para mostrar solo el último mes por defecto
  inicializarFiltroUltimoMes(): void {
    // Desde el primer día del mes anterior hasta hoy
    this.fechaFin = diaCR();
    const [anio, mes] = this.fechaFin.split('-').map(Number);
    this.fechaInicio = diaCR(new Date(Date.UTC(anio, mes - 2, 1, 18)));
  }

  loadCierresCaja(pagina: number = 1): void {
    this.carga?.unsubscribe();
    this.loading = true;
    this.error = null;

    this.carga = this.cierreCajaService
      .get(this.fechaInicio, this.fechaFin, pagina)
      .subscribe({
        next: (data) => {
          this.cierres = data;
          this.loading = false;
        },
        error: (err) => {
          this.error = mensajeError(err, 'Error al cargar los cierres de caja');
          this.loading = false;
        },
      });
  }

  /** Contado menos esperado, o null si no se contó. */
  diferencia(cierre: CierreCaja): number | null {
    return cierre.efectivoContado == null
      ? null
      : redondear(
          cierre.efectivoContado - cierre.montoEfectivo - cierre.montoApertura
        );
  }

  loadAbiertas(): void {
    if (!this.isAdmin) return;
    this.cierreCajaService.abiertas().subscribe({
      next: (data) => (this.abiertas = data),
      error: (err) => {
        this.errorAbiertas = mensajeError(err, 'Error al cargar las cajas abiertas');
      },
    });
  }

  async cerrarAbierta(caja: CierreCaja): Promise<void> {
    const efectivo = colones(caja.montoEfectivo + caja.montoApertura);
    const contado = await this.dialogo.pedirTexto({
      titulo: `Cerrar la caja de ${caja.cajero || 'otro usuario'}`,
      mensaje: `Tiquetes: ${caja.totalTiquetes}. Efectivo esperado: ${efectivo}`,
      campo: 'Efectivo contado (vacío si no lo puede contar)',
      numero: true,
      opcional: true,
      accion: 'Cerrar caja',
    });
    if (contado === null || this.cerrando) return;

    this.cerrando = true;
    this.errorAbiertas = null;
    const efectivoContado = contado === '' ? null : Number(contado);
    this.cierreCajaService.cerrarOtra(caja.id, caja.version, efectivoContado).subscribe({
      next: () => {
        this.cerrando = false;
        this.loadAbiertas();
        this.loadCierresCaja();
      },
      error: (err) => {
        this.cerrando = false;
        this.errorAbiertas = mensajeError(err, 'Error al cerrar la caja');
        this.loadAbiertas(); // Con los totales actualizados
      },
    });
  }
}
