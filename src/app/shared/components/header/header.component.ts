import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { AppUser } from '../../../core/models/app-user.interface';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeaderComponent {
  isMenuOpen = signal(false);
  isUserMenuOpen = signal(false);
  currentUser = signal<AppUser | null>(null);
  cartCount;

  userDisplayName = computed(() => {
    const user = this.currentUser();
    return user?.displayName || user?.email?.split('@')[0] || 'משתמש';
  });

  userInitial = computed(() => {
    const name = this.userDisplayName();
    return name.charAt(0).toUpperCase();
  });

  constructor(
    private authService: AuthService,
    private cartService: CartService,
    private router: Router
  ) {
    this.cartCount = this.cartService.totalItems;
    this.authService.currentUser$.subscribe(user => this.currentUser.set(user));
  }

  get isAdmin(): boolean {
    return this.currentUser()?.role === 'admin';
  }

  toggleMenu(): void {
    this.isMenuOpen.set(!this.isMenuOpen());
    this.isUserMenuOpen.set(false);
  }

  toggleUserMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isUserMenuOpen.set(!this.isUserMenuOpen());
  }

  closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  closeAllMenus(): void {
    this.isMenuOpen.set(false);
    this.isUserMenuOpen.set(false);
  }

  goHome(event: Event): void {
    event.preventDefault();
    this.closeAllMenus();

    const currentPath = this.router.url.split('?')[0];
    if (currentPath === '/shop') {
      void this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
        void this.router.navigate(['/shop']);
      });
    } else {
      void this.router.navigate(['/shop']);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.closeAllMenus();
      this.router.navigate(['/login']);
    });
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.isUserMenuOpen.set(false);
  }
}
