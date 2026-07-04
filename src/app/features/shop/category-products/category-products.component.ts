import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of, switchMap } from 'rxjs';
import { ProductService } from '../../../core/services/product.service';
import { CategoryService } from '../../../core/services/category.service';
import { Product } from '../../../core/models/product.interface';
import { Category } from '../../../core/models/category.interface';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import {
  SortOption,
  compareProducts,
  colorDotStyle,
  isLowStock,
  isNewProduct
} from '../../../core/utils/product-display.util';

@Component({
  selector: 'app-category-products',
  standalone: true,
  imports: [CommonModule, RouterLink, LoadingSpinnerComponent, NgOptimizedImage],
  templateUrl: './category-products.component.html',
  styleUrl: './category-products.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CategoryProductsComponent implements OnInit {
  private destroyRef = inject(DestroyRef);
  private route = inject(ActivatedRoute);

  category = signal<Category | null>(null);
  products = signal<Product[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');

  searchQuery = signal('');
  sortBy = signal<SortOption>('name');

  readonly isNewProduct = isNewProduct;
  readonly isLowStock = isLowStock;
  readonly colorDotStyle = colorDotStyle;

  hasActiveFilters = computed(() => !!this.searchQuery().trim() || this.sortBy() !== 'name');

  filteredProducts = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    let result = [...this.products()];

    if (query) {
      result = result.filter(
        product =>
          product.name.toLowerCase().includes(query) ||
          product.description?.toLowerCase().includes(query)
      );
    }

    result.sort((a, b) => compareProducts(a, b, this.sortBy()));
    return result;
  });

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap(params => {
          const categoryId = params.get('id') ?? '';
          this.isLoading.set(true);
          this.errorMessage.set('');
          this.category.set(null);
          this.products.set([]);

          if (!categoryId) {
            this.isLoading.set(false);
            return of(null);
          }

          return forkJoin({
            category: this.categoryService.getByIdOnce(categoryId),
            products: this.productService.getByCategoryOnce(categoryId)
          });
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: result => {
          if (!result) {
            return;
          }
          this.category.set(result.category);
          this.products.set(result.products);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('שגיאה בטעינת הקטגוריה או המוצרים');
        }
      });
  }

  onSearchChange(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  onSortChange(event: Event): void {
    this.sortBy.set((event.target as HTMLSelectElement).value as SortOption);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.sortBy.set('name');
  }
}
