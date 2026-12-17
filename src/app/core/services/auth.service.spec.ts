import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { AdminLayoutComponent } from '../../layouts/admin-layout/admin-layout.component';

describe('AuthService Profile & Header Sync', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'auth/login', component: AdminLayoutComponent }]),
      ],
    }).compileComponents();

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('recomputes name on updateCurrentUser, updates Header immediately, and persists across refresh & re-login', () => {
    service.login({ email: 'admin@plumbing.com', password: 'Admin@123456' }).subscribe();
    const loginReq = httpMock.expectOne((r) => r.url.endsWith('/auth/login'));
    loginReq.flush({
      accessToken: 'tok-1',
      refreshToken: 'ref-1',
      user: {
        id: 'u-1',
        email: 'admin@plumbing.com',
        name: 'Chief Administrator',
        role: 'SUPER_ADMIN',
        avatarUrl: 'https://example.com/old.png',
      },
    });

    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();
    httpMock.match((r) => r.url.includes('/notifications')).forEach((r) => r.flush({ list: [], unreadCount: 0 }));

    const headerEl = fixture.nativeElement as HTMLElement;
    expect(headerEl.querySelector('.user-name')?.textContent?.trim()).toBe('Chief Administrator');

    // Simulate PATCH /dashboard/profile response (has firstName/lastName, no `name` property)
    service.updateCurrentUser({
      id: 'u-1',
      email: 'admin@plumbing.com',
      firstName: 'PUNAM',
      lastName: 'Admin',
      phone: '+91-9999999999',
      role: 'SUPER_ADMIN',
      avatarUrl: 'https://example.com/new.png',
    } as any);
    fixture.detectChanges();

    expect(service.currentUser()?.name).toBe('PUNAM Admin');
    expect(service.currentUser()?.role).toBe('SUPER_ADMIN');
    expect(service.currentUser()?.avatarUrl).toBe('https://example.com/new.png');
    expect(headerEl.querySelector('.user-name')?.textContent?.trim()).toBe('PUNAM Admin');

    // Simulate page refresh by reading back from localStorage
    const stored = JSON.parse(localStorage.getItem('plumbing_user') || '{}');
    expect(stored.name).toBe('PUNAM Admin');

    // Simulate logout and re-login with updated backend name
    service.logout();
    expect(service.currentUser()).toBeNull();
    service.login({ email: 'admin@plumbing.com', password: 'Admin@123456' }).subscribe();
    const reloginReq = httpMock.expectOne((r) => r.url.endsWith('/auth/login'));
    reloginReq.flush({
      accessToken: 'tok-2',
      refreshToken: 'ref-2',
      user: {
        id: 'u-1',
        email: 'admin@plumbing.com',
        name: 'PUNAM Admin',
        role: 'SUPER_ADMIN',
        avatarUrl: 'https://example.com/new.png',
      },
    });
    expect(service.currentUser()?.name).toBe('PUNAM Admin');
  });
});
