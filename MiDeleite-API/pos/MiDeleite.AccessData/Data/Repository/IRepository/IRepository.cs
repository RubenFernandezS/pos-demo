using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Text;
using System.Threading.Tasks;

namespace MiDeleite.AccessData.Data.Repository.IRepository
{
    public interface IRepository<T> where T : class
    {
        T? GetById(int id);

        IEnumerable<T> GetAll(
            Expression<Func<T, bool>>? filter = null,
            Func<IQueryable<T>, IOrderedQueryable<T>>? orderBy = null,
            string? includeProperties = null
        );
        T GetFirstOrDefaul(
            Expression<Func<T, bool>>? filter = null,
            string? includeProperties = null
        );

        void Add ( T entity );
        /// <summary>Marca para borrar; false si no existe.</summary>
        bool Remove ( int id );
        void Remove (T entity );
    }
}
