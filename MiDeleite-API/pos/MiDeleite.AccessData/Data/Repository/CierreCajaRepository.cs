using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository
{
    public class CierreCajaRepository : Repository<CierresCaja>, ICierreCajaRepository
    {
        private readonly ApplicationDbContext _context;

        public CierreCajaRepository(ApplicationDbContext context) : base(context)
        {
            _context = context;
        }

        public void Update(CierresCaja caja)
        {
            throw new NotImplementedException();
        }
    }
}


 