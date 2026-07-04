import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { getAuthErrorMessage } from '../../../core/utils/auth-error.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private route = inject(ActivatedRoute);

  loginForm: FormGroup;
  resetForm: FormGroup;
  errorMessage = signal('');
  resetMessage = signal('');
  resetError = signal(false);
  isSubmitting = signal(false);
  isResetting = signal(false);
  showResetForm = signal(false);

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });

    this.resetForm = this.fb.group({
      resetEmail: ['', [Validators.required, Validators.email]]
    });
  }

  get email() {
    return this.loginForm.get('email');
  }

  get password() {
    return this.loginForm.get('password');
  }

  get resetEmail() {
    return this.resetForm.get('resetEmail');
  }

  toggleResetForm(): void {
    this.showResetForm.update(v => !v);
    this.resetMessage.set('');
    this.errorMessage.set('');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');
    const { email, password } = this.loginForm.value;

    this.authService.login(email, password).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/shop';
        this.router.navigateByUrl(returnUrl);
      },
      error: err => {
        this.isSubmitting.set(false);
        this.errorMessage.set(getAuthErrorMessage(err, 'אימייל או סיסמה שגויים'));
      }
    });
  }

  onResetPassword(): void {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.isResetting.set(true);
    this.resetMessage.set('');
    this.resetError.set(false);

    this.authService.resetPassword(this.resetForm.value.resetEmail).subscribe({
      next: () => {
        this.isResetting.set(false);
        this.resetError.set(false);
        this.resetMessage.set('נשלח אימייל לאיפוס סיסמה');
      },
      error: err => {
        this.isResetting.set(false);
        this.resetError.set(true);
        this.resetMessage.set(getAuthErrorMessage(err, 'שגיאה בשליחת אימייל לאיפוס'));
      }
    });
  }
}
