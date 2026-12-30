using Microsoft.EntityFrameworkCore;
using MiDeleite.Models;
using MiDeleite.Models.DTOs;

namespace MiDeleite.AccessData.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        //Agregar los modelos
        public DbSet<Category> Category { get; set; }
        public DbSet<Client> Client { get; set; }
        public DbSet<Product> Product { get; set; }
        public DbSet<Bill> Bill { get; set; }
        public DbSet<Concept> Concept { get; set; }
        public DbSet<CierresCaja> CierresCaja { get; set; }
        public DbSet<User> User { get; set; }
        public DbSet<Negocio> Negocio { get; set; }

        protected override void OnModelCreating(ModelBuilder mb)
        {
            // Los nombres de índices y claves son los que ya tenía la base.
            mb.Entity<Category>().Property(c => c.Name).HasColumnType("text");

            mb.Entity<Client>(e =>
            {
                e.Property(c => c.Name).HasColumnType("text");
                e.Property(c => c.Cedula).HasColumnType("text");
                e.Property(c => c.PhoneNumber).HasColumnType("text");
                e.Property(c => c.Type).HasColumnType("text");
                e.Property(c => c.Email).HasColumnType("text");
                e.Property(c => c.Address).HasColumnType("text");
            });

            mb.Entity<Product>(e =>
            {
                e.Property(p => p.Name).HasColumnType("text");
                e.Property(p => p.Description).HasColumnType("text");
                e.Property(p => p.Price).HasPrecision(18, 2);
                e.Property(p => p.Cost).HasPrecision(18, 2);
                e.Property(p => p.Stock).IsConcurrencyToken(); // dos ventas a la vez no pisan existencias
                e.HasIndex(p => p.IdCategory).HasDatabaseName("FK_Product_Category_IdCategory");
                e.HasOne<Category>().WithMany().HasForeignKey(p => p.IdCategory)
                    .HasConstraintName("FK_Product_Category_IdCategory").OnDelete(DeleteBehavior.Restrict);
            });

            mb.Entity<Bill>(e =>
            {
                e.Property(b => b.Date).HasColumnType("datetime");
                e.Property(b => b.Total).HasPrecision(18, 2);
                e.Property(b => b.MontoEfectivo).HasPrecision(18, 2);
                e.Property(b => b.MontoTarjeta).HasPrecision(18, 2);
                e.Property(b => b.MontoSinpe).HasPrecision(18, 2);
                e.Property(b => b.NoReferenciaTarjeta).HasMaxLength(Models.Bill.MaxReferencia);
                e.Property(b => b.NoReferenciaSinpe).HasMaxLength(Models.Bill.MaxReferencia);
                e.Property(b => b.Status).IsConcurrencyToken(); // no anular dos veces
                e.Property(b => b.IdUser).HasMaxLength(10);
                e.Property(b => b.MotivoAnulacion).HasMaxLength(AnularDTO.MaxMotivo);
                e.Property(b => b.IdUserAnulacion).HasMaxLength(10);
                e.Property(b => b.FechaAnulacion).HasColumnType("datetime");
                e.HasIndex(b => b.Date); // filtros por día
                e.HasIndex(b => b.ClaveVenta).IsUnique();
                e.HasOne<User>().WithMany().HasForeignKey(b => b.IdUser).OnDelete(DeleteBehavior.Restrict);
                e.HasOne<CierresCaja>().WithMany().HasForeignKey(b => b.IdCaja).OnDelete(DeleteBehavior.Restrict);
                e.HasIndex(b => b.IdClient).HasDatabaseName("FK_Bills_Clients_IdClient");
                e.HasOne<Client>().WithMany().HasForeignKey(b => b.IdClient)
                    .HasConstraintName("FK_Bills_Clients_IdClient").OnDelete(DeleteBehavior.Restrict);
            });

            mb.Entity<Concept>(e =>
            {
                e.Property(c => c.Price).HasPrecision(18, 2);
                e.Property(c => c.SubTotal).HasPrecision(18, 2);
                e.HasIndex(c => c.IdBill).HasDatabaseName("FK_Bills_Concept_IdBill");
                e.HasIndex(c => c.IdProduct).HasDatabaseName("FK_Products_Concept_IdProduct");
                e.HasOne<Bill>().WithMany(b => b.Concepts).HasForeignKey(c => c.IdBill)
                    .HasConstraintName("FK_Bills_Concept_IdBill").OnDelete(DeleteBehavior.Restrict);
                e.HasOne<Product>().WithMany().HasForeignKey(c => c.IdProduct)
                    .HasConstraintName("FK_Products_Concept_IdProduct").OnDelete(DeleteBehavior.Restrict);
            });

            mb.Entity<CierresCaja>(e =>
            {
                e.Property(c => c.HoraApertura).HasColumnType("datetime");
                e.Property(c => c.HoraCierre).HasColumnType("datetime");
                e.Property(c => c.Total).HasPrecision(18, 2);
                e.Property(c => c.MontoEfectivo).HasPrecision(18, 2);
                e.Property(c => c.MontoTarjeta).HasPrecision(18, 2);
                e.Property(c => c.MontoSinpe).HasPrecision(18, 2);
                e.Property(c => c.MontoApertura).HasPrecision(18, 2);
                e.Property(c => c.EfectivoContado).HasPrecision(18, 2);
                e.Property(c => c.IdUser).HasMaxLength(10);
                e.Property(c => c.AbiertaPor).HasMaxLength(10);
                e.Property(c => c.Version).IsConcurrencyToken();
                e.Property(c => c.IdUserCierre).HasMaxLength(10);
                e.HasIndex(c => c.HoraCierre); // filtros por día
                e.HasIndex(c => c.AbiertaPor).IsUnique();
                e.HasOne<User>().WithMany().HasForeignKey(c => c.IdUser).OnDelete(DeleteBehavior.Restrict);
            });

            mb.Entity<User>(e =>
            {
                e.Property(u => u.Id).HasMaxLength(10);
                e.Property(u => u.UserName).HasMaxLength(100);
                e.Property(u => u.Name).HasMaxLength(200);
                e.Property(u => u.Password).HasMaxLength(400);
                e.Property(u => u.Role).HasMaxLength(45);
                e.HasIndex(u => u.UserName).IsUnique().HasDatabaseName("userName_UNIQUE");
            });

            mb.Entity<Negocio>(e =>
            {
                e.Property(n => n.Id).ValueGeneratedNever();
                e.Property(n => n.Nombre).HasMaxLength(100);
                e.Property(n => n.Propietario).HasMaxLength(100);
                e.Property(n => n.Cedula).HasMaxLength(20);
                e.Property(n => n.Direccion).HasMaxLength(200);
                e.Property(n => n.Telefono).HasMaxLength(20);
                e.Property(n => n.Email).HasMaxLength(100);
                e.Property(n => n.Mensaje).HasMaxLength(200);
                e.Property(n => n.Logo).HasColumnType("mediumblob");
            });
        }
    }
}
