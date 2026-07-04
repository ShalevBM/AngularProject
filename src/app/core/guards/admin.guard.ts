import { CanActivateFn } from '@angular/router';
import { checkAccess } from './guard.utils';

export const adminGuard: CanActivateFn = () =>
  checkAccess(
    user => user?.role === 'admin',
    user => (user ? '/dashboard' : '/login')
  );
