import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

const apiBase = environment.apiBase.replace(/\/+$/, '');

/**
 * Sends the signed-in user's JWT to the backend as a Bearer header.
 *
 * Only calls to environment.apiBase are touched. The AI service (aiBase) and
 * anything else the app loads keep their requests exactly as they were.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(AuthService).getToken();

  if (!token || !request.url.startsWith(apiBase)) {
    return next(request);
  }

  // The backend issues the raw JWT (AuthService.GenerateJwtTokenAsync), but
  // strip a "Bearer " prefix if one ever appears so the header is never doubled.
  const authorization = `Bearer ${token.replace(/^Bearer\s+/i, '')}`;

  return next(request.clone({ setHeaders: { Authorization: authorization } }));
};
