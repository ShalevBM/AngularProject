import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CartService } from '../../../core/services/cart.service';
import { ProductService } from '../../../core/services/product.service';
import { CartDisplayItem } from '../../../core/models/cart-item.interface';
import { Product } from '../../../core/models/product.interface';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterLink, NgOptimizedImage],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CartComponent implements OnInit {
  private destroyRef = inject(DestroyRef);
  private cartService = inject(CartService);
  private productService = inject(ProductService);

  products = signal<Product[]>([]);
  stockMessage = signal('');

  displayItems = computed<CartDisplayItem[]>(() => {
    const productMap = new Map(this.products().map(product => [product.id, product]));
    return this.cartService.items().flatMap(item => {
      const product = productMap.get(item.productId);
      if (!product) {
        return [];
      }
      return [{
        ...item,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
        stock: product.stock
      }];
    });
  });

  totalPrice = computed(() =>
    this.displayItems().reduce((sum, item) => sum + item.price * item.quantity, 0)
  );

  constructor() {}

  ngOnInit(): void {
    this.cartService.items();
    this.productService
      .getAllOnce()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(products => this.products.set(products));
  }

  increaseQuantity(item: CartDisplayItem): void {
    const result = this.cartService.updateQuantity(
      item.productId,
      item.size,
      item.color,
      item.quantity + 1,
      item.stock
    );
    if (!result.ok) {
      this.stockMessage.set(result.error);
    } else {
      this.stockMessage.set('');
    }
  }

  decreaseQuantity(item: CartDisplayItem): void {
    if (item.quantity > 1) {
      const result = this.cartService.updateQuantity(
        item.productId,
        item.size,
        item.color,
        item.quantity - 1,
        item.stock
      );
      if (!result.ok) {
        this.stockMessage.set(result.error);
      } else {
        this.stockMessage.set('');
      }
    }
  }

  removeItem(item: CartDisplayItem): void {
    this.cartService.removeItem(item.productId, item.size, item.color);
    this.stockMessage.set('');
  }
}
