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

        public void Update(Product product)
        {
            var obj = _context.Product.FirstOrDefault(p =>  p.Id == product.Id);
            obj.Name = product.Name;
            obj.Description = product.Description;
            obj.Price = product.Price;
            obj.Cost = product.Cost;
            obj.Stock = product.Stock;
            obj.IdCategory = product.IdCategory;
            obj.Status = product.Status;

            _context.SaveChanges(); 
        }

        public void ChangeStatus(Product product)
        {
            var obj = _context.Product.FirstOrDefault(c => c.Id == product.Id);
            obj.Status = product.Status;

            _context.SaveChanges();
        }
    }
}
