import { ChangeDetectionStrategy, Component, DestroyRef, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of, switchMap } from 'rxjs';
import { ProductService } from '../../../core/services/product.service';
import { StorageService } from '../../../core/services/storage.service';
import { CategoryService } from '../../../core/services/category.service';
import { Product } from '../../../core/models/product.interface';
import { Category } from '../../../core/models/category.interface';
import { parseCommaList } from '../../../core/utils/product-display.util';

interface ProductFormValue {
  name: string;
  description: string;
  price: number;
  categoryId: string;
  sizes: string;
  colors: string;
  stock: number;
  imageUrl: string;
}

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './product-form.component.html',
  styleUrl: './product-form.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductFormComponent implements OnInit, OnDestroy {
  private destroyRef = inject(DestroyRef);
  private objectUrl: string | null = null;

  productForm: FormGroup;
  categories = signal<Category[]>([]);
  categoriesError = signal('');
  isEditMode = signal(false);
  previewUrl = signal<string | null>(null);
  isSubmitting = signal(false);
  errorMessage = signal('');
  productId: string | null = null;
  selectedFile: File | null = null;

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private storageService: StorageService,
    private categoryService: CategoryService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.productForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: ['', [Validators.required]],
      price: [0, [Validators.required, Validators.min(0)]],
      categoryId: ['', [Validators.required]],
      sizes: ['', [Validators.required]],
      colors: ['', [Validators.required]],
      stock: [0, [Validators.required, Validators.min(0)]],
      imageUrl: ['']
    });
  }

  ngOnInit(): void {
    this.categoryService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: categories => {
          this.categories.set(categories);
          this.categoriesError.set('');
        },
        error: () => {
          this.categoriesError.set('שגיאה בטעינת הקטגוריות. בדוק את חיבור ה-Firebase');
        }
      });

    this.route.paramMap
      .pipe(
        switchMap(params => {
          this.resetForEdit(params.get('id'));
          return this.productId ? this.productService.getById(this.productId) : of(null);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(product => {
        if (product) {
          this.productForm.patchValue({
            name: product.name,
            description: product.description,
            price: product.price,
            categoryId: product.categoryId,
            sizes: product.sizes.join(', '),
            colors: product.colors.join(', '),
            stock: product.stock,
            imageUrl: product.imageUrl ?? ''
          });
          this.previewUrl.set(product.imageUrl ?? null);
        }
      });
  }

  ngOnDestroy(): void {
    this.revokePreviewUrl();
  }

  private resetForEdit(id: string | null): void {
    this.productId = id;
    this.isEditMode.set(!!id);
    this.revokePreviewUrl();
    this.selectedFile = null;
    this.previewUrl.set(null);
    this.productForm.reset({
      name: '',
      description: '',
      price: 0,
      categoryId: '',
      sizes: '',
      colors: '',
      stock: 0,
      imageUrl: ''
    });
  }

  onImageUrlChange(): void {
    const url = this.productForm.get('imageUrl')?.value?.trim();
    if (url) {
      this.revokePreviewUrl();
      this.selectedFile = null;
      this.previewUrl.set(url);
    } else if (!this.selectedFile) {
      this.previewUrl.set(null);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.revokePreviewUrl();
      this.selectedFile = input.files[0];
      this.objectUrl = URL.createObjectURL(this.selectedFile);
      this.previewUrl.set(this.objectUrl);
      this.productForm.patchValue({ imageUrl: '' });
    }
  }

  onSubmit(): void {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    const formValue = this.productForm.value as ProductFormValue;
    const imageUrl = formValue.imageUrl?.trim();
    const productData: Partial<Product> = {
      name: formValue.name,
      description: formValue.description,
      price: formValue.price,
      categoryId: formValue.categoryId,
      sizes: parseCommaList(formValue.sizes),
      colors: parseCommaList(formValue.colors),
      stock: formValue.stock
    };

    if (!this.selectedFile && imageUrl) {
      productData.imageUrl = imageUrl;
    }

    if (this.isEditMode() && this.productId) {
      this.updateExistingProduct(this.productId, productData);
    } else {
      this.createNewProduct(productData);
    }
  }

  private createNewProduct(productData: Partial<Product>): void {
    this.productService.create(productData).then(async docRef => {
      if (this.selectedFile) {
        const { url, path } = await this.storageService.uploadImage(
          `products/${docRef.id}`,
          this.selectedFile
        );
        await this.productService.update(docRef.id, { imageUrl: url, imagePath: path });
      }
      this.isSubmitting.set(false);
      this.router.navigate(['/admin/products']);
    }).catch(() => {
      this.isSubmitting.set(false);
      this.errorMessage.set('שגיאה בשמירת המוצר');
    });
  }

  private updateExistingProduct(id: string, productData: Partial<Product>): void {
    const updatePromise = this.selectedFile
      ? this.storageService.uploadImage(`products/${id}`, this.selectedFile).then(({ url, path }) =>
          this.productService.update(id, { ...productData, imageUrl: url, imagePath: path })
        )
      : this.productService.update(id, productData);

    updatePromise.then(() => {
      this.isSubmitting.set(false);
      this.router.navigate(['/admin/products']);
    }).catch(() => {
      this.isSubmitting.set(false);
      this.errorMessage.set('שגיאה בעדכון המוצר');
    });
  }

  private revokePreviewUrl(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }
}
