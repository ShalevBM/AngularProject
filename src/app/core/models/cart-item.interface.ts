export interface StoredCartItem {
  productId: string;
  size: string;
  color: string;
  quantity: number;
}

export interface CartDisplayItem extends StoredCartItem {
  name: string;
  price: number;
  imageUrl: string;
  stock: number;
}

/** @deprecated Use StoredCartItem for persistence and CartDisplayItem for display */
export type CartItem = CartDisplayItem;
