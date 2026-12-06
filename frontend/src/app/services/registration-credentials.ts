import { Injectable } from '@angular/core';

/**
 * Holds the email and password typed on the register form until the emailed
 * code is verified, so the verify page can sign the new user in.
 *
 * The values live only in this object, in memory. They are never written to
 * localStorage, sessionStorage, cookies or anywhere else, so a page reload
 * loses them. They are cleared the moment they are taken.
 */
@Injectable({ providedIn: 'root' })
export class RegistrationCredentials {
  private email = '';
  private password = '';

  /** Remembers the credentials of the registration that is waiting for its code. */
  hold(email: string, password: string): void {
    this.email = email;
    this.password = password;
  }

  /**
   * Returns the held credentials for this email and clears them. Returns null
   * when nothing is held or the email is not the one that was registered.
   */
  take(email: string): { email: string; password: string } | null {
    const held =
      this.password && this.email.toLowerCase() === email.trim().toLowerCase()
        ? { email: this.email, password: this.password }
        : null;

    this.clear();

    return held;
  }

  clear(): void {
    this.email = '';
    this.password = '';
  }
}
