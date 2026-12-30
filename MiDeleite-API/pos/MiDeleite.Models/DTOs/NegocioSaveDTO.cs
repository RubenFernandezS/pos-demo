using System.ComponentModel.DataAnnotations;

namespace MiDeleite.Models.DTOs
{
    /// <summary>Solo el nombre es obligatorio: lo vacío no sale en los tiquetes.</summary>
    public class NegocioSaveDTO
    {
        [Required(ErrorMessage = "El nombre es requerido."), StringLength(100, ErrorMessage = "El nombre no puede exceder 100 caracteres.")]
        public string? Nombre { get; set; }

        [StringLength(100, ErrorMessage = "El propietario no puede exceder 100 caracteres.")]
        public string? Propietario { get; set; }

        [StringLength(20, ErrorMessage = "La cédula no puede exceder 20 caracteres.")]
        public string? Cedula { get; set; }

        [StringLength(200, ErrorMessage = "La dirección no puede exceder 200 caracteres.")]
        public string? Direccion { get; set; }

        [StringLength(20, ErrorMessage = "El teléfono no puede exceder 20 caracteres.")]
        public string? Telefono { get; set; }

        [StringLength(100, ErrorMessage = "El correo no puede exceder 100 caracteres.")]
        public string? Email { get; set; }

        [StringLength(200, ErrorMessage = "El mensaje no puede exceder 200 caracteres.")]
        public string? Mensaje { get; set; }
    }
}
