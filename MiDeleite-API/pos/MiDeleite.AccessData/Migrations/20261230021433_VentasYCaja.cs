using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MiDeleite.AccessData.Migrations
{
    /// <inheritdoc />
    public partial class VentasYCaja : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Bills_Clients_IdClient",
                table: "Bill");

            migrationBuilder.DropForeignKey(
                name: "FK_Bills_Concept_IdBill",
                table: "Concept");

            migrationBuilder.DropForeignKey(
                name: "FK_Products_Concept_IdProduct",
                table: "Concept");

            migrationBuilder.DropForeignKey(
                name: "FK_Product_Category_IdCategory",
                table: "Product");

            migrationBuilder.AlterColumn<decimal>(
                name: "SubTotal",
                table: "Concept",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                oldClrType: typeof(double),
                oldType: "double");

            migrationBuilder.AlterColumn<decimal>(
                name: "Price",
                table: "Concept",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                oldClrType: typeof(double),
                oldType: "double");

            migrationBuilder.AlterColumn<decimal>(
                name: "Total",
                table: "CierresCaja",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                oldClrType: typeof(double),
                oldType: "double");

            migrationBuilder.AlterColumn<decimal>(
                name: "MontoTarjeta",
                table: "CierresCaja",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                oldClrType: typeof(double),
                oldType: "double");

            migrationBuilder.AlterColumn<decimal>(
                name: "MontoSinpe",
                table: "CierresCaja",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                oldClrType: typeof(double),
                oldType: "double");

            migrationBuilder.AlterColumn<decimal>(
                name: "MontoEfectivo",
                table: "CierresCaja",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                oldClrType: typeof(double),
                oldType: "double");

            migrationBuilder.AlterColumn<decimal>(
                name: "MontoApertura",
                table: "CierresCaja",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                oldClrType: typeof(double),
                oldType: "double");

            migrationBuilder.AlterColumn<DateTimeOffset>(
                name: "HoraCierre",
                table: "CierresCaja",
                type: "datetime",
                nullable: true,
                oldClrType: typeof(DateTime),
                oldType: "datetime");

            // Los cierres se guardaban en hora de Costa Rica (UTC-6); ahora en UTC
            migrationBuilder.Sql(
                "UPDATE `CierresCaja` SET `HoraApertura` = `HoraApertura` + INTERVAL 6 HOUR, " +
                "`HoraCierre` = `HoraCierre` + INTERVAL 6 HOUR;");

            migrationBuilder.AddColumn<string>(
                name: "AbiertaPor",
                table: "CierresCaja",
                type: "varchar(10)",
                maxLength: 10,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "IdUser",
                table: "CierresCaja",
                type: "varchar(10)",
                maxLength: 10,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<int>(
                name: "Version",
                table: "CierresCaja",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<Guid>(
                name: "ClaveVenta",
                table: "Bill",
                type: "char(36)",
                nullable: true,
                collation: "ascii_general_ci");

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "FechaAnulacion",
                table: "Bill",
                type: "datetime",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "IdCaja",
                table: "Bill",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "IdUser",
                table: "Bill",
                type: "varchar(10)",
                maxLength: 10,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "IdUserAnulacion",
                table: "Bill",
                type: "varchar(10)",
                maxLength: 10,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "MotivoAnulacion",
                table: "Bill",
                type: "varchar(200)",
                maxLength: 200,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_CierresCaja_AbiertaPor",
                table: "CierresCaja",
                column: "AbiertaPor",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CierresCaja_IdUser",
                table: "CierresCaja",
                column: "IdUser");

            migrationBuilder.CreateIndex(
                name: "IX_Bill_ClaveVenta",
                table: "Bill",
                column: "ClaveVenta",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Bill_IdCaja",
                table: "Bill",
                column: "IdCaja");

            migrationBuilder.CreateIndex(
                name: "IX_Bill_IdUser",
                table: "Bill",
                column: "IdUser");

            migrationBuilder.AddForeignKey(
                name: "FK_Bill_CierresCaja_IdCaja",
                table: "Bill",
                column: "IdCaja",
                principalTable: "CierresCaja",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Bill_User_IdUser",
                table: "Bill",
                column: "IdUser",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Bills_Clients_IdClient",
                table: "Bill",
                column: "IdClient",
                principalTable: "Client",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_CierresCaja_User_IdUser",
                table: "CierresCaja",
                column: "IdUser",
                principalTable: "User",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Bills_Concept_IdBill",
                table: "Concept",
                column: "IdBill",
                principalTable: "Bill",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Products_Concept_IdProduct",
                table: "Concept",
                column: "IdProduct",
                principalTable: "Product",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Product_Category_IdCategory",
                table: "Product",
                column: "IdCategory",
                principalTable: "Category",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Bill_CierresCaja_IdCaja",
                table: "Bill");

            migrationBuilder.DropForeignKey(
                name: "FK_Bill_User_IdUser",
                table: "Bill");

            migrationBuilder.DropForeignKey(
                name: "FK_Bills_Clients_IdClient",
                table: "Bill");

            migrationBuilder.DropForeignKey(
                name: "FK_CierresCaja_User_IdUser",
                table: "CierresCaja");

            migrationBuilder.DropForeignKey(
                name: "FK_Bills_Concept_IdBill",
                table: "Concept");

            migrationBuilder.DropForeignKey(
                name: "FK_Products_Concept_IdProduct",
                table: "Concept");

            migrationBuilder.DropForeignKey(
                name: "FK_Product_Category_IdCategory",
                table: "Product");

            migrationBuilder.DropIndex(
                name: "IX_CierresCaja_AbiertaPor",
                table: "CierresCaja");

            migrationBuilder.DropIndex(
                name: "IX_CierresCaja_IdUser",
                table: "CierresCaja");

            migrationBuilder.DropIndex(
                name: "IX_Bill_ClaveVenta",
                table: "Bill");

            migrationBuilder.DropIndex(
                name: "IX_Bill_IdCaja",
                table: "Bill");

            migrationBuilder.DropIndex(
                name: "IX_Bill_IdUser",
                table: "Bill");

            migrationBuilder.DropColumn(
                name: "AbiertaPor",
                table: "CierresCaja");

            migrationBuilder.DropColumn(
                name: "IdUser",
                table: "CierresCaja");

            migrationBuilder.DropColumn(
                name: "Version",
                table: "CierresCaja");

            migrationBuilder.DropColumn(
                name: "ClaveVenta",
                table: "Bill");

            migrationBuilder.DropColumn(
                name: "FechaAnulacion",
                table: "Bill");

            migrationBuilder.DropColumn(
                name: "IdCaja",
                table: "Bill");

            migrationBuilder.DropColumn(
                name: "IdUser",
                table: "Bill");

            migrationBuilder.DropColumn(
                name: "IdUserAnulacion",
                table: "Bill");

            migrationBuilder.DropColumn(
                name: "MotivoAnulacion",
                table: "Bill");

            migrationBuilder.AlterColumn<double>(
                name: "SubTotal",
                table: "Concept",
                type: "double",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldPrecision: 18,
                oldScale: 2);

            migrationBuilder.AlterColumn<double>(
                name: "Price",
                table: "Concept",
                type: "double",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldPrecision: 18,
                oldScale: 2);

            migrationBuilder.AlterColumn<double>(
                name: "Total",
                table: "CierresCaja",
                type: "double",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldPrecision: 18,
                oldScale: 2);

            migrationBuilder.AlterColumn<double>(
                name: "MontoTarjeta",
                table: "CierresCaja",
                type: "double",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldPrecision: 18,
                oldScale: 2);

            migrationBuilder.AlterColumn<double>(
                name: "MontoSinpe",
                table: "CierresCaja",
                type: "double",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldPrecision: 18,
                oldScale: 2);

            migrationBuilder.AlterColumn<double>(
                name: "MontoEfectivo",
                table: "CierresCaja",
                type: "double",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldPrecision: 18,
                oldScale: 2);

            migrationBuilder.AlterColumn<double>(
                name: "MontoApertura",
                table: "CierresCaja",
                type: "double",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldPrecision: 18,
                oldScale: 2);

            migrationBuilder.AlterColumn<DateTime>(
                name: "HoraCierre",
                table: "CierresCaja",
                type: "datetime",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified),
                oldClrType: typeof(DateTimeOffset),
                oldType: "datetime",
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Bills_Clients_IdClient",
                table: "Bill",
                column: "IdClient",
                principalTable: "Client",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Bills_Concept_IdBill",
                table: "Concept",
                column: "IdBill",
                principalTable: "Bill",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Products_Concept_IdProduct",
                table: "Concept",
                column: "IdProduct",
                principalTable: "Product",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Product_Category_IdCategory",
                table: "Product",
                column: "IdCategory",
                principalTable: "Category",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
