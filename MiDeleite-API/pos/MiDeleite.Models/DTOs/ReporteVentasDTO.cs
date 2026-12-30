namespace MiDeleite.Models.DTOs
{
    /// <summary>Totales de un período, sin contar las facturas anuladas.</summary>
    public class ReporteVentasDTO
    {
        public decimal Total { get; set; }
        public decimal Efectivo { get; set; }
        public decimal Tarjeta { get; set; }
        public decimal Sinpe { get; set; }
        public List<ProductoVendidoDTO> Productos { get; set; } = [];
    }

    public class ProductoVendidoDTO
    {
        public string Nombre { get; set; } = "";
        public int Cantidad { get; set; }
    }
}
