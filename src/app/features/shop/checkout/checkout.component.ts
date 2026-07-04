import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { take } from 'rxjs';
import { CartService } from '../../../core/services/cart.service';
import { OrderService } from '../../../core/services/order.service';
import { AuthService } from '../../../core/services/auth.service';
import { ProductService } from '../../../core/services/product.service';
import { OrderItem } from '../../../core/models/order-item.interface';
import { CartDisplayItem } from '../../../core/models/cart-item.interface';
import { Product } from '../../../core/models/product.interface';

const ISRAELI_PHONE_PATTERN = /^0(5[0-9]|[23489])[0-9]{7}$/;

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CheckoutComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  checkoutForm: FormGroup;
  isSubmitting = signal(false);
  errorMessage = signal('');
  products = signal<Product[]>([]);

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

  constructor(
    private fb: FormBuilder,
    private cartService: CartService,
    private orderService: OrderService,
    private authService: AuthService,
    private productService: ProductService,
    private router: Router
  ) {
    this.checkoutForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      city: ['', [Validators.required]],
      street: ['', [Validators.required]],
      phone: ['', [Validators.required, Validators.pattern(ISRAELI_PHONE_PATTERN)]]
    });
  }

  ngOnInit(): void {
    this.productService
      .getAllOnce()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(products => this.products.set(products));
  }

  get fullName() {
    return this.checkoutForm.get('fullName');
  }

  get city() {
    return this.checkoutForm.get('city');
  }

  get street() {
    return this.checkoutForm.get('street');
  }

  get phone() {
    return this.checkoutForm.get('phone');
  }

  onSubmit(): void {
    if (this.checkoutForm.invalid) {
      this.checkoutForm.markAllAsTouched();
      return;
    }

    const items = this.displayItems();
    if (items.length === 0) {
      this.errorMessage.set('אין פריטים תקינים בעגלה');
      return;
    }

    const stockError = this.validateStock(items);
    if (stockError) {
      this.errorMessage.set(stockError);
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    this.authService.currentUser$.pipe(take(1)).subscribe(user => {
      if (!user) {
        this.isSubmitting.set(false);
        this.errorMessage.set('יש להתחבר כדי לבצע הזמנה');
        return;
      }

      const orderItems: OrderItem[] = items.map(item => ({
        productId: item.productId,
        name: item.name,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        price: item.price
      }));

      this.orderService
        .create({
          userId: user.uid,
          items: orderItems,
          totalPrice: this.totalPrice(),
          shippingAddress: this.checkoutForm.value
        })
        .then(() => {
          this.cartService.clear();
          this.isSubmitting.set(false);
          this.router.navigate(['/shop/orders']);
        })
        .catch(() => {
          this.isSubmitting.set(false);
          this.errorMessage.set('שגיאה בביצוע ההזמנה');
        });
    });
  }

  private validateStock(items: CartDisplayItem[]): string | null {
    for (const item of items) {
      if (item.stock <= 0) {
        return `${item.name} אזל מהמלאי`;
      }
      if (item.quantity > item.stock) {
        return `כמות ${item.name} חורגת מהמלאי (${item.stock} יחידות)`;
      }
    }
    return null;
  }
}
