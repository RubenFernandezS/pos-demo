
using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository.IRepository
{
    public interface ICategoryRepository: IRepository<Category>
    {
        void Update(Category category);
    }
}
