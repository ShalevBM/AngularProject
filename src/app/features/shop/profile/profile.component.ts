import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';
import { AppUser } from '../../../core/models/app-user.interface';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  profileForm: FormGroup;
  currentUser = signal<AppUser | null>(null);
  isSubmitting = signal(false);
  successMessage = signal('');
  errorMessage = signal('');

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private userService: UserService
  ) {
    this.profileForm = this.fb.group({
      displayName: ['', [Validators.required, Validators.minLength(2)]]
    });
  }

  ngOnInit(): void {
    this.authService.currentUser$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(user => {
        this.currentUser.set(user);
        if (user) {
          this.profileForm.patchValue({ displayName: user.displayName });
        }
      });
  }

  onSubmit(): void {
    const user = this.currentUser();
    if (!user || this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.successMessage.set('');
    this.errorMessage.set('');

    this.userService
      .updateProfile(user.uid, { displayName: this.profileForm.value.displayName })
      .then(() => {
        this.isSubmitting.set(false);
        this.successMessage.set('הפרופיל עודכן בהצלחה');
      })
      .catch(() => {
        this.isSubmitting.set(false);
        this.errorMessage.set('שגיאה בעדכון הפרופיל');
      });
  }
}
