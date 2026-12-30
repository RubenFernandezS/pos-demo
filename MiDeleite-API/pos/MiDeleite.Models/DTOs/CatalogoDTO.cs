using System.ComponentModel.DataAnnotations;

namespace MiDeleite.Models.DTOs
{
    public class ProductoSaveDTO
    {
        [Required(ErrorMessage = "El nombre es requerido."), StringLength(100, ErrorMessage = "El nombre no puede exceder 100 caracteres.")]
        public string? Name { get; set; }

        [Required(ErrorMessage = "La descripción es requerida."), StringLength(500, ErrorMessage = "La descripción no puede exceder 500 caracteres.")]
        public string? Description { get; set; }

        [Range(0, 999_999_999, ErrorMessage = "El precio no es válido.")]
        public decimal Price { get; set; }

        [Range(0, 999_999_999, ErrorMessage = "El costo no es válido.")]
        public decimal Cost { get; set; }

        [Range(0, int.MaxValue, ErrorMessage = "Las existencias no pueden ser negativas.")]
        public int Stock { get; set; }

        // Existencias que mostraba el formulario al abrirse. Al editar, permite
        // distinguir un ajuste hecho a mano de un valor que las ventas ya cambiaron.
        public int? StockAnterior { get; set; }

        // Vacío: al crear usa el valor por defecto y al editar conserva el actual
        [Range(0, int.MaxValue, ErrorMessage = "El mínimo de existencias no puede ser negativo.")]
        public int? StockMinimo { get; set; }

        public int IdCategory { get; set; }

        [Range(0, 1, ErrorMessage = "El estado no es válido.")]
        public int Status { get; set; } = 1;
    }

    public class ClienteSaveDTO
    {
        [Required(ErrorMessage = "El nombre es requerido."), StringLength(100, ErrorMessage = "El nombre no puede exceder 100 caracteres.")]
        public string? Name { get; set; }

        [Required(ErrorMessage = "La cédula es requerida."), StringLength(15, ErrorMessage = "La cédula no puede exceder 15 caracteres.")]
        public string? Cedula { get; set; }

        [Required(ErrorMessage = "El teléfono es requerido."), StringLength(15, ErrorMessage = "El teléfono no puede exceder 15 caracteres.")]
        public string? PhoneNumber { get; set; }

        [Required(ErrorMessage = "El tipo de cliente es requerido.")]
        public string? Type { get; set; }

        [StringLength(100, ErrorMessage = "El email no puede exceder 100 caracteres.")]
        public string? Email { get; set; }

        [StringLength(200, ErrorMessage = "La dirección no puede exceder 200 caracteres.")]
        public string? Address { get; set; }

        [Range(0, 1, ErrorMessage = "El estado no es válido.")]
        public int Status { get; set; } = 1;
    }

    public class CategoriaSaveDTO
    {
        [Required(ErrorMessage = "El nombre es requerido."), StringLength(100, ErrorMessage = "El nombre no puede exceder 100 caracteres.")]
        public string? Name { get; set; }
    }

    /// <summary>Activa o desactiva. Status es el estado que veía el usuario.</summary>
    public class CambiarEstadoDTO
    {
        public int Id { get; set; }
        public int Status { get; set; }
    }
}
