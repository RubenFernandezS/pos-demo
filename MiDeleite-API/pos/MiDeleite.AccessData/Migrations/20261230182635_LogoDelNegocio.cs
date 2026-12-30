using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MiDeleite.AccessData.Migrations
{
    /// <inheritdoc />
    public partial class LogoDelNegocio : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte[]>(
                name: "Logo",
                table: "Negocio",
                type: "mediumblob",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Logo",
                table: "Negocio");
        }
    }
}
