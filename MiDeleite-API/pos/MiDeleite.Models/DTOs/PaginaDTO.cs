namespace MiDeleite.Models.DTOs
{
    public class PaginaDTO<T>
    {
        public List<T> Items { get; set; } = [];
        public int Total { get; set; } // registros en todas las páginas
        public int Pagina { get; set; }
        public int Tamano { get; set; }
    }
}
