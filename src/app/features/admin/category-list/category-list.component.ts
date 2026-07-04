import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { CategoryService } from '../../../core/services/category.service';
import { ProductService } from '../../../core/services/product.service';
import { StorageService } from '../../../core/services/storage.service';
import { Category } from '../../../core/models/category.interface';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [CommonModule, RouterLink, ConfirmDialogComponent, LoadingSpinnerComponent],
  templateUrl: './category-list.component.html',
  styleUrl: './category-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CategoryListComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  categories = signal<Category[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
  categoryPendingDelete = signal<Category | null>(null);
  deleteWarningMessage = signal('');

  constructor(
    private categoryService: CategoryService,
    private productService: ProductService,
    private storageService: StorageService
  ) {}

  ngOnInit(): void {
    this.categoryService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: categories => {
          this.categories.set(categories);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('שגיאה בטעינת הקטגוריות');
        }
      });
  }

  async requestDelete(category: Category): Promise<void> {
    try {
      const count = await firstValueFrom(this.productService.countByCategory(category.id));
      this.deleteWarningMessage.set(
        count > 0
          ? `לקטגוריה "${category.name}" משויכים ${count} מוצרים. מחיקה עלולה להשאיר מוצרים ללא קטגוריה.`
          : `למחוק את הקטגוריה ${category.name}?`
      );
      this.categoryPendingDelete.set(category);
    } catch {
      this.errorMessage.set('שגיאה בבדיקת מוצרים בקטגוריה');
    }
  }

  cancelDelete(): void {
    this.categoryPendingDelete.set(null);
    this.deleteWarningMessage.set('');
  }

  async confirmDelete(): Promise<void> {
    const category = this.categoryPendingDelete();
    if (!category) {
      return;
    }

    try {
      if (category.imagePath) {
        await this.storageService.deleteImage(category.imagePath);
      }
      await this.categoryService.delete(category.id);
      this.categoryPendingDelete.set(null);
      this.deleteWarningMessage.set('');
    } catch {
      this.errorMessage.set('שגיאה במחיקת הקטגוריה');
      this.categoryPendingDelete.set(null);
    }
  }
}
