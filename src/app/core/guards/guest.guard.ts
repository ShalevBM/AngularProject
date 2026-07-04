import { CanActivateFn } from '@angular/router';
import { checkAccess } from './guard.utils';

export const guestGuard: CanActivateFn = () =>
  checkAccess(
    user => !user,
    () => '/shop'
  );
