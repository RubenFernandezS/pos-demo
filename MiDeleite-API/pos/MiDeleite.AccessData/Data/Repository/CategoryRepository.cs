using MiDeleite.AccessData.Data.Repository.IRepository;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository
{
    public class CategoryRepository : Repository<Category>, ICategoryRepository
    {
        private readonly ApplicationDbContext _context;

        public CategoryRepository (ApplicationDbContext context) : base (context)
        {
            _context = context;
        }

        public void Update(Category category)
        {
            var obj = _context.Category.FirstOrDefault(c => c.Id == category.Id);
            obj.Name = category.Name;
            
            _context.SaveChanges();
        }
    }
}
