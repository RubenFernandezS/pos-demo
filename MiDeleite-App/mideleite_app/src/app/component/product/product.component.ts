import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { Product } from '../../models/product';
import { paginaVacia } from '../../models/pagina';
import { ProductService } from '../../services/product.service';
import { CategoryService } from 'src/app/services/category.service';
import { Category } from 'src/app/models/category';
import { AuthService } from 'src/app/services/auth.service';
import { DialogoService } from 'src/app/services/dialogo.service';
import { claseSabor } from 'src/app/utils/sabor';
import { mensajeError } from 'src/app/utils/http';

declare var bootstrap: any;

@Component({
    selector: 'app-product',
    templateUrl: './product.component.html',
    standalone: false
})
export class ProductComponent implements OnInit {
  products = paginaVacia<Product>();
  buscar: string = '';
  soloBajas: boolean = false;
  bajas = this.productService.existenciasBajas;
  categorys: Category[] = [];
  isAdmin: boolean = this.authService.userData?.role === 'admin';
  loading: boolean = false;
  guardando: boolean = false;
  error: string | null = null;
  private carga?: Subscription;

  // Producto para editar o nuevo producto
  currentProduct: Product = this.resetProduct();
  // Existencias al abrir el formulario: si no se tocan, el servidor conserva las suyas
  private stockAnterior: number = 0;
  formTitle: string = 'Producto';
  isNewProduct: boolean = true;

  // Referencia al modal
  productModal: any;
  @ViewChild('productFormModal') productFormModal!: ElementRef;

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private authService: AuthService,
    private dialogo: DialogoService
  ) {}

  ngOnInit(): void {
    this.getCategory();
    this.loadProducts();
  }

  ngAfterViewInit() {
    // Inicializar el modal de Bootstrap
    this.productModal = new bootstrap.Modal(
      this.productFormModal.nativeElement
    );
  }

  loadProducts(pagina: number = this.products.pagina): void {
    this.loading = true;
    this.error = null;

    this.carga?.unsubscribe();
    this.carga = this.productService.listado(this.buscar, pagina, this.soloBajas).subscribe({
      next: (data) => {
        this.products = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = mensajeError(err, 'Error al cargar los productos');
        this.loading = false;
      },
    });
  }

  getCategory() {
    this.categoryService.get().subscribe({
      next: (data) => {
        this.categorys = data;
      },
      error: (err) => {
        this.error = mensajeError(err, 'Error al cargar las categorías');
      },
    });
  }

  esBaja(product: Product): boolean {
    return product.status === 1 && product.stock <= product.stockMinimo;
  }

  getCategoryName(id: number): string {
    return this.categorys.find((c) => c.id === id)?.name ?? '—';
  }

  sabor(idCategoria: number): string {
    return claseSabor(idCategoria, this.categorys);
  }

  resetProduct(): Product {
    return {
      id: 0,
      name: '',
      description: '',
      price: 0,
      cost: 0,
      stock: 0,
      stockMinimo: 5,
      idCategory: 0,
      status: 1,
    };
  }

  openAddModal(): void {
    this.isNewProduct = true;
    this.openModal(this.resetProduct(), 'Agregar producto');
  }

  openEditModal(product: Product): void {
    this.isNewProduct = false;
    this.openModal({ ...product }, 'Editar producto'); // Clonar para evitar referencias directas
  }

  private openModal(product: Product, title: string): void {
    this.currentProduct = product;
    this.stockAnterior = product.stock;
    this.formTitle = title;
    this.error = null;
    // Asegurarse de que las categorías estén cargadas
    if (this.categorys.length === 0) {
      this.getCategory();
    }
    this.productModal.show();
  }

  saveProduct(product: Product): void {
    if (this.guardando) return;
    this.guardando = true;
    this.error = null;

    const peticion = this.isNewProduct
      ? this.productService.post(product)
      : this.productService.put(product, this.stockAnterior);
    peticion.subscribe({
      next: () => {
        this.guardando = false;
        this.productModal.hide();
        this.productService.actualizarBajas();
        this.loadProducts();
      },
      error: (err) => {
        // El formulario sigue abierto con lo escrito
        this.guardando = false;
        const mensaje = mensajeError(err, 'Error al guardar el producto');
        if (err.status === 409) this.loadProducts(); // Las existencias cambiaron
        this.error = mensaje;
      },
    });
  }

  async deleteProduct(product: Product): Promise<void> {
    const activo = product.status === 1;
    const confirmado = await this.dialogo.confirmar({
      titulo: `${activo ? 'Desactivar' : 'Activar'} el producto ${product.name}`,
      accion: activo ? 'Desactivar' : 'Activar',
      peligro: activo,
    });
    if (!confirmado) return;

    this.productService.changeStatus(product).subscribe({
      next: () => {
        this.productService.actualizarBajas();
        this.loadProducts();
      },
      error: (err) => {
        this.error = mensajeError(err, 'Error al cambiar el estado del producto');
      },
    });
  }
}
