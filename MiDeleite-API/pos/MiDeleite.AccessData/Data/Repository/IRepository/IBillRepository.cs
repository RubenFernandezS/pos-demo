using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository.IRepository
{
    public interface IBillRepository: IRepository<Bill>
    {
        void Update(Bill bill);
        void ChangeStatus(Bill bill);
    }
}
