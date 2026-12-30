export interface Product {
    id: number,
    name: string,
    description: string,
    price: number,
    cost: number,
    stock: number,
    stockMinimo: number, // Con estas existencias o menos, avisa
    idCategory: number,
    status: number
}