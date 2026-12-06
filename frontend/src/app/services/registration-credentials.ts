import { Injectable } from '@angular/core';

/**
 * Holds the email and password typed on the register form until the emailed
 * code is verified, so the verify page can sign the new user in.
 *
 * The values are mirrored to tab-scoped sessionStorage so a page reload or
 * deployment reload in the same tab does not interrupt verification. They are
 * never written to localStorage and are removed when the flow ends.
 */
@Injectable({ providedIn: 'root' })
export class RegistrationCredentials {
  static readonly SESSION_STORAGE_KEY = 'healthyLifeRegistrationCredentials';

  private email = '';
  private password = '';

  /** Remembers the credentials of the registration that is waiting for its code. */
  hold(email: string, password: string): void {
    this.email = email;
    this.password = password;

    try {
      sessionStorage.setItem(
        RegistrationCredentials.SESSION_STORAGE_KEY,
        JSON.stringify({ email, password }),
      );
    } catch (error) {
      // The in-memory flow still works if browser storage is unavailable.
      console.error('Unable to keep registration credentials in this tab:', error);
    }
  }

  /**
   * Returns credentials for this email from memory or this tab's sessionStorage.
   * A mismatch or invalid stored value is rejected and cleared.
   */
  take(email: string): { email: string; password: string } | null {
    let stored: { email: string; password: string } | null = null;

    if (this.email && this.password) {
      stored = { email: this.email, password: this.password };
    } else {
      try {
        const raw = sessionStorage.getItem(RegistrationCredentials.SESSION_STORAGE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;

        if (parsed && typeof parsed === 'object') {
          const candidate = parsed as Record<string, unknown>;
          if (typeof candidate['email'] === 'string' && typeof candidate['password'] === 'string') {
            stored = { email: candidate['email'], password: candidate['password'] };
          }
        }
      } catch (error) {
        console.error('Unable to read registration credentials from this tab:', error);
      }
    }

    if (!stored || !stored.password || stored.email.trim().toLowerCase() !== email.trim().toLowerCase()) {
      this.clear();
      return null;
    }

    this.email = stored.email;
    this.password = stored.password;
    return stored;
  }

  clear(): void {
    this.email = '';
    this.password = '';

    try {
      sessionStorage.removeItem(RegistrationCredentials.SESSION_STORAGE_KEY);
    } catch (error) {
      console.error('Unable to clear registration credentials from this tab:', error);
    }
  }
}
