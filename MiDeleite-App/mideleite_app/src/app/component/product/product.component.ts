import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Product } from '../../models/product';
import { ProductService } from '../../services/product.service';
import { CategoryService } from 'src/app/services/category.service';
import { Category } from 'src/app/models/category';
import { Response } from 'src/app/models/response';
import { AuthService } from 'src/app/services/auth.service';

declare var bootstrap: any;

@Component({
  selector: 'app-product',
  templateUrl: './product.component.html',
  styleUrls: ['./product.component.css'],
})
export class ProductComponent implements OnInit {
  products: Product[] = [];
  categorys: Category[] = [];
  isAdmin: boolean = this.authService.userData?.role === 'admin';
  loading: boolean = false;
  error: string | null = null;

  // Producto para editar o nuevo producto
  currentProduct: Product = this.resetProduct();
  formTitle: string = 'Producto';
  isNewProduct: boolean = true;

  // Referencia al modal
  productModal: any;
  @ViewChild('productFormModal') productFormModal!: ElementRef;

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private authService: AuthService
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

  loadProducts(): void {
    this.loading = true;
    this.error = null;

    this.productService.get().subscribe({
      next: (data) => {
        this.products = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error al cargar los productos: ' + err.message;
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
        this.error = 'Error al cargar las categorías: ' + err.message;
        this.loading = false;
      },
    });
  }

  resetProduct(): Product {
    const defaultCategoryId =
      this.categorys.length > 0 ? this.categorys[0].id : 0;
    return {
      id: 0,
      name: '',
      description: '',
      price: 0,
      cost: 0,
      stock: 0,
      idCategory: 0,
      status: 1,
    };
  }

  openAddModal(): void {
    this.isNewProduct = true;
    this.currentProduct = this.resetProduct();
    this.formTitle = 'Agregar Producto';
    // Asegurarse de que las categorías estén cargadas
    if (this.categorys.length === 0) {
      this.getCategory();
    }

    this.productModal.show();
  }

  openEditModal(product: Product): void {
    this.isNewProduct = false;
    this.currentProduct = { ...product }; // Clonar para evitar referencias directas
    this.formTitle = 'Editar Producto';
    // Asegurarse de que las categorías estén cargadas
    if (this.categorys.length === 0) {
      this.getCategory();
    }
    this.productModal.show();
  }

  saveProduct(product: Product): void {
    if (this.isNewProduct) {
      this.productService.post(product).subscribe({
        next: (data: Response<Product>) => {
          this.loadProducts();
          this.productModal.hide();
        },
        error: (err) => {
          this.error = 'Error al agregar el producto: ' + err.message;
        },
      });
    } else {
      this.productService.put(product).subscribe({
        next: (data: Response<Product>) => {
          this.loadProducts();
          this.productModal.hide();
        },
        error: (err) => {
          this.error = 'Error al actualizar el producto: ' + err.message;
        },
      });
    }
  }

  deleteProduct(product: Product): void {
    this.productService.changeStatus(product).subscribe({
      next: () => {
        this.loadProducts();
      },
      error: (err) => {
        this.error = 'Error al eliminar el producto: ' + err.message;
      },
    });
  }
}
