using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository.IRepository
{
    public interface ICierreCajaRepository : IRepository<CierresCaja>
    {
        void Update (CierresCaja caja);
    }
}
