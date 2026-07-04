import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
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

interface CategorySection {
  category: Category;
  products: Product[];
}

@Component({
  selector: 'app-product-catalog',
  standalone: true,
  imports: [CommonModule, RouterLink, LoadingSpinnerComponent, NgOptimizedImage],
  templateUrl: './product-catalog.component.html',
  styleUrl: './product-catalog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductCatalogComponent implements OnInit {
  private destroyRef = inject(DestroyRef);
  readonly rowPreviewLimit = 5;

  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');

  searchQuery = signal('');
  sortBy = signal<SortOption>('name');

  readonly isNewProduct = isNewProduct;
  readonly isLowStock = isLowStock;
  readonly colorDotStyle = colorDotStyle;

  private productsByCategory = computed(() => {
    const map = new Map<string, Product[]>();
    for (const product of this.products()) {
      const list = map.get(product.categoryId) ?? [];
      list.push(product);
      map.set(product.categoryId, list);
    }
    return map;
  });

  hasActiveFilters = computed(() => !!this.searchQuery().trim() || this.sortBy() !== 'name');

  categorySections = computed<CategorySection[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const sort = this.sortBy();
    const byCategory = this.productsByCategory();

    return this.categories()
      .map(category => {
        let categoryProducts = [...(byCategory.get(category.id) ?? [])];

        if (query) {
          categoryProducts = categoryProducts.filter(
            product =>
              product.name.toLowerCase().includes(query) ||
              product.description?.toLowerCase().includes(query) ||
              category.name.toLowerCase().includes(query)
          );
        }

        categoryProducts.sort((a, b) => compareProducts(a, b, sort));

        return { category, products: categoryProducts };
      })
      .filter(section => section.products.length > 0);
  });

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService
  ) {}

  ngOnInit(): void {
    forkJoin({
      categories: this.categoryService.getAllOnce(),
      products: this.productService.getAllOnce()
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categories, products }) => {
          this.categories.set(categories);
          this.products.set(products);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('שגיאה בטעינת החנות. בדוק את חיבור ה-Firebase');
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

  previewProducts(products: Product[]): Product[] {
    return products.slice(0, this.rowPreviewLimit);
  }
}
