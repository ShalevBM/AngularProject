export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  sizes: string[];
  colors: string[];
  stock: number;
  imageUrl: string;
  imagePath: string;
  brand?: string;
  createdAt: Date;
  updatedAt: Date;
}
