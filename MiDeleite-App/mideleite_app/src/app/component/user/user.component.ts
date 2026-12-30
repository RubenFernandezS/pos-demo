import { Component, ElementRef, ViewChild } from '@angular/core';
import { User } from 'src/app/models/user';
import { DemoService } from 'src/app/services/demo.service';
import { DialogoService } from 'src/app/services/dialogo.service';
import { mensajeError } from 'src/app/utils/http';
import { UserService } from 'src/app/services/user.service';

declare var bootstrap: any;

@Component({
    selector: 'app-user',
    templateUrl: './user.component.html',
    standalone: false
})
export class UserComponent {
  readonly demo = this.demoService.datos;
  users: User[] = [];
  loading: boolean = false;
  guardando: boolean = false;
  error: string | null = null;

  // Cliente para editar o nuevo cliente
  currentUser: User = this.resetUser();
  formTitle: string = 'Usuario';
  isNewUser: boolean = true;

  // Referencia al modal
  userModal: any;
  @ViewChild('userFormModal') userFormModal!: ElementRef;

  constructor(
    private userService: UserService,
    private dialogo: DialogoService,
    private demoService: DemoService
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  ngAfterViewInit() {
    // Inicializar el modal de Bootstrap
    this.userModal = new bootstrap.Modal(this.userFormModal.nativeElement);
  }

  loadUsers(): void {
    this.loading = true;
    this.error = null;

    this.userService.get().subscribe({
      next: (response) => {
        this.users = response.reverse();
        this.loading = false;
      },
      error: (err) => {
        this.error = mensajeError(err, 'Error al cargar los usuarios');
        this.loading = false;
      },
    });
  }

  resetUser(): User {
    return {
      id: '',
      userName: '',
      name: '',
      password: '',
      role: '',
      status: 1,
    };
  }

  openAddModal(): void {
    this.isNewUser = true;
    this.currentUser = this.resetUser();
    this.error = null;
    this.formTitle = 'Agregar usuario';
    this.userModal.show();
  }

  openEditModal(user: User): void {
    this.isNewUser = false;
    this.currentUser.role = user.role;
    this.currentUser = { ...user, password: '' }; // Clonar para evitar referencias directas
    this.error = null;
    this.formTitle = 'Editar usuario';
    this.userModal.show();
  }

  saveUser(user: User): void {
    if (this.guardando) return;
    this.guardando = true;
    this.error = null;

    const peticion = this.isNewUser
      ? this.userService.post(user)
      : this.userService.put(user);
    peticion.subscribe({
      next: () => {
        this.guardando = false;
        this.userModal.hide();
        this.loadUsers();
      },
      error: (err) => {
        this.guardando = false;
        this.error = mensajeError(err, 'Error al guardar el usuario');
      },
    });
  }

  async deleteUser(user: User): Promise<void> {
    const activo = user.status === 1;
    const confirmado = await this.dialogo.confirmar({
      titulo: `${activo ? 'Desactivar' : 'Activar'} el usuario ${user.name}`,
      accion: activo ? 'Desactivar' : 'Activar',
      peligro: activo,
    });
    if (!confirmado) return;

    this.userService.changeStatus(user).subscribe({
      next: () => {
        this.loadUsers();
      },
      error: (err) => {
        this.error = mensajeError(err, 'Error al cambiar el estado del usuario');
      },
    });
  }
}
