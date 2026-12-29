import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Client } from '../../models/client';
import { ClientService } from '../../services/client.service';
import { Response } from 'src/app/models/response';

declare var bootstrap: any;

@Component({
  selector: 'app-client',
  templateUrl: './client.component.html',
  styleUrls: ['./client.component.css'],
})
export class ClientComponent implements OnInit {
  clients: Client[] = [];
  loading: boolean = false;
  error: string | null = null;

  // Cliente para editar o nuevo cliente
  currentClient: Client = this.resetClient();
  formTitle: string = 'Cliente';
  isNewClient: boolean = true;

  // Referencia al modal
  clientModal: any;
  @ViewChild('clientFormModal') clientFormModal!: ElementRef;

  constructor(private clientService: ClientService) {}

  ngOnInit(): void {
    this.loadClients();
  }

  ngAfterViewInit() {
    // Inicializar el modal de Bootstrap
    this.clientModal = new bootstrap.Modal(this.clientFormModal.nativeElement);
  }

  loadClients(): void {
    this.loading = true;
    this.error = null;

    this.clientService.get().subscribe({
      next: (data) => {
        this.clients = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error al cargar los clientes: ' + err.message;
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
    this.formTitle = 'Agregar Cliente';
    this.clientModal.show();
  }

  openEditModal(client: Client): void {
    this.isNewClient = false;
    this.currentClient = { ...client }; // Clonar para evitar referencias directas
    this.formTitle = 'Editar Cliente';
    this.clientModal.show();
  }

  saveClient(client: Client): void {
    if (this.isNewClient) {
      this.clientService.post(client).subscribe({
        next: (data: Client) => {
          this.loadClients();
          this.clientModal.hide();
        },
        error: (err) => {
          this.error = 'Error al agregar el cliente: ' + err.message;
        },
      });
    } else {
      this.clientService.put(client).subscribe({
        next: () => {
          this.loadClients();
          this.clientModal.hide();
        },
        error: (err) => {
          this.error = 'Error al actualizar el cliente: ' + err.message;
        },
      });
    }
  }

  deleteClient(client: Client): void {
    this.clientService.changeStatus(client).subscribe({
      next: () => {
        this.loadClients();
      },
      error: (err) => {
        this.error = 'Error al eliminar el cliente: ' + err.message;
      },
    });
  }
}
