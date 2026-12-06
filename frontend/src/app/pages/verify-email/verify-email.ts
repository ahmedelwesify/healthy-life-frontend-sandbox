import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { AuthError, AuthService } from '../../services/auth.service';
import { TranslationService } from '../../services/translation.service';

/**
 * Second step of account creation: the user types the code the backend
 * emailed and it is posted to POST /api/Auth/verify-registration-otp.
 *
 * The API has no resend endpoint, so there is no resend button.
 */
@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './verify-email.html',
  styleUrl: './verify-email.css',
})
export class VerifyEmail {
  private readonly translation = inject(TranslationService);
  private readonly auth = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);

  t(key: string): string {
    return this.translation.translate(key);
  }

  /** The email Register saved for this step; empty when none is waiting. */
  readonly email = this.auth.pendingVerificationEmail();

  readonly submitting = signal(false);
  readonly verified = signal(false);
  readonly errorMessage = signal(this.email ? '' : this.t('verNoEmail'));

  readonly codeForm = this.formBuilder.nonNullable.group({
    otp: ['', [Validators.required]],
  });

  onSubmit(): void {
    if (this.submitting() || !this.email) {
      return;
    }

    this.errorMessage.set('');

    const otp = this.codeForm.getRawValue().otp.trim();

    if (!otp) {
      this.codeForm.markAllAsTouched();
      this.errorMessage.set(this.t('fpMsgCode'));
      return;
    }

    this.submitting.set(true);

    this.auth
      .verifyRegistrationOtp({ email: this.email, otp })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.auth.setPendingVerificationEmail('');
          this.verified.set(true);
        },
        error: (error: unknown) => this.errorMessage.set(this.describe(error)),
      });
  }

  /** The backend's own message when it sent one, otherwise a translated one. */
  private describe(error: unknown): string {
    if (error instanceof AuthError) {
      if (error.status === 0) {
        return this.t('authLoginOffline');
      }

      if (error.message) {
        return error.message;
      }
    }

    return this.t('verFailed');
  }
}
