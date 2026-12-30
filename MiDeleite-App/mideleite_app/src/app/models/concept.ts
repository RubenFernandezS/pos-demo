export interface Concept {
    id: number;
    idBill: number;
    quantity: number;
    price: number;
    subTotal: number;
    idProduct: number;
    status: number;
    producto?: string | null;
}