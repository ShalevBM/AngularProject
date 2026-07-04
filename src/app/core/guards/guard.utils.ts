import { inject } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { map, take } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { AppUser } from '../models/app-user.interface';

export function checkAccess(
  predicate: (user: AppUser | null) => boolean,
  resolveRedirect: (user: AppUser | null) => string | UrlTree
): Observable<boolean | UrlTree> {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.authResolved$.pipe(
    take(1),
    map(user => {
      if (predicate(user)) {
        return true;
      }
      const redirect = resolveRedirect(user);
      return typeof redirect === 'string' ? router.createUrlTree([redirect]) : redirect;
    })
  );
}
