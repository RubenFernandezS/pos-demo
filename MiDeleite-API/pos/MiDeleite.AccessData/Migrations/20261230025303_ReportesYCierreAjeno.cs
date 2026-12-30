using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MiDeleite.AccessData.Migrations
{
    /// <inheritdoc />
    public partial class ReportesYCierreAjeno : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "IdUserCierre",
                table: "CierresCaja",
                type: "varchar(10)",
                maxLength: 10,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_CierresCaja_HoraCierre",
                table: "CierresCaja",
                column: "HoraCierre");

            migrationBuilder.CreateIndex(
                name: "IX_Bill_Date",
                table: "Bill",
                column: "Date");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_CierresCaja_HoraCierre",
                table: "CierresCaja");

            migrationBuilder.DropIndex(
                name: "IX_Bill_Date",
                table: "Bill");

            migrationBuilder.DropColumn(
                name: "IdUserCierre",
                table: "CierresCaja");
        }
    }
}
