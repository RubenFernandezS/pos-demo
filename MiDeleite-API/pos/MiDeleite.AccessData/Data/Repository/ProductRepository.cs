using MiDeleite.Models;
using MiDeleite.AccessData.Data.Repository.IRepository;


namespace MiDeleite.AccessData.Data.Repository
{
    
    public class ProductRepository : Repository<Product>, IProductRepository
    {
        private readonly ApplicationDbContext _context;
        public ProductRepository(ApplicationDbContext context) : base(context) 
        {
            _context = context;
        }
    }
}
