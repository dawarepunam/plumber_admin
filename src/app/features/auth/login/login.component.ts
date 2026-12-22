import { Component, NgZone, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

interface GoogleIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string; select_by?: string }) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    ux_mode?: 'popup' | 'redirect';
  }) => void;
  prompt: (
    momentListener?: (notification: {
      isNotDisplayed: () => boolean;
      isSkippedMoment: () => boolean;
      isDismissedMoment: () => boolean;
      getDismissedReason?: () => string;
      getNotDisplayedReason?: () => string;
      getSkippedReason?: () => string;
    }) => void,
  ) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
  cancel?: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleIdApi;
      };
    };
  }
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnDestroy {
  loginForm: FormGroup;
  showPassword = signal(false);
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  private gsiInitializedClientId: string | null = null;
  private hiddenGoogleButtonHost: HTMLElement | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private ngZone: NgZone,
  ) {
    this.loginForm = this.fb.group({
      email: ['admin@plumbing.com', [Validators.required, Validators.email]],
      password: ['Admin@123456', [Validators.required, Validators.minLength(6)]],
      rememberMe: [true],
    });
  }

  ngOnDestroy(): void {
    this.removeHiddenGoogleButtonHost();
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((val) => !val);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.loginForm.value;

    this.authService.login({ email, password }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.error?.message || 'Authentication failed. Please verify admin credentials.'
        );
      },
    });
  }

  async handleGoogleSignIn(): Promise<void> {
    const clientId = (environment.googleClientId || '').trim();
    if (!clientId || clientId.startsWith('your-')) {
      this.errorMessage.set('Google OAuth Client ID is not configured for Admin Web.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    try {
      const gsi = await this.ensureGoogleIdentityLoaded();
      if (this.gsiInitializedClientId !== clientId) {
        gsi.initialize({
          client_id: clientId,
          callback: (response) => {
            this.ngZone.run(() => this.onGoogleCredentialResponse(response));
          },
          auto_select: false,
          cancel_on_tap_outside: true,
          ux_mode: 'popup',
        });
        this.gsiInitializedClientId = clientId;
      }

      gsi.prompt((notification) => {
        this.ngZone.run(() => {
          if (notification.isDismissedMoment()) {
            const reason = notification.getDismissedReason?.();
            if (reason !== 'credential_returned') {
              this.isLoading.set(false);
              this.errorMessage.set('Google Sign-In was cancelled.');
            }
            return;
          }

          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            const triggered = this.triggerHiddenGoogleButton(gsi);
            if (!triggered) {
              this.isLoading.set(false);
              this.errorMessage.set(
                'Google Sign-In popup could not be opened. Allow popups/third-party sign-in or verify this origin in Google Cloud Console.',
              );
            }
          }
        });
      });
    } catch (err: any) {
      this.isLoading.set(false);
      this.errorMessage.set(
        err?.message || 'Unable to load Google Sign-In. Check your internet connection and try again.',
      );
    }
  }

  private onGoogleCredentialResponse(response: { credential?: string }): void {
    const idToken = response?.credential?.trim();
    if (!idToken) {
      this.isLoading.set(false);
      this.errorMessage.set('Google Sign-In did not return a valid ID token.');
      return;
    }

    this.authService.loginWithGoogle(idToken).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading.set(false);
        if (err?.status === 0) {
          this.errorMessage.set('Cannot reach backend server. Check your network connection and try again.');
          return;
        }
        const serverMsg = err?.error?.message;
        this.errorMessage.set(
          (Array.isArray(serverMsg) ? serverMsg.join(', ') : serverMsg) ||
            'Google authentication failed or this account is not authorized for Admin access.',
        );
      },
    });
  }

  private triggerHiddenGoogleButton(gsi: GoogleIdApi): boolean {
    try {
      if (typeof document === 'undefined' || !gsi) return false;
      this.removeHiddenGoogleButtonHost();
      const host = document.createElement('div');
      host.style.position = 'fixed';
      host.style.left = '-9999px';
      host.style.top = '-9999px';
      host.style.opacity = '0';
      host.style.pointerEvents = 'none';
      document.body.appendChild(host);
      this.hiddenGoogleButtonHost = host;

      gsi.renderButton(host, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
      });

      const clickable = host.querySelector<HTMLElement>('[role="button"], div[tabindex="0"], button');
      if (!clickable) return false;
      clickable.click();
      return true;
    } catch {
      return false;
    }
  }

  private removeHiddenGoogleButtonHost(): void {
    if (this.hiddenGoogleButtonHost?.parentNode) {
      this.hiddenGoogleButtonHost.parentNode.removeChild(this.hiddenGoogleButtonHost);
    }
    this.hiddenGoogleButtonHost = null;
  }

  private ensureGoogleIdentityLoaded(): Promise<GoogleIdApi> {
    const existing = window.google?.accounts?.id;
    if (existing) {
      return Promise.resolve(existing);
    }
    if (typeof document === 'undefined') {
      return Promise.reject(new Error('Google Sign-In is only supported in a browser.'));
    }

    return new Promise((resolve, reject) => {
      const waitForGlobal = (attemptsLeft: number) => {
        const loaded = window.google?.accounts?.id;
        if (loaded) {
          resolve(loaded);
          return;
        }
        if (attemptsLeft <= 0) {
          reject(new Error('Google Identity Services failed to initialize. Check your internet connection.'));
          return;
        }
        setTimeout(() => waitForGlobal(attemptsLeft - 1), 100);
      };

      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src*="accounts.google.com/gsi/client"]',
      );
      if (existingScript) {
        waitForGlobal(40);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => waitForGlobal(20);
      script.onerror = () =>
        reject(new Error('Could not load Google Sign-In script. Check network or ad-blocker settings.'));
      document.head.appendChild(script);
    });
  }
}
