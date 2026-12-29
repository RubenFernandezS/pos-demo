using MiDeleite.Models;
using MiDeleite.AccessData.Data.Repository.IRepository;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace MiDeleite.AccessData.Data.Repository
{
    public class ConceptRepository : Repository<Concept>, IConceptRepository
    {
        private readonly ApplicationDbContext _context;
        public ConceptRepository(ApplicationDbContext context) : base(context) 
        {
            _context = context;
        }

        public void Update(Concept concept)
        {
            var obj = _context.Concept.FirstOrDefault(p =>  p.Id == concept.Id);
            obj.Quantity = concept.Quantity;
            obj.Price = concept.Price;
            obj.Status = concept.Status;
            obj.SubTotal = concept.SubTotal;

            _context.SaveChanges(); 
    }
    }
}
