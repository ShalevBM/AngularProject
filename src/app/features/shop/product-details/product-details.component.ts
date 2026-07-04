import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of, switchMap } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { CartService } from '../../../core/services/cart.service';
import { Product } from '../../../core/models/product.interface';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { isLowStock } from '../../../core/utils/product-display.util';

@Component({
  selector: 'app-product-details',
  standalone: true,
  imports: [CommonModule, RouterLink, LoadingSpinnerComponent, NgOptimizedImage],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductDetailsComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  product = signal<Product | null>(null);
  isLoading = signal(true);
  notFound = signal(false);
  selectedSize = signal<string | null>(null);
  selectedColor = signal<string | null>(null);
  quantity = signal(1);
  cartMessage = signal('');
  cartError = signal(false);

  readonly isLowStock = isLowStock;

  isOutOfStock = computed(() => (this.product()?.stock ?? 0) <= 0);

  canAddToCart = computed(
    () =>
      !this.isOutOfStock() &&
      !!this.selectedSize() &&
      !!this.selectedColor() &&
      this.quantity() <= (this.product()?.stock ?? 0)
  );

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap(params => {
          const id = params.get('id');
          this.isLoading.set(true);
          this.notFound.set(false);
          this.selectedSize.set(null);
          this.selectedColor.set(null);
          this.quantity.set(1);
          this.cartMessage.set('');
          return id ? this.productService.getById(id) : of(null);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: product => {
          this.product.set(product ?? null);
          this.notFound.set(!product);
          this.isLoading.set(false);
        },
        error: () => {
          this.notFound.set(true);
          this.isLoading.set(false);
        }
      });
  }

  selectSize(size: string): void {
    this.selectedSize.set(size);
  }

  selectColor(color: string): void {
    this.selectedColor.set(color);
  }

  increaseQuantity(): void {
    const stock = this.product()?.stock ?? 0;
    if (this.quantity() < stock) {
      this.quantity.set(this.quantity() + 1);
    }
  }

  decreaseQuantity(): void {
    if (this.quantity() > 1) {
      this.quantity.set(this.quantity() - 1);
    }
  }

  addToCart(): void {
    const currentProduct = this.product();
    if (!currentProduct || !this.selectedSize() || !this.selectedColor()) {
      return;
    }

    if (currentProduct.stock <= 0) {
      this.cartError.set(true);
      this.cartMessage.set('המוצר אזל מהמלאי');
      return;
    }

    const result = this.cartService.addItem(
      {
        productId: currentProduct.id,
        size: this.selectedSize()!,
        color: this.selectedColor()!,
        quantity: this.quantity()
      },
      currentProduct.stock
    );

    if (result.ok) {
      this.cartError.set(false);
      this.cartMessage.set('נוסף לעגלה בהצלחה');
    } else {
      this.cartError.set(true);
      this.cartMessage.set(result.error);
    }
  }
}
