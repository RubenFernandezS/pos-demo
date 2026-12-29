using System.ComponentModel.DataAnnotations;

namespace MiDeleite.Models
{
    public class Bill
    {
        public int Id { get; set; }
        public int IdClient { get; set; } //FK Client

        public DateTimeOffset Date { get; set; }

        public decimal Total { get; set; }

        public int Status { get; set; } = 1; //1 = activo 0 = inactivo

        public decimal MontoEfectivo { get; set; }
        public decimal MontoTarjeta { get; set; }
        public decimal MontoSinpe { get; set; }

        public int NoReferenciaTarjeta { get; set; }
        public int NoReferenciaSinpe { get; set; }

    }
}
