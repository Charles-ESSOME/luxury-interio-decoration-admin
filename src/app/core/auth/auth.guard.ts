import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Permission } from './permissions';

function checkAuth() {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/login']);
}

export const authGuard: CanActivateFn = () => checkAuth();
export const authChildGuard: CanActivateChildFn = () => checkAuth();

/** Renvoie vers la première page autorisée plutôt que d'afficher une page en erreur. */
export function permissionGuard(permission: Permission): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    return authService.can(permission) || inject(Router).createUrlTree([authService.homeUrl()]);
  };
}
