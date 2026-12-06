import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AuthError, AuthService } from './auth.service';
import { environment } from '../../environments/environment';

const api = (path: string) => `${environment.apiBase.replace(/\/+$/, '')}/api/Auth/${path}`;

describe('AuthService register and reset calls', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  const body = {
    firstName: 'A',
    lastName: 'B',
    dateOfBirth: '2000-01-01T00:00:00.000Z',
    phoneNumber: '+201000000000',
    email: 'a@b.co',
    password: 'Passw0rd!',
    confirmPassword: 'Passw0rd!',
  };

  it('register posts the RegisterDto and emits the message', () => {
    let message = '';
    service.register(body).subscribe((m) => (message = m));

    const req = http.expectOne(api('register'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ succeeded: true, message: 'sent', error: null, data: null });

    expect(message).toBe('sent');
  });

  it('register turns ASP.NET validation problems into one AuthError', () => {
    let error: AuthError | null = null;
    service.register(body).subscribe({ error: (e) => (error = e) });

    http.expectOne(api('register')).flush(
      { title: 'x', status: 400, errors: { Email: ['bad email', 'bad email'], Password: ['too short'] } },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(error).toBeInstanceOf(AuthError);
    expect(error!.message).toBe('bad email');
    expect(error!.errors).toEqual(['bad email', 'too short']);
    expect(error!.status).toBe(400);
  });

  it('verifyRegistrationOtp posts email and otp', () => {
    service.verifyRegistrationOtp({ email: 'a@b.co', otp: '123456' }).subscribe();

    const req = http.expectOne(api('verify-registration-otp'));
    expect(req.request.body).toEqual({ email: 'a@b.co', otp: '123456' });
    req.flush({ succeeded: true, message: 'ok', error: null, data: null });
  });

  it('verifyRegistrationOtp throws error[0] from a failed envelope', () => {
    let error: AuthError | null = null;
    service.verifyRegistrationOtp({ email: 'a@b.co', otp: '1' }).subscribe({ error: (e) => (error = e) });

    http.expectOne(api('verify-registration-otp')).flush(
      { succeeded: false, message: 'generic', error: ['wrong code'], data: null },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(error!.message).toBe('wrong code');
  });

  it('forgotPassword posts only the email', () => {
    service.forgotPassword('a@b.co').subscribe();

    const req = http.expectOne(api('forgot-password'));
    expect(req.request.body).toEqual({ email: 'a@b.co' });
    req.flush({ succeeded: true, message: 'ok', error: null, data: 'sent' });
  });

  it('verifyOtp emits the token from a string or a {token} object', () => {
    const tokens: string[] = [];
    service.verifyOtp('a@b.co', '123456').subscribe((t) => tokens.push(t));
    http.expectOne(api('verify-otp')).flush({ succeeded: true, message: '', error: null, data: 'tok-1' });

    service.verifyOtp('a@b.co', '123456').subscribe((t) => tokens.push(t));
    http.expectOne(api('verify-otp')).flush({ succeeded: true, message: '', error: null, data: { token: 'tok-2' } });

    expect(tokens).toEqual(['tok-1', 'tok-2']);
  });

  it('verifyOtp fails instead of guessing when no token comes back', () => {
    let error: AuthError | null = null;
    service.verifyOtp('a@b.co', '123456').subscribe({ error: (e) => (error = e) });
    http.expectOne(api('verify-otp')).flush({ succeeded: true, message: 'ok', error: null, data: null });

    expect(error).toBeInstanceOf(AuthError);
  });

  it('resetPassword posts the ResetPasswordDto', () => {
    const dto = { email: 'a@b.co', token: 't', newPassword: 'Passw0rd!', confirmNewPassword: 'Passw0rd!' };
    service.resetPassword(dto).subscribe();

    const req = http.expectOne(api('reset-password'));
    expect(req.request.body).toEqual(dto);
    req.flush({ succeeded: true, message: 'ok', error: null, data: null });
  });

  it('keeps the pending email in sessionStorage only', () => {
    service.setPendingVerificationEmail('a@b.co');
    expect(service.pendingVerificationEmail()).toBe('a@b.co');
    expect(localStorage.getItem(AuthService.PENDING_KEY)).toBeNull();

    service.setPendingVerificationEmail('');
    expect(service.pendingVerificationEmail()).toBe('');
  });
});
