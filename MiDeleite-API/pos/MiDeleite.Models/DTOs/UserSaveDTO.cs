using System.ComponentModel.DataAnnotations;

namespace MiDeleite.Models.DTOs
{
    /// <summary>Datos que se reciben al crear o editar un usuario.</summary>
    public class UserSaveDTO
    {
        public const int MaxId = 10; // igual que la columna user.id
        public const int MinPassword = 8;

        [Required(ErrorMessage = "La identificación es requerida."), StringLength(MaxId, ErrorMessage = "La identificación no puede exceder {1} caracteres.")]
        public string Id { get; set; } = "";

        [Required(ErrorMessage = "El nombre de usuario es requerido."), StringLength(50, ErrorMessage = "El nombre de usuario no puede exceder {1} caracteres.")]
        public string UserName { get; set; } = "";

        [Required(ErrorMessage = "El nombre es requerido."), StringLength(100, ErrorMessage = "El nombre no puede exceder {1} caracteres.")]
        public string Name { get; set; } = "";

        [Required(ErrorMessage = "El rol es requerido."), RegularExpression("^(admin|user)$", ErrorMessage = "El rol no es válido.")]
        public string Role { get; set; } = "";

        [Range(0, 1, ErrorMessage = "El estado no es válido.")]
        public int Status { get; set; } = 1;

        // Obligatoria al crear. Al editar, vacía significa "no cambiar".
        public string? Password { get; set; }
    }
}
