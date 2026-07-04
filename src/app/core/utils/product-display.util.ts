import { Product } from '../models/product.interface';
import { COLOR_HEX_MAP } from '../constants/colors';

export type SortOption = 'name' | 'price-asc' | 'price-desc';

export function isNewProduct(product: Product): boolean {
  if (!product.createdAt) {
    return false;
  }
  const raw = product.createdAt as Date | { seconds?: number; toDate?: () => Date };
  const created =
    raw instanceof Date
      ? raw
      : typeof raw.toDate === 'function'
        ? raw.toDate()
        : raw.seconds
          ? new Date(raw.seconds * 1000)
          : null;
  if (!created) {
    return false;
  }
  const daysSince = (Date.now() - created.getTime()) / (1000 * 60 * 60 * 24);
  return daysSince <= 30;
}

export function isLowStock(product: Product): boolean {
  return product.stock > 0 && product.stock <= 5;
}

export function colorDotStyle(color: string): Record<string, string> {
  const background = COLOR_HEX_MAP[color] ?? '#cccccc';
  return {
    background,
    border: background === '#ffffff' ? '1px solid #cccccc' : 'none'
  };
}

export function compareProducts(a: Product, b: Product, sort: SortOption): number {
  if (sort === 'price-asc') {
    return a.price - b.price;
  }
  if (sort === 'price-desc') {
    return b.price - a.price;
  }
  return a.name.localeCompare(b.name, 'he');
}

export function parseCommaList(value: string): string[] {
  return value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}
