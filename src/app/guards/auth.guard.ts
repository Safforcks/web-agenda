import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

function hasUnexpiredAccessToken(sessionData: string): boolean {
  try {
    const user: unknown = JSON.parse(sessionData);

    if (
      typeof user !== 'object' ||
      user === null ||
      !('accessToken' in user) ||
      typeof user.accessToken !== 'string'
    ) {
      return false;
    }

    const tokenParts = user.accessToken.split('.');
    if (tokenParts.length !== 3) {
      return false;
    }

    const encodedPayload = tokenParts[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const payloadJson = atob(
      encodedPayload.padEnd(Math.ceil(encodedPayload.length / 4) * 4, '='),
    );
    const payload: unknown = JSON.parse(payloadJson);

    return (
      typeof payload === 'object' &&
      payload !== null &&
      'exp' in payload &&
      typeof payload.exp === 'number' &&
      Number.isFinite(payload.exp) &&
      payload.exp > Date.now() / 1000
    );
  } catch {
    return false;
  }
}

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const sessionData = sessionStorage.getItem('usuario');

  if (sessionData && hasUnexpiredAccessToken(sessionData)) {
    return true;
  }

  return router.createUrlTree(['/autenticar-usuario']);
};

if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || window.location.pathname !== '/dashboard') {
      return;
    }

    const sessionData = sessionStorage.getItem('usuario');
    if (!sessionData || !hasUnexpiredAccessToken(sessionData)) {
      window.location.replace('/autenticar-usuario');
    }
  });
}