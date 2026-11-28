import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ClienteAuthService } from '../services/cliente-auth.service';

export const authClienteGuard: CanActivateFn = () => {
  const clienteAuthService = inject(ClienteAuthService);
  const router = inject(Router);

  if (clienteAuthService.estaAutenticado()) {
    return true;
  }

  return router.createUrlTree(['/login-cliente']);
};
