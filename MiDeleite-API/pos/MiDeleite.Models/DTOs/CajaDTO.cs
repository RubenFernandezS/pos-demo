using System.ComponentModel.DataAnnotations;

namespace MiDeleite.Models.DTOs
{
    public class AbrirCajaDTO
    {
        public decimal MontoApertura { get; set; }
    }

    public class CerrarCajaDTO
    {
        public int Version { get; set; } // La del resumen que vio el usuario

        [Range(0, 999_999_999, ErrorMessage = "El efectivo contado no es válido.")]
        public decimal? EfectivoContado { get; set; }
    }
}
