namespace MiDeleite.Models.DTOs
{
    /// <summary>Venta que envía la App. Los precios y el total los pone el servidor.</summary>
    public class VentaDTO
    {
        public Guid ClaveVenta { get; set; }
        public int IdClient { get; set; }
        public List<LineaVentaDTO> Lineas { get; set; } = [];
        public decimal MontoEfectivo { get; set; }
        public decimal MontoTarjeta { get; set; }
        public decimal MontoSinpe { get; set; }
        public string? NoReferenciaTarjeta { get; set; }
        public string? NoReferenciaSinpe { get; set; }
    }

    public class LineaVentaDTO
    {
        public int IdProduct { get; set; }
        public int Quantity { get; set; }
    }

    public class AnularDTO
    {
        public const int MaxMotivo = 200;
        public string? Motivo { get; set; }
    }
}
