import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth.service';
import { AppUser } from '../../../core/models/app-user.interface';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  currentUser = signal<AppUser | null>(null);

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.authService.currentUser$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(user => {
        this.currentUser.set(user);
      });
  }

  get isAdmin(): boolean {
    return this.currentUser()?.role === 'admin';
  }

  get userDisplayName(): string {
    const user = this.currentUser();
    return user?.displayName || user?.email?.split('@')[0] || 'משתמש';
  }

  get userInitial(): string {
    return this.userDisplayName.charAt(0).toUpperCase();
  }
}
