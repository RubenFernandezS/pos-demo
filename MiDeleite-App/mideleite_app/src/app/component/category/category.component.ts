import { Component, OnInit } from '@angular/core';
import { Category } from 'src/app/models/category';
import { AvisosService } from 'src/app/services/avisos.service';
import { CategoryService } from 'src/app/services/category.service';
import { DialogoService } from 'src/app/services/dialogo.service';
import { claseSabor } from 'src/app/utils/sabor';
import { mensajeError } from 'src/app/utils/http';

@Component({
    selector: 'app-category',
    templateUrl: './category.component.html',
    styleUrls: ['./category.component.css'],
    standalone: false
})
export class CategoryComponent implements OnInit {
  categorias: Category[] = [];
  loading: boolean = false;
  error: string | null = null;

  constructor(
    private categoryService: CategoryService,
    private avisos: AvisosService,
    private dialogo: DialogoService
  ) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.loading = true;
    this.error = null;
    this.categoryService.get().subscribe({
      next: (data) => {
        this.categorias = data.sort((a, b) => a.id - b.id);
        this.loading = false;
      },
      error: (err) => {
        this.error = mensajeError(err, 'Error al cargar las categorías');
        this.loading = false;
      },
    });
  }

  sabor(id: number): string {
    return claseSabor(id, this.categorias);
  }

  async agregar(): Promise<void> {
    const nombre = await this.dialogo.pedirTexto({
      titulo: 'Agregar categoría',
      campo: 'Nombre',
      maximo: 100,
      accion: 'Agregar',
    });
    if (!nombre) return;

    this.categoryService.post(nombre).subscribe({
      next: () => this.listo('Categoría agregada'),
      error: (err) => this.fallo(err, 'Error al agregar la categoría'),
    });
  }

  async editar(categoria: Category): Promise<void> {
    const nombre = await this.dialogo.pedirTexto({
      titulo: `Cambiar el nombre de ${categoria.name}`,
      campo: 'Nombre',
      valor: categoria.name,
      maximo: 100,
      accion: 'Guardar',
    });
    if (!nombre || nombre === categoria.name) return;

    this.categoryService.put(categoria.id, nombre).subscribe({
      next: () => this.listo('Categoría guardada'),
      error: (err) => this.fallo(err, 'Error al guardar la categoría'),
    });
  }

  async eliminar(categoria: Category): Promise<void> {
    const confirmado = await this.dialogo.confirmar({
      titulo: `Eliminar la categoría ${categoria.name}`,
      mensaje: 'Solo se puede eliminar si no tiene productos, ni siquiera inactivos.',
      accion: 'Eliminar',
      peligro: true,
    });
    if (!confirmado) return;

    this.categoryService.delete(categoria.id).subscribe({
      next: () => this.listo('Categoría eliminada'),
      error: (err) => this.fallo(err, 'Error al eliminar la categoría'),
    });
  }

  private listo(mensaje: string): void {
    this.avisos.exito(mensaje);
    this.cargar();
  }

  private fallo(err: any, contexto: string): void {
    this.avisos.error(mensajeError(err, contexto));
  }
}
