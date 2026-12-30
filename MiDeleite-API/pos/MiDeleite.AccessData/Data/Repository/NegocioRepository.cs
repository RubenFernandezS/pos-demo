using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository
{
    public class NegocioRepository(ApplicationDbContext context) : Repository<Negocio>(context), INegocioRepository
    {
    }
}
