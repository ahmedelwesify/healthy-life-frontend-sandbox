import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, tap, throwError } from 'rxjs';

import { environment } from '../../environments/environment';

/**
 * The backend wraps every response in this envelope
 * (HealthyPlatform.Application/Common/ApiResponse.cs):
 * { succeeded, message, error, data }.
 */
export interface ApiEnvelope<T> {
  succeeded: boolean;
  message: string;
  error: string[] | null;
  data: T | null;
}

/**
 * The signed-in user, as returned in the envelope's data by
 * POST /api/auth/login (AuthResponseDto on the backend).
 *
 * There is no refresh token: the backend returns the JWT and nothing else.
 */
export interface AuthUser {
  token: string;
  userId: string;
  userName: string;
  email: string;
  role: string;
}

/**
 * A login that did not succeed, carrying the backend's own message when it
 * sent one. The backend puts the real reason in `error[]` and keeps `message`
 * generic, so `errors[0]` is usually the useful text.
 */
export class AuthError extends Error {
  constructor(
    message: string,
    readonly status: number | null = null,
    readonly errors: string[] = [],
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

type UnknownRecord = Record<string, unknown>;

/** Narrows an unknown JSON value to a plain object, or null. */
function asRecord(value: unknown): UnknownRecord | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as UnknownRecord;
}

/** First non-empty string found under any of the given keys. */
function pickString(source: UnknownRecord | null, ...keys: string[]): string {
  if (!source) {
    return '';
  }

  for (const key of keys) {
    const value = source[key];

    if (typeof value === 'string' && value.trim() !== '') {
      return value.trim();
    }
  }

  return '';
}

/** The envelope's error list, keeping only usable strings. */
function errorList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
    .map((item) => item.trim());
}

function envelopeMessage(envelope: UnknownRecord | null): string {
  return pickString(envelope, 'message', 'Message');
}

/**
 * Connects the app to the ASP.NET Core backend's authentication endpoints.
 *
 * Only login is implemented: the backend has register, forgot-password,
 * verify-otp and reset-password too, but nothing in the app calls them yet.
 * The API has been read from the backend source, not called live, so the
 * response key casing is accepted in both forms.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  /** localStorage key; follows the app's healthyLife* naming. */
  static readonly STORAGE_KEY = 'healthyLifeAuth';

  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBase.replace(/\/+$/, '');
  private readonly user = signal<AuthUser | null>(this.restore());

  /** The signed-in user, or null. */
  readonly currentUser = this.user.asReadonly();

  /** True when a session is stored. */
  readonly isLoggedIn = computed(() => this.user() !== null);

  /**
   * Signs in with POST /api/auth/login and keeps the session on success.
   *
   * Emits the signed-in user, or fails with an AuthError that carries the
   * backend's message.
   */
  login(email: string, password: string): Observable<AuthUser> {
    // The backend binds the body case-insensitively, so camelCase is fine.
    return this.http.post<unknown>(`${this.baseUrl}/api/auth/login`, { email, password }).pipe(
      map((response) => this.readSession(response)),
      tap((session) => this.save(session)),
      catchError((error: unknown) => throwError(() => this.toAuthError(error))),
    );
  }

  /** The JWT for the interceptor, or null when nobody is signed in. */
  getToken(): string | null {
    return this.user()?.token ?? null;
  }

  /** Forgets the session in memory and in the browser. */
  logout(): void {
    this.user.set(null);

    try {
      localStorage.removeItem(AuthService.STORAGE_KEY);
    } catch (error) {
      console.error('Unable to clear the saved session:', error);
    }
  }

  /**
   * Reads the session out of a login response.
   *
   * The API has only been read from the backend source, never called, so both
   * camelCase (what ASP.NET Core sends by default) and PascalCase (the C#
   * property names) are accepted here.
   */
  private readSession(response: unknown): AuthUser {
    const envelope = asRecord(response);
    const data = asRecord(envelope?.['data'] ?? envelope?.['Data']);
    const errors = errorList(envelope?.['error'] ?? envelope?.['Error']);
    const succeeded = envelope?.['succeeded'] ?? envelope?.['Succeeded'];

    if (succeeded === false) {
      throw new AuthError(errors[0] ?? envelopeMessage(envelope), null, errors);
    }

    const session: AuthUser = {
      token: pickString(data, 'token', 'Token'),
      userId: pickString(data, 'userId', 'UserId'),
      userName: pickString(data, 'userName', 'UserName'),
      email: pickString(data, 'email', 'Email'),
      role: pickString(data, 'role', 'Role'),
    };

    if (!session.token) {
      throw new AuthError(errors[0] ?? envelopeMessage(envelope), null, errors);
    }

    return session;
  }

  private save(session: AuthUser): void {
    this.user.set(session);

    try {
      localStorage.setItem(AuthService.STORAGE_KEY, JSON.stringify(session));
    } catch (error) {
      // The session still works for this tab; only the persistence failed.
      console.error('Unable to save the session:', error);
    }
  }

  private restore(): AuthUser | null {
    try {
      const saved = localStorage.getItem(AuthService.STORAGE_KEY);

      if (!saved) {
        return null;
      }

      const parsed = asRecord(JSON.parse(saved));
      const token = pickString(parsed, 'token');

      if (!token) {
        return null;
      }

      return {
        token,
        userId: pickString(parsed, 'userId'),
        userName: pickString(parsed, 'userName'),
        email: pickString(parsed, 'email'),
        role: pickString(parsed, 'role'),
      };
    } catch (error) {
      console.error('Unable to restore the saved session:', error);
      return null;
    }
  }

  /** Turns a transport or envelope failure into an AuthError. */
  private toAuthError(error: unknown): AuthError {
    if (error instanceof AuthError) {
      return error;
    }

    if (error instanceof HttpErrorResponse) {
      const envelope = asRecord(error.error);
      const errors = errorList(envelope?.['error'] ?? envelope?.['Error']);

      return new AuthError(errors[0] ?? envelopeMessage(envelope), error.status, errors);
    }

    return new AuthError('');
  }
}
