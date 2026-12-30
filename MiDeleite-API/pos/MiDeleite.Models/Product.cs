using System;

namespace MiDeleite.Models
{
    public class Product
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Description { get; set; }
        public decimal Price { get; set; }
        public decimal Cost { get; set; }
        public int Stock { get; set; }
        public int StockMinimo { get; set; } = 5; // Con estas existencias o menos, avisa al administrador
        public int IdCategory { get; set; }// FK Category
        public int Status { get; set; } = 1; // 1 = activo 0 = inactivo
    }
}