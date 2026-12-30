using System.Data;
using Microsoft.EntityFrameworkCore;
using MiDeleite.AccessData.Data;

namespace mideleite_api.Servicios
{
    public static class Reintentos
    {
        private const int Maximo = 5;

        /// <summary>
        /// Ejecuta la operación en una transacción y la repite desde cero si otra
        /// petición cambió los mismos datos o MySQL la canceló por un bloqueo mutuo.
        /// Para evitar esos bloqueos, guardar siempre en el orden caja, productos, factura.
        /// </summary>
        public static async Task<T> Ejecutar<T>(ApplicationDbContext db, ILogger logger, Func<Task<T>> operacion)
        {
            for (var intento = 1; ; intento++)
            {
                try
                {
                    await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
                    var resultado = await operacion();
                    await tx.CommitAsync();
                    return resultado;
                }
                catch (Exception ex) when (intento < Maximo && EsConflicto(ex))
                {
                    db.ChangeTracker.Clear();
                    await Task.Delay(Random.Shared.Next(10, 40) * intento);
                }
                catch (Exception ex) when (EsConflicto(ex))
                {
                    logger.LogError(ex, "Conflicto tras {Intentos} intentos", intento);
                    throw ReglaNegocioException.Conflicto("No se pudo guardar por otra operación simultánea. Intente de nuevo.");
                }
            }
        }

        // EF envuelve los errores transitorios de MySQL en InvalidOperationException
        private static bool EsConflicto(Exception ex) =>
            ex is DbUpdateException or InvalidOperationException { InnerException: DbUpdateException };
    }
}
