import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, map, finalize, shareReplay, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, User } from '../models';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private readonly TOKEN_KEY = 'plumbing_access_token';
  private readonly REFRESH_KEY = 'plumbing_refresh_token';
  private readonly USER_KEY = 'plumbing_user';

  private currentUserSignal = signal<User | null>(this.getStoredUser());
  readonly currentUser = computed(() => this.currentUserSignal());
  readonly isAuthenticated = computed(() => !!this.currentUserSignal());
  private refreshInFlight$: Observable<string> | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  updateCurrentUser(patch: Partial<User>): void {
    const cur = this.currentUserSignal();
    if (!cur) return;
    const updated: User = { ...cur, ...patch };
    if (patch.name === undefined && (patch.firstName !== undefined || patch.lastName !== undefined)) {
      const full = `${updated.firstName || ''} ${updated.lastName || ''}`.trim();
      if (full) updated.name = full;
    }
    this.currentUserSignal.set(updated);
    try {
      localStorage.setItem(this.USER_KEY, JSON.stringify(updated));
    } catch {}
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    const payload = {
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password.trim(),
    };
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, payload).pipe(
      tap((res) => this.handleAuthSuccess(res))
    );
  }

  loginWithGoogle(idToken: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/google`, { idToken }).pipe(
      tap((res) => this.handleAuthSuccess(res))
    );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSignal.set(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_KEY);
  }

  refreshAccessToken(): Observable<string> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.logout();
      return throwError(() => new Error('No refresh token available'));
    }

    this.refreshInFlight$ = this.http
      .post<{ accessToken: string; refreshToken?: string }>(`${this.apiUrl}/auth/refresh`, {
        refreshToken,
      })
      .pipe(
        tap((tokens) => {
          if (tokens?.accessToken) {
            localStorage.setItem(this.TOKEN_KEY, tokens.accessToken);
          }
          if (tokens?.refreshToken) {
            localStorage.setItem(this.REFRESH_KEY, tokens.refreshToken);
          }
        }),
        map((tokens) => tokens.accessToken),
        catchError((err) => {
          this.logout();
          return throwError(() => err);
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay(1),
      );

    return this.refreshInFlight$;
  }

  private handleAuthSuccess(response: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, response.accessToken);
    localStorage.setItem(this.REFRESH_KEY, response.refreshToken);
    localStorage.setItem(this.USER_KEY, JSON.stringify(response.user));
    this.currentUserSignal.set(response.user);
  }

  private getStoredUser(): User | null {
    const data = localStorage.getItem(this.USER_KEY);
    if (!data) return null;
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }
}
