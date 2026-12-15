import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Only admins (users/{uid}/rol = "admin") can open the admin page (T15). */
export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ready;
  if (!auth.user()) {
    return router.parseUrl('/login');
  }
  return auth.role() === 'admin' ? true : router.parseUrl('/');
};
