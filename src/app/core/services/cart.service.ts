import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { StoredCartItem } from '../models/cart-item.interface';

const CART_STORAGE_KEY = 'menwear_cart';

export interface AddItemResult {
  ok: boolean;
  error?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  private itemsSignal = signal<StoredCartItem[]>(this.loadFromStorage());

  readonly items = this.itemsSignal.asReadonly();

  readonly totalItems = computed(() =>
    this.itemsSignal().reduce((sum, item) => sum + item.quantity, 0)
  );

  addItem(newItem: StoredCartItem, maxStock: number): AddItemResult {
    if (maxStock <= 0) {
      return { ok: false, error: 'המוצר אזל מהמלאי' };
    }

    const items = [...this.itemsSignal()];
    const existingIndex = items.findIndex(
      item =>
        item.productId === newItem.productId &&
        item.size === newItem.size &&
        item.color === newItem.color
    );

    const currentQty = existingIndex > -1 ? items[existingIndex].quantity : 0;
    const newQty = currentQty + newItem.quantity;

    if (newQty > maxStock) {
      return { ok: false, error: `ניתן להזמין עד ${maxStock} יחידות בלבד` };
    }

    if (existingIndex > -1) {
      items[existingIndex] = { ...items[existingIndex], quantity: newQty };
    } else {
      items.push({ ...newItem, quantity: newItem.quantity });
    }

    this.updateState(items);
    return { ok: true };
  }

  updateQuantity(
    productId: string,
    size: string,
    color: string,
    quantity: number,
    maxStock: number
  ): AddItemResult {
    if (quantity <= 0) {
      return { ok: false, error: 'כמות לא תקינה' };
    }
    if (quantity > maxStock) {
      return { ok: false, error: `ניתן להזמין עד ${maxStock} יחידות בלבד` };
    }

    const items = this.itemsSignal().map(item =>
      item.productId === productId && item.size === size && item.color === color
        ? { ...item, quantity }
        : item
    );
    this.updateState(items);
    return { ok: true };
  }

  removeItem(productId: string, size: string, color: string): void {
    const items = this.itemsSignal().filter(
      item => !(item.productId === productId && item.size === size && item.color === color)
    );
    this.updateState(items);
  }

  clear(): void {
    this.updateState([]);
  }

  private updateState(items: StoredCartItem[]): void {
    this.itemsSignal.set(items);
    this.saveToStorage(items);
  }

  private loadFromStorage(): StoredCartItem[] {
    if (!this.isBrowser) {
      return [];
    }
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw) as Array<Partial<StoredCartItem>>;
      return parsed
        .filter(item => item.productId && item.size && item.color && item.quantity)
        .map(item => ({
          productId: item.productId!,
          size: item.size!,
          color: item.color!,
          quantity: item.quantity!
        }));
    } catch {
      return [];
    }
  }

  private saveToStorage(items: StoredCartItem[]): void {
    if (!this.isBrowser) {
      return;
    }
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }
}
