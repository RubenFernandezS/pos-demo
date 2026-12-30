using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace MiDeleite.Models
{
    /// <summary>Turno de caja de un usuario. Está abierta mientras HoraCierre esté vacía.</summary>
    public class CierresCaja
    {
        public int Id { get; set; }
        public string? IdUser { get; set; } //FK User; vacío en cierres antiguos
        public DateTimeOffset HoraApertura { get; set; } // UTC
        public DateTimeOffset? HoraCierre { get; set; } // UTC
        public decimal Total { get; set; }
        public decimal MontoEfectivo { get; set; }
        public decimal MontoTarjeta { get; set; }
        public decimal MontoSinpe { get; set; }
        public int TotalTiquetes { get; set; }
        public decimal MontoApertura { get; set; }
        // Lo que se contó al cerrar. Vacío en cierres antiguos o si el administrador
        // cerró la caja de otro sin contarla.
        public decimal? EfectivoContado { get; set; }

        // Igual a IdUser mientras está abierta y nulo al cerrar. Su índice único
        // impide que un usuario tenga dos cajas abiertas.
        [JsonIgnore]
        public string? AbiertaPor { get; set; }

        public string? IdUserCierre { get; set; } // Quién la cerró; vacío en cierres antiguos

        // Cambia con cada venta, anulación y cierre: evita cerrar con totales viejos
        public int Version { get; set; }

        [NotMapped]
        public string? Cajero { get; set; } // Nombre, solo para mostrar

        [NotMapped]
        public string? CajeroCierre { get; set; } // Nombre de quien la cerró
    }
}
