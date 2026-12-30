using System.Text.Json.Serialization;

namespace MiDeleite.Models
{
    /// <summary>Datos que salen en los tiquetes. Hay una sola fila.</summary>
    public class Negocio
    {
        public const int IdUnico = 1;

        public int Id { get; set; } = IdUnico;
        public string Nombre { get; set; } = "MiDeleite";
        public string Propietario { get; set; } = "";
        public string Cedula { get; set; } = "";
        public string Direccion { get; set; } = "";
        public string Telefono { get; set; } = "";
        public string Email { get; set; } = "";
        public string Mensaje { get; set; } = "¡Gracias por su compra!"; // Al pie del tiquete de venta

        // Se pide aparte (GET /Negocio/logo). Sin logo, la App usa el suyo.
        [JsonIgnore]
        public byte[]? Logo { get; set; }
        public bool TieneLogo => Logo != null;
    }
}
