import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { Client } from '../../models/client';
import { paginaVacia } from '../../models/pagina';
import { ClientService } from '../../services/client.service';
import { DialogoService } from 'src/app/services/dialogo.service';
import { mensajeError } from 'src/app/utils/http';

declare var bootstrap: any;

@Component({
    selector: 'app-client',
    templateUrl: './client.component.html',
    styleUrls: ['./client.component.css'],
    standalone: false
})
export class ClientComponent implements OnInit {
  clients = paginaVacia<Client>();
  buscar: string = '';
  loading: boolean = false;
  guardando: boolean = false;
  error: string | null = null;
  private carga?: Subscription;

  // Cliente para editar o nuevo cliente
  currentClient: Client = this.resetClient();
  formTitle: string = 'Cliente';
  isNewClient: boolean = true;

  // Referencia al modal
  clientModal: any;
  @ViewChild('clientFormModal') clientFormModal!: ElementRef;

  constructor(
    private clientService: ClientService,
    private dialogo: DialogoService
  ) {}

  ngOnInit(): void {
    this.loadClients();
  }

  ngAfterViewInit() {
    // Inicializar el modal de Bootstrap
    this.clientModal = new bootstrap.Modal(this.clientFormModal.nativeElement);
  }

  loadClients(pagina: number = this.clients.pagina): void {
    this.loading = true;
    this.error = null;

    this.carga?.unsubscribe();
    this.carga = this.clientService.listado(this.buscar, pagina).subscribe({
      next: (data) => {
        this.clients = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = mensajeError(err, 'Error al cargar los clientes');
        this.loading = false;
      },
    });
  }

  resetClient(): Client {
    return {
      id: 0,
      name: '',
      cedula: '',
      phoneNumber: '',
      type: 'Físico',
      email: '',
      address: '',
      status: 1,
    };
  }

  openAddModal(): void {
    this.isNewClient = true;
    this.currentClient = this.resetClient();
    this.error = null;
    this.formTitle = 'Agregar Cliente';
    this.clientModal.show();
  }

  openEditModal(client: Client): void {
    this.isNewClient = false;
    this.currentClient = { ...client }; // Clonar para evitar referencias directas
    this.error = null;
    this.formTitle = 'Editar Cliente';
    this.clientModal.show();
  }

  saveClient(client: Client): void {
    if (this.guardando) return;
    this.guardando = true;
    this.error = null;

    const peticion = this.isNewClient
      ? this.clientService.post(client)
      : this.clientService.put(client);
    peticion.subscribe({
      next: () => {
        this.guardando = false;
        this.clientModal.hide();
        this.loadClients();
      },
      error: (err) => {
        // El formulario sigue abierto con lo escrito
        this.guardando = false;
        this.error = mensajeError(err, 'Error al guardar el cliente');
      },
    });
  }

  async deleteClient(client: Client): Promise<void> {
    const activo = client.status === 1;
    const confirmado = await this.dialogo.confirmar({
      titulo: `${activo ? 'Desactivar' : 'Activar'} el cliente ${client.name}`,
      accion: activo ? 'Desactivar' : 'Activar',
      peligro: activo,
    });
    if (!confirmado) return;

    this.clientService.changeStatus(client).subscribe({
      next: () => this.loadClients(),
      error: (err) => {
        this.error = mensajeError(err, 'Error al cambiar el estado del cliente');
      },
    });
  }
}
