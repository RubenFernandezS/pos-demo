using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MiDeleite.AccessData.Migrations
{
    /// <inheritdoc />
    public partial class EfectivoContadoYStockMinimo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "StockMinimo",
                table: "Product",
                type: "int",
                nullable: false,
                defaultValue: 5); // El mismo valor que usa Product.StockMinimo

            migrationBuilder.AddColumn<decimal>(
                name: "EfectivoContado",
                table: "CierresCaja",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "StockMinimo",
                table: "Product");

            migrationBuilder.DropColumn(
                name: "EfectivoContado",
                table: "CierresCaja");
        }
    }
}
