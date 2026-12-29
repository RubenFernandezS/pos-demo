using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository.IRepository
{
    public interface IConceptRepository: IRepository<Concept>
    {
        void Update(Concept concept);
    }
}
