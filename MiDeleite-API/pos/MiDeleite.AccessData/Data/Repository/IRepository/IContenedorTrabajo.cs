

namespace MiDeleite.AccessData.Data.Repository.IRepository
{
    public interface IContenedorTrabajo : IDisposable
    {
        //Aquí van todas las Interfaces Repository
        ICategoryRepository Category {  get; }
        IClientRepository Client { get; }
        IProductRepository Product {  get; }
        IBillRepository Bill { get; }
        IConceptRepository Concept { get; }
        ICierreCajaRepository CierreCaja { get; }
        IUserRepository User { get; }
        INegocioRepository Negocio { get; }

        void Save();
    }
}
