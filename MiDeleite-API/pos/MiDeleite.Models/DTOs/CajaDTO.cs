namespace MiDeleite.Models.DTOs
{
    public class AbrirCajaDTO
    {
        public decimal MontoApertura { get; set; }
    }

    public class CerrarCajaDTO
    {
        public int Version { get; set; } // La del resumen que vio el usuario
    }
}
