using System.ComponentModel.DataAnnotations.Schema;

namespace MiDeleite.Models
{
    public class Bill
    {
        public int Id { get; set; }
        public int IdClient { get; set; } //FK Client

        public DateTimeOffset Date { get; set; } // Se guarda en UTC

        public decimal Total { get; set; }

        public int Status { get; set; } = 1; //1 = activo 0 = anulada

        public decimal MontoEfectivo { get; set; }
        public decimal MontoTarjeta { get; set; }
        public decimal MontoSinpe { get; set; }

        public int NoReferenciaTarjeta { get; set; }
        public int NoReferenciaSinpe { get; set; }

        // Vacíos en las facturas anteriores a la caja en el servidor,
        // que tampoco descontaron inventario.
        public string? IdUser { get; set; } //FK User: quién vendió
        public int? IdCaja { get; set; } //FK CierresCaja

        // Identifica el intento de cobro: repetirlo no crea otra factura
        public Guid? ClaveVenta { get; set; }

        public string? MotivoAnulacion { get; set; }
        public string? IdUserAnulacion { get; set; }
        public DateTimeOffset? FechaAnulacion { get; set; }

        public List<Concept> Concepts { get; set; } = [];

        [NotMapped]
        public string? Cliente { get; set; } // Nombre, solo para mostrar

        [NotMapped]
        public string? Cajero { get; set; } // Nombre, solo para mostrar
    }
}
