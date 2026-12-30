import { Component } from '@angular/core';
import { AuthService } from 'src/app/services/auth.service';

declare var bootstrap: any;

@Component({
    selector: 'app-header',
    templateUrl: './header.component.html',
    styleUrls: ['./header.component.css'],
    standalone: false
})
export class HeaderComponent {
  user = this.authService.userData;
  opciones = [
    { ruta: '/pos', nombre: 'Punto de venta' },
    { ruta: '/producto', nombre: 'Productos' },
    { ruta: '/cliente', nombre: 'Clientes' },
    { ruta: '/facturacion', nombre: 'Facturación' },
    { ruta: '/reportes', nombre: 'Reportes' },
    ...(this.user?.role === 'admin'
      ? [{ ruta: '/user', nombre: 'Usuarios' }]
      : []),
  ];

  constructor(private authService: AuthService) {}

  // En tableta el menú se despliega sobre la pantalla: al elegir, se recoge
  cerrarMenu() {
    const menu = document.getElementById('navbarNav');
    if (menu?.classList.contains('show')) {
      bootstrap.Collapse.getInstance(menu)?.hide();
    }
  }

  logout() {
    this.authService.logout();
  }
}
