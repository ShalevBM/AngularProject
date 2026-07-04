import { ChangeDetectionStrategy, Component, DestroyRef, HostListener, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { AppUser, UserRole } from '../../../core/models/app-user.interface';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, ConfirmDialogComponent, LoadingSpinnerComponent],
  templateUrl: './user-management.component.html',
  styleUrl: './user-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserManagementComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  users = signal<AppUser[]>([]);
  currentUserUid = signal<string | null>(null);
  isLoading = signal(true);
  errorMessage = signal('');
  userPendingDelete = signal<AppUser | null>(null);
  roleOptions: UserRole[] = ['user', 'admin'];

  constructor(
    private userService: UserService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(user => this.currentUserUid.set(user?.uid ?? null));

    this.userService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: users => {
          this.users.set(users);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('שגיאה בטעינת המשתמשים');
        }
      });
  }

  changeRole(user: AppUser, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const role = select.value as UserRole;

    if (user.uid === this.currentUserUid() && role !== 'admin') {
      this.errorMessage.set('לא ניתן להוריד את תפקיד המנהל של עצמך');
      select.value = user.role;
      return;
    }

    this.errorMessage.set('');
    this.userService
      .updateRole(user.uid, role)
      .catch(() => this.errorMessage.set('שגיאה בעדכון תפקיד המשתמש'));
  }

  canChangeRole(user: AppUser): boolean {
    return user.uid !== this.currentUserUid() || user.role === 'admin';
  }

  canDelete(user: AppUser): boolean {
    return user.uid !== this.currentUserUid();
  }

  requestDelete(user: AppUser): void {
    this.userPendingDelete.set(user);
  }

  cancelDelete(): void {
    this.userPendingDelete.set(null);
  }

  async confirmDelete(): Promise<void> {
    const user = this.userPendingDelete();
    if (!user || !this.canDelete(user)) {
      return;
    }

    try {
      await this.userService.delete(user.uid);
      this.userPendingDelete.set(null);
    } catch {
      this.errorMessage.set('שגיאה במחיקת המשתמש');
      this.userPendingDelete.set(null);
    }
  }
}
