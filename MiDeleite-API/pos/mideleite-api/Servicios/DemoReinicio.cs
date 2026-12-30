using Microsoft.EntityFrameworkCore;
using MiDeleite.AccessData.Data;
using MiDeleite.Models;
using mideleite_api.Custom;

namespace mideleite_api.Servicios
{
    /// <summary>Prepara la base de la demostración al arrancar y la reinicia cada cierto tiempo.</summary>
    public class DemoReinicio(IServiceProvider servicios, ILogger<DemoReinicio> logger) : BackgroundService
    {
        private const int DiasHistorial = 30;
        private static readonly TimeSpan CostaRica = TimeSpan.FromHours(-6);

        // Si la base no se puede preparar, la API no arranca
        public override async Task StartAsync(CancellationToken cancelar)
        {
            using (var scope = servicios.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                if (db.Database.IsRelational()) await db.Database.MigrateAsync(cancelar);
            }
            await Reiniciar();
            await base.StartAsync(cancelar);
        }

        protected override async Task ExecuteAsync(CancellationToken cancelar)
        {
            using var reloj = new PeriodicTimer(TimeSpan.FromHours(Demo.HorasReinicio));
            while (await reloj.WaitForNextTickAsync(cancelar))
            {
                try
                {
                    await Reiniciar();
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "No se pudo reiniciar la demostración; se intentará en el próximo turno");
                }
            }
        }

        public async Task Reiniciar()
        {
            using var scope = servicios.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var utilidades = scope.ServiceProvider.GetRequiredService<Utilidades>();

            // En una transacción: los visitantes ven los datos de antes o los nuevos, nunca a medias
            await Reintentos.Ejecutar(db, logger, async () =>
            {
                db.RemoveRange(await db.Concept.ToListAsync());
                db.RemoveRange(await db.Bill.ToListAsync());
                db.RemoveRange(await db.CierresCaja.ToListAsync());
                db.RemoveRange(await db.Product.ToListAsync());
                db.RemoveRange(await db.Category.ToListAsync());
                db.RemoveRange(await db.Client.ToListAsync());
                db.RemoveRange(await db.User.ToListAsync());
                db.RemoveRange(await db.Negocio.ToListAsync());
                await db.SaveChangesAsync();
                db.ChangeTracker.Clear();

                await Sembrar(db, utilidades, DateTimeOffset.UtcNow);
                return true;
            });
            logger.LogInformation("Datos de la demostración reiniciados");
        }

