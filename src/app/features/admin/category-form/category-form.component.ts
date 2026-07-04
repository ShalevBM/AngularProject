import { ChangeDetectionStrategy, Component, DestroyRef, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of, switchMap } from 'rxjs';
import { CategoryService } from '../../../core/services/category.service';
import { StorageService } from '../../../core/services/storage.service';
import { Category } from '../../../core/models/category.interface';

@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './category-form.component.html',
  styleUrl: './category-form.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CategoryFormComponent implements OnInit, OnDestroy {
  private destroyRef = inject(DestroyRef);
  private objectUrl: string | null = null;

  categoryForm: FormGroup;
  isEditMode = signal(false);
  previewUrl = signal<string | null>(null);
  isSubmitting = signal(false);
  errorMessage = signal('');
  categoryId: string | null = null;
  selectedFile: File | null = null;

  constructor(
    private fb: FormBuilder,
    private categoryService: CategoryService,
    private storageService: StorageService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.categoryForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      imageUrl: ['']
    });
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap(params => {
          const id = params.get('id');
          this.categoryId = id;
          this.isEditMode.set(!!id);
          this.revokePreviewUrl();
          this.selectedFile = null;
          this.previewUrl.set(null);
          this.categoryForm.reset({ name: '', imageUrl: '' });
          return id ? this.categoryService.getById(id) : of(null);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(category => {
        if (category) {
          this.categoryForm.patchValue({
            name: category.name,
            imageUrl: category.imageUrl ?? ''
          });
          this.previewUrl.set(category.imageUrl ?? null);
        }
      });
  }

  ngOnDestroy(): void {
    this.revokePreviewUrl();
  }

  onImageUrlChange(): void {
    const url = this.categoryForm.get('imageUrl')?.value?.trim();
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
      this.categoryForm.patchValue({ imageUrl: '' });
    }
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    const imageUrl = this.categoryForm.value.imageUrl?.trim();
    const categoryData: Partial<Category> = {
      name: this.categoryForm.value.name
    };

    if (!this.selectedFile && imageUrl) {
      categoryData.imageUrl = imageUrl;
    }

    if (this.isEditMode() && this.categoryId) {
      this.updateExistingCategory(this.categoryId, categoryData);
    } else {
      this.createNewCategory(categoryData);
    }
  }

  private createNewCategory(categoryData: Partial<Category>): void {
    this.categoryService
      .create(categoryData)
      .then(async docRef => {
        if (this.selectedFile) {
          const { url, path } = await this.storageService.uploadImage(
            `categories/${docRef.id}`,
            this.selectedFile
          );
          await this.categoryService.update(docRef.id, { imageUrl: url, imagePath: path });
        }
        this.isSubmitting.set(false);
        this.router.navigate(['/admin/categories']);
      })
      .catch(err => {
        this.isSubmitting.set(false);
        this.errorMessage.set(this.resolveSaveError(err));
      });
  }

  private updateExistingCategory(id: string, categoryData: Partial<Category>): void {
    const updatePromise = this.selectedFile
      ? this.storageService.uploadImage(`categories/${id}`, this.selectedFile).then(({ url, path }) =>
          this.categoryService.update(id, { ...categoryData, imageUrl: url, imagePath: path })
        )
      : this.categoryService.update(id, categoryData);

    updatePromise
      .then(() => {
        this.isSubmitting.set(false);
        this.router.navigate(['/admin/categories']);
      })
      .catch(err => {
        this.isSubmitting.set(false);
        this.errorMessage.set(this.resolveSaveError(err));
      });
  }

  private revokePreviewUrl(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  private resolveSaveError(err: { code?: string; message?: string }): string {
    if (err?.code === 'permission-denied') {
      return 'אין הרשאה לשמור. ודא ש-role הוא admin במסמך users שלך ב-Firestore';
    }
    if (err?.code === 'invalid-argument') {
      return 'נתונים לא תקינים לשמירה. נסה שוב בלי תווים מיוחדים';
    }
    return `שגיאה בשמירת הקטגוריה: ${err?.message || 'נסה שוב'}`;
  }
}
