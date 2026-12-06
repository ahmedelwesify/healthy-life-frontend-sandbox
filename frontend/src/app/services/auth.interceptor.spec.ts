import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { authInterceptor } from './auth.interceptor';
import { AuthService, AuthUser } from './auth.service';
import { environment } from '../../environments/environment';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  const apiBase = environment.apiBase.replace(/\/+$/, '');
  const aiBase = environment.aiBase.replace(/\/+$/, '');

  const session: AuthUser = {
    token: 'jwt-token',
    userId: 'user-1',
    userName: 'Ahmed Elwesify',
    email: 'ahmed@example.com',
    role: 'User',
  };

  function createClient(): HttpClient {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    return TestBed.inject(HttpClient);
  }

  function signIn(): void {
    // AuthService reads the saved session when it is first created, which
    // happens inside the interceptor on the first request.
    localStorage.setItem(AuthService.STORAGE_KEY, JSON.stringify(session));
  }

  beforeEach(() => {
    localStorage.clear();
    http = createClient();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('adds the Bearer header to backend requests when signed in', () => {
    signIn();

    http.get(`${apiBase}/api/auth/login`).subscribe();

    const request = httpMock.expectOne(`${apiBase}/api/auth/login`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer jwt-token');

    request.flush({});
  });

  it('leaves other URLs alone', () => {
    signIn();

    http.post(`${aiBase}/water/predict`, {}).subscribe();

    const request = httpMock.expectOne(`${aiBase}/water/predict`);
    expect(request.request.headers.has('Authorization')).toBe(false);

    request.flush({});
  });

  it('sends no header when nobody is signed in', () => {
    http.get(`${apiBase}/api/auth/login`).subscribe();

    const request = httpMock.expectOne(`${apiBase}/api/auth/login`);
    expect(request.request.headers.has('Authorization')).toBe(false);

    request.flush({});
  });

  it('never doubles a Bearer prefix that is already in the token', () => {
    localStorage.setItem(
      AuthService.STORAGE_KEY,
      JSON.stringify({ ...session, token: 'Bearer jwt-token' }),
    );

    http.get(`${apiBase}/api/profile`).subscribe();

    const request = httpMock.expectOne(`${apiBase}/api/profile`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer jwt-token');

    request.flush({});
  });
});
