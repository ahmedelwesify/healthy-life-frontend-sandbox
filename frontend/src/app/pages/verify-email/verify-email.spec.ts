import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { VerifyEmail } from './verify-email';
import { environment } from '../../../environments/environment';

const url = `${environment.apiBase.replace(/\/+$/, '')}/api/Auth/verify-registration-otp`;

describe('VerifyEmail', () => {
  function create(pendingEmail: string) {
    sessionStorage.clear();
    if (pendingEmail) {
      sessionStorage.setItem('healthyLifePendingVerification', pendingEmail);
    }
    TestBed.configureTestingModule({
      imports: [VerifyEmail],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(VerifyEmail);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, http: TestBed.inject(HttpTestingController) };
  }

  afterEach(() => sessionStorage.clear());

  it('asks only for the code: one input, no email field', () => {
    const { fixture } = create('a@b.co');
    const inputs = fixture.nativeElement.querySelectorAll('input');

    expect(inputs.length).toBe(1);
    expect(inputs[0].id).toBe('otp');
    expect(fixture.nativeElement.textContent).toContain('a@b.co');
  });

  it('sends the carried email with the code and shows success', () => {
    const { component, http } = create('a@b.co');

    component.codeForm.setValue({ otp: ' 123456 ' });
    component.onSubmit();

    expect(component.submitting()).toBe(true);
    const req = http.expectOne(url);
    expect(req.request.body).toEqual({ email: 'a@b.co', otp: '123456' });
    req.flush({ succeeded: true, message: 'ok', error: null, data: null });

    expect(component.verified()).toBe(true);
    expect(component.submitting()).toBe(false);
    expect(sessionStorage.getItem('healthyLifePendingVerification')).toBeNull();
    http.verify();
  });

  it('shows the backend reason when the code is wrong', () => {
    const { component, http } = create('a@b.co');

    component.codeForm.setValue({ otp: '000000' });
    component.onSubmit();
    http.expectOne(url).flush(
      { succeeded: false, message: 'generic', error: ['wrong code'], data: null },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(component.verified()).toBe(false);
    expect(component.errorMessage()).toBe('wrong code');
    http.verify();
  });

  it('does not call the API for an empty code', () => {
    const { component, http } = create('a@b.co');

    component.onSubmit();

    expect(component.errorMessage()).not.toBe('');
    http.expectNone(url);
  });

  it('does not call the API when no registration is waiting', () => {
    const { component, http } = create('');

    component.codeForm.setValue({ otp: '123456' });
    component.onSubmit();

    http.expectNone(url);
    expect(component.errorMessage()).not.toBe('');
  });
});
