import { Component, ElementRef, ViewChild } from '@angular/core';
import { User } from 'src/app/models/user';
import { UserService } from 'src/app/services/user.service';

declare var bootstrap: any;

@Component({
  selector: 'app-user',
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.css'],
})
export class UserComponent {
  users: User[] = [];
  loading: boolean = false;
  error: string | null = null;

  // Cliente para editar o nuevo cliente
  currentUser: User = this.resetUser();
  formTitle: string = 'Usuario';
  isNewUser: boolean = true;

  // Referencia al modal
  userModal: any;
  @ViewChild('userFormModal') userFormModal!: ElementRef;

  constructor(private userService: UserService) {
    this.loadUsers();
  }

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
        this.users = response;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error al cargar los usuarios: ' + err.message;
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
    this.formTitle = 'Agregar Usuario';
    this.userModal.show();
  }

  openEditModal(user: User): void {
    this.isNewUser = false;
    this.currentUser.role = user.role;
    this.currentUser = { ...user, password: '' }; // Clonar para evitar referencias directas
    this.error = null;
    this.formTitle = 'Editar Usuario';
    this.userModal.show();
  }

  saveUser(user: User): void {
    if (this.isNewUser) {
      this.userService.post(user).subscribe({
        next: () => {
          this.loadUsers();
          this.userModal.hide();
        },
        error: (err) => {
          this.error = err.error?.message || 'Error al agregar el usuario: ' + err.message;
        },
      });
    } else {
      this.userService.put(user).subscribe({
        next: () => {
          this.loadUsers();
          this.userModal.hide();
        },
        error: (err) => {
          this.error = err.error?.message ||
            'Error al actualizar el usuario: ' + err.message;
        },
      });
    }
  }

  deleteUser(user: User): void {
    this.userService.changeStatus(user).subscribe({
      next: () => {
        this.loadUsers();
      },
      error: (err) => {
        this.error = err.error?.message || 'Error al eliminar el usuario: ' + err.message;
      },
    });
  }
}
