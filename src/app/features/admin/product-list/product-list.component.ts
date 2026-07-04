import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProductService } from '../../../core/services/product.service';
import { StorageService } from '../../../core/services/storage.service';
import { Product } from '../../../core/models/product.interface';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterLink, ConfirmDialogComponent, LoadingSpinnerComponent],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductListComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  products = signal<Product[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
  productPendingDelete = signal<Product | null>(null);

  constructor(
    private productService: ProductService,
    private storageService: StorageService
  ) {}

  ngOnInit(): void {
    this.productService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: products => {
          this.products.set(products);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('שגיאה בטעינת המוצרים');
        }
      });
  }

  requestDelete(product: Product): void {
    this.productPendingDelete.set(product);
  }

  cancelDelete(): void {
    this.productPendingDelete.set(null);
  }

  async confirmDelete(): Promise<void> {
    const product = this.productPendingDelete();
    if (!product) {
      return;
    }

    try {
      if (product.imagePath) {
        await this.storageService.deleteImage(product.imagePath);
      }
      await this.productService.delete(product.id);
      this.productPendingDelete.set(null);
    } catch {
      this.errorMessage.set('שגיאה במחיקת המוצר');
      this.productPendingDelete.set(null);
    }
  }
}
