using System.ComponentModel.DataAnnotations.Schema;

namespace MiDeleite.Models
{
    public class Concept
    {
        public int Id { get; set; }

        public int IdBill { get; set; } //Llave foránea a la tabla Bill

        public int Quantity { get; set; }

        public decimal Price { get; set; }
        public decimal SubTotal { get; set; }

        public int IdProduct { get; set; } //Llave foránea a la tabla product

        public int Status { get; set; } = 1; //1 = activo 0 = inactivo

        [NotMapped]
        public string? Producto { get; set; } // Nombre, solo para mostrar
    }
}
