
using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository.IRepository
{
    public interface IClientRepository: IRepository<Client>
    {
        void Update(Client client);
        void ChangeStatus(Client client);
    }
}