        private static async Task Sembrar(ApplicationDbContext db, Utilidades utilidades, DateTimeOffset ahora)
        {
            User Usuario(string id, string usuario, string nombre, string rol, string clave)
            {
                var u = new User { Id = id, UserName = usuario, Name = nombre, Role = rol, Status = 1, Password = "" };
                u.Password = utilidades.HashPassword(u, clave);
                return u;
            }
            var admin = Usuario("1", Demo.Admin, "Carlos Vega", Roles.Admin, Demo.Clave);
            var cajero = Usuario("2", Demo.Cajero, "Ana Mora", Roles.User, Demo.Clave);
            // Solo aparece en el historial: nadie conoce su clave
            var otro = Usuario("3", "luis", "Luis Solano", Roles.User, Guid.NewGuid().ToString());
            db.User.AddRange(admin, cajero, otro);

            db.Negocio.Add(new Negocio
            {
                Nombre = "Heladería de ejemplo",
                Propietario = "Datos ficticios",
                Cedula = "3-000-000000",
                Direccion = "San José, Costa Rica",
                Telefono = "0000-0000",
                Email = "demo@ejemplo.test"
            });

            db.Category.AddRange(
                new Category { Id = 1, Name = "Helados" },
                new Category { Id = 2, Name = "Bebidas" },
                new Category { Id = 3, Name = "Postres" },
                new Category { Id = 4, Name = "Comidas rápidas" });

            var idProducto = 0;
            Product Producto(int categoria, string nombre, string descripcion, decimal precio, decimal costo, int existencias) => new()
            {
                Id = ++idProducto, IdCategory = categoria, Name = nombre, Description = descripcion,
                Price = precio, Cost = costo, Stock = existencias
            };
            Product[] productos =
            [
                Producto(1, "Cono sencillo", "Una bola", 1000, 400, 60),
                Producto(1, "Cono doble", "Dos bolas", 1700, 700, 45),
                Producto(1, "Copa de frutas", "Tres bolas con fruta fresca", 2800, 1200, 24),
                Producto(1, "Banana split", "Con sirope y maní", 3200, 1400, 18),
                Producto(1, "Paleta de mora", "En agua", 700, 250, 4),
                Producto(2, "Batido de fresa", "En leche, 500 ml", 1900, 800, 30),
                Producto(2, "Café negro", "250 ml", 900, 250, 80),
                Producto(2, "Té frío", "500 ml", 1100, 400, 35),
                Producto(2, "Agua embotellada", "600 ml", 800, 350, 48),
                Producto(3, "Queque de chocolate", "Porción", 1600, 650, 12),
                Producto(3, "Tres leches", "Porción", 1800, 700, 3),
                Producto(3, "Flan de coco", "Porción", 1400, 500, 0),
                Producto(4, "Hamburguesa", "Con queso y papas", 3500, 1700, 20),
                Producto(4, "Perro caliente", "Con papas", 2200, 950, 25),
                Producto(4, "Papas fritas", "Porción grande", 1500, 500, 40),
            ];
            db.Product.AddRange(productos);

            Client Cliente(int id, string nombre, string cedula, string telefono, string tipo, string correo, string direccion) => new()
            {
                Id = id, Name = nombre, Cedula = cedula, PhoneNumber = telefono, Type = tipo, Email = correo, Address = direccion
            };
            db.Client.AddRange(
                Cliente(1, "Sin Cliente", "0", "0", "Fisico", "n/a", "n/a"),
                Cliente(2, "María Rojas", "100000001", "80000001", "Fisico", "maria@ejemplo.test", "Heredia"),
                Cliente(3, "José Campos", "100000002", "80000002", "Fisico", "jose@ejemplo.test", "Cartago"),
                Cliente(4, "Eventos El Roble", "3000000001", "20000001", "Juridico", "eventos@ejemplo.test", "Alajuela"));

            var azar = new Random(20); // Siempre el mismo historial, con fechas al día
            var local = ahora.ToOffset(CostaRica);
            var hoy = new DateTimeOffset(local.Date, CostaRica);

            // Una caja cerrada por día y, hoy, una abierta que el administrador puede cerrar
            for (var dia = DiasHistorial; dia >= 0; dia--)
            {
                var fecha = hoy.AddDays(-dia);
                var apertura = fecha.AddHours(10);
                var cierre = fecha.AddHours(19);
                var abierta = dia == 0;
                if (abierta && ahora < apertura.AddMinutes(30)) break;

                var vendedor = abierta || dia % 2 == 0 ? otro : cajero;
                var caja = new CierresCaja
                {
                    IdUser = vendedor.Id,
                    HoraApertura = apertura.ToUniversalTime(),
                    MontoApertura = 20000,
                    AbiertaPor = abierta ? vendedor.Id : null
                };
                db.CierresCaja.Add(caja);
                await db.SaveChangesAsync(); // asigna caja.Id

                var ventas = new List<Bill>();
                var finDeSemana = fecha.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday;
                var limite = abierta && ahora < cierre ? ahora : cierre;
                for (var hora = apertura.AddMinutes(azar.Next(5, 25)); hora < limite;
                     hora = hora.AddMinutes(azar.Next(15, finDeSemana ? 50 : 90)))
                {
                    ventas.Add(Venta(azar, productos, hora.ToUniversalTime(), vendedor.Id, caja.Id));
                }
                if (dia % 9 == 4)
                {
                    var anulada = ventas[^1];
                    anulada.Status = 0;
                    anulada.MotivoAnulacion = "El cliente cambió el pedido";
                    anulada.IdUserAnulacion = admin.Id;
                    anulada.FechaAnulacion = anulada.Date.AddMinutes(3);
                }
                db.Bill.AddRange(ventas);
                caja.Version = ventas.Count;

                if (!abierta)
                {
                    var activas = ventas.Where(v => v.Status == 1).ToList();
                    caja.Total = activas.Sum(v => v.Total);
                    caja.MontoEfectivo = activas.Sum(v => v.MontoEfectivo);
                    caja.MontoTarjeta = activas.Sum(v => v.MontoTarjeta);
                    caja.MontoSinpe = activas.Sum(v => v.MontoSinpe);
                    caja.TotalTiquetes = activas.Count;
                    caja.HoraCierre = cierre.ToUniversalTime();
                    caja.IdUserCierre = vendedor.Id;
                    var diferencia = (dia % 7) switch { 2 => -500, 5 => 200, _ => 0 };
                    caja.EfectivoContado = caja.MontoApertura + caja.MontoEfectivo + diferencia;
                }
                await db.SaveChangesAsync(); // por día, para que los números sigan el orden de las ventas
            }
            await db.SaveChangesAsync();
        }

        private static Bill Venta(Random azar, Product[] productos, DateTimeOffset fecha, string idUser, int idCaja)
        {
            var lineas = azar.GetItems(productos, azar.Next(1, 4)).Distinct().Select(p =>
            {
                var cantidad = azar.Next(1, 4);
                return new Concept { IdProduct = p.Id, Quantity = cantidad, Price = p.Price, SubTotal = p.Price * cantidad };
            }).ToList();
            var venta = new Bill
            {
                IdClient = azar.Next(4) == 0 ? azar.Next(2, 5) : 1,
                Date = fecha,
                Total = lineas.Sum(l => l.SubTotal),
                IdUser = idUser,
                IdCaja = idCaja,
                ClaveVenta = Guid.NewGuid(),
                Concepts = lineas
            };
            switch (azar.Next(10))
            {
                case < 5:
                    venta.MontoEfectivo = venta.Total;
                    break;
                case < 8:
                    venta.MontoSinpe = venta.Total;
                    venta.NoReferenciaSinpe = fecha.ToString("yyyyMMddHHmmss") + azar.Next(100000, 999999) + "00000";
                    break;
                default:
                    venta.MontoTarjeta = venta.Total;
                    venta.NoReferenciaTarjeta = azar.Next(100000, 999999).ToString();
                    break;
            }
            return venta;
        }
    }
}
