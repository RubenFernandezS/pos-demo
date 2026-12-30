using Microsoft.EntityFrameworkCore;
using MiDeleite.AccessData.Data.Repository.IRepository;

namespace mideleite_api.Servicios
{
    public static class Eliminacion
    {
        /// <summary>Borra el registro. Las claves foráneas impiden borrar lo que ya está en uso.</summary>
        public static void Eliminar<T>(this IRepository<T> repositorio, int id, IContenedorTrabajo contenedor, string nombre)
            where T : class
        {
            if (!repositorio.Remove(id))
                throw ReglaNegocioException.NoExiste($"{nombre} no existe.");
            try
            {
                contenedor.Save();
            }
            catch (DbUpdateException)
            {
                throw ReglaNegocioException.Conflicto($"{nombre} está en uso y no se puede eliminar.");
            }
        }
    }
}
