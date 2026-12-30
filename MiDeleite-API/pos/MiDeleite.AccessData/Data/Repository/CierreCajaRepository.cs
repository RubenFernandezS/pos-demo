using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository
{
    // Las ventas y la caja se modifican solo desde mideleite-api/Servicios
    public class CierreCajaRepository(ApplicationDbContext context) : Repository<CierresCaja>(context), ICierreCajaRepository
    {
    }
}
