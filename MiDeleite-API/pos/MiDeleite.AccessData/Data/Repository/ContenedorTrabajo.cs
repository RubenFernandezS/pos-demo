using MiDeleite.AccessData.Data.Repository.IRepository;
using MiDeleite.Models;

namespace MiDeleite.AccessData.Data.Repository
{
    //Unidad de trabajo

    public class ContenedorTrabajo : IContenedorTrabajo
    {
        private readonly ApplicationDbContext _context;

        public ContenedorTrabajo(ApplicationDbContext context)
        {
            _context = context;

            //Agregar los demás Repositorys
            Category = new CategoryRepository(_context);
            Client = new ClientRepository(_context);
            Product = new ProductRepository(_context);
            Bill = new BillRepository(_context);
            Concept = new ConceptRepository(_context);
            CierreCaja = new CierreCajaRepository(_context);
            User = new UserRepository(_context);
            Negocio = new NegocioRepository(_context);
        }

        //Agregar los demás 
        public ICategoryRepository Category { get; private set; }

        public IProductRepository Product { get; private set; }

        public IClientRepository Client { get; private set; }

        public IBillRepository Bill { get; private set; }

        public IConceptRepository Concept { get; private set; }

        public ICierreCajaRepository CierreCaja { get; private set; }

        public IUserRepository User { get; private set; }

        public INegocioRepository Negocio { get; private set; }

        public void Dispose()
        {
            _context.Dispose();
        }

        public void Save()
        {
            _context.SaveChanges();
        }
    }
}
