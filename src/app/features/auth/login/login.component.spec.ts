import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

describe('LoginComponent - Real Google Sign-In', () => {
  let httpMock: HttpTestingController;
  let router: Router;
  let originalGoogle: any;

  beforeEach(async () => {
    originalGoogle = window.google;
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'dashboard', component: LoginComponent }]),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    window.google = originalGoogle;
    localStorage.clear();
  });

  it('exchanges a real Google credential ID token with POST /auth/google and stores JWT session', async () => {
    let capturedCallback: ((resp: { credential?: string }) => void) | null = null;

    window.google = {
      accounts: {
        id: {
          initialize: (cfg) => {
            expect(cfg.client_id).toBe(environment.googleClientId);
            capturedCallback = cfg.callback;
          },
          prompt: () => {
            capturedCallback?.({ credential: 'real.google.id.token' });
          },
          renderButton: () => {},
        },
      },
    };

    const fixture = TestBed.createComponent(LoginComponent);
    const comp = fixture.componentInstance;
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    await comp.handleGoogleSignIn();

    const req = httpMock.expectOne((r) => r.method === 'POST' && r.url.endsWith('/auth/google'));
    expect(req.request.body).toEqual({ idToken: 'real.google.id.token' });
    req.flush({
      accessToken: 'jwt-access-1',
      refreshToken: 'jwt-refresh-1',
      user: { id: 'u1', email: 'admin@plumbing.com', name: 'PUNAM Admin', role: 'SUPER_ADMIN' },
    });

    const authService = TestBed.inject(AuthService);
    expect(authService.getToken()).toBe('jwt-access-1');
    expect(authService.getRefreshToken()).toBe('jwt-refresh-1');
    expect(navSpy).toHaveBeenCalledWith(['/dashboard']);
    expect(comp.errorMessage()).toBeNull();
  });

  it('handles Google cancellation gracefully', async () => {
    window.google = {
      accounts: {
        id: {
          initialize: () => {},
          prompt: (listener) => {
            listener?.({
              isNotDisplayed: () => false,
              isSkippedMoment: () => false,
              isDismissedMoment: () => true,
              getDismissedReason: () => 'tap_outside',
            });
          },
          renderButton: () => {},
        },
      },
    };

    const fixture = TestBed.createComponent(LoginComponent);
    const comp = fixture.componentInstance;
    await comp.handleGoogleSignIn();

    expect(comp.isLoading()).toBe(false);
    expect(comp.errorMessage()).toBe('Google Sign-In was cancelled.');
  });

  it('surfaces backend 403 unauthorized Google account errors cleanly', async () => {
    let capturedCallback: ((resp: { credential?: string }) => void) | null = null;

    window.google = {
      accounts: {
        id: {
          initialize: (cfg) => {
            capturedCallback = cfg.callback;
          },
          prompt: () => {
            capturedCallback?.({ credential: 'unauthorized.google.id.token' });
          },
          renderButton: () => {},
        },
      },
    };

    const fixture = TestBed.createComponent(LoginComponent);
    const comp = fixture.componentInstance;
    await comp.handleGoogleSignIn();

    const req = httpMock.expectOne((r) => r.method === 'POST' && r.url.endsWith('/auth/google'));
    req.flush(
      { message: 'Access Restricted: Non-admin Google account.' },
      { status: 403, statusText: 'Forbidden' },
    );

    expect(comp.isLoading()).toBe(false);
    expect(comp.errorMessage()).toBe('Access Restricted: Non-admin Google account.');
  });
});
