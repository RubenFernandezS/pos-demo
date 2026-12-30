import { Component, OnDestroy } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from 'src/app/services/auth.service';
import { ProductService } from 'src/app/services/product.service';

declare var bootstrap: any;

@Component({
    selector: 'app-header',
    templateUrl: './header.component.html',
    styleUrls: ['./header.component.css'],
    standalone: false
})
export class HeaderComponent implements OnDestroy {
  user = this.authService.userData;
  opciones = [
    { ruta: '/pos', nombre: 'Punto de venta' },
    { ruta: '/producto', nombre: 'Productos' },
    { ruta: '/cliente', nombre: 'Clientes' },
    { ruta: '/facturacion', nombre: 'Facturación' },
    { ruta: '/reportes', nombre: 'Reportes' },
    ...(this.user?.role === 'admin'
      ? [
          { ruta: '/categoria', nombre: 'Categorías' },
          { ruta: '/user', nombre: 'Usuarios' },
          { ruta: '/negocio', nombre: 'Negocio' },
        ]
      : []),
  ];

  bajas = this.productService.existenciasBajas;
  private navegacion = this.router.events
    .pipe(filter((e) => e instanceof NavigationEnd))
    .subscribe(() => this.productService.actualizarBajas());

  constructor(
    private authService: AuthService,
    private productService: ProductService,
    private router: Router
  ) {
    this.productService.actualizarBajas();
  }

  ngOnDestroy() {
    this.navegacion.unsubscribe();
  }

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
