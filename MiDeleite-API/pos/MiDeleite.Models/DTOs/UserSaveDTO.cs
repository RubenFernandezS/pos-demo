using System.ComponentModel.DataAnnotations;

namespace MiDeleite.Models.DTOs
{
    /// <summary>Datos que se reciben al crear o editar un usuario.</summary>
    public class UserSaveDTO
    {
        public const int MaxId = 10; // igual que la columna user.id
        public const int MinPassword = 8;

        [Required, StringLength(MaxId)]
        public string Id { get; set; } = "";

        [Required, StringLength(50)]
        public string UserName { get; set; } = "";

        [Required, StringLength(100)]
        public string Name { get; set; } = "";

        [Required, RegularExpression("^(admin|user)$")]
        public string Role { get; set; } = "";

        [Range(0, 1)]
        public int Status { get; set; } = 1;

        // Obligatoria al crear. Al editar, vacía significa "no cambiar".
        public string? Password { get; set; }
    }
}
