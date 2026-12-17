import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="profile-container">
      <div class="profile-header">
        <h2>My Admin Profile</h2>
        <p class="subtitle">Manage administrative profile, system credentials, and activity logs</p>
      </div>

      @if (successMessage()) {
        <div class="alert alert-success">{{ successMessage() }}</div>
      }
      @if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      }

      <div class="profile-grid">
        <!-- Profile Card -->
        <div class="card profile-info-card">
          <div class="avatar-section">
            <img [src]="profile()?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'" alt="Avatar" class="avatar-lg" />
            <div class="profile-meta">
              <h3>{{ profile()?.firstName }} {{ profile()?.lastName }}</h3>
              <span class="badge badge-admin">{{ profile()?.role }}</span>
              <span class="badge badge-active">ACTIVE ACCOUNT</span>
            </div>
          </div>

          <div class="info-list">
            <div class="info-item">
              <span class="label">Admin ID:</span>
              <span class="value"><code>{{ profile()?.id }}</code></span>
            </div>
            <div class="info-item">
              <span class="label">Email:</span>
              <span class="value">{{ profile()?.email }}</span>
            </div>
            <div class="info-item">
              <span class="label">Phone:</span>
              <span class="value">{{ profile()?.phone || '+91 98230 12345' }}</span>
            </div>
            <div class="info-item">
              <span class="label">Role / Designation:</span>
              <span class="value">{{ profile()?.role || 'SUPER_ADMIN' }}</span>
            </div>
            <div class="info-item">
              <span class="label">Account Created:</span>
              <span class="value">{{ profile()?.createdAt | date:'mediumDate' }}</span>
            </div>
            <div class="info-item">
              <span class="label">Last Login:</span>
              <span class="value">Today, {{ profile()?.lastLoginAt | date:'shortTime' }}</span>
            </div>
          </div>
        </div>

        <!-- Edit Profile & Password Tabs -->
        <div class="card profile-form-card">
          <div class="tab-headers">
            <button class="tab-btn" [class.active]="activeTab() === 'edit'" (click)="activeTab.set('edit')">Edit Profile</button>
            <button class="tab-btn" [class.active]="activeTab() === 'password'" (click)="activeTab.set('password')">Change Password</button>
            <button class="tab-btn" [class.active]="activeTab() === 'hub'" (click)="activeTab.set('hub')">Dispatch Hub</button>
            <button class="tab-btn" [class.active]="activeTab() === 'activity'" (click)="activeTab.set('activity')">Login History</button>
          </div>

          @if (activeTab() === 'edit') {
            <form (ngSubmit)="saveProfile()" class="form-body">
              <div class="form-row">
                <div class="form-group">
                  <label>First Name</label>
                  <input type="text" [(ngModel)]="editForm.firstName" name="firstName" required />
                </div>
                <div class="form-group">
                  <label>Last Name</label>
                  <input type="text" [(ngModel)]="editForm.lastName" name="lastName" required />
                </div>
              </div>

              <div class="form-group">
                <label>Mobile Number</label>
                <input type="text" [(ngModel)]="editForm.phone" name="phone" placeholder="+91 98230 12345" />
              </div>

              <div class="form-group">
                <label>Profile Photo</label>
                <div style="display: flex; gap: 12px; align-items: center;">
                  <img [src]="editForm.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'" alt="Preview" style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover; border: 1px solid #cbd5e1;" />
                  <label style="padding: 9px 14px; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 8px; font-size: 13px; font-weight: 700; cursor: pointer;">
                    📷 Upload Profile Photo
                    <input type="file" accept="image/*" (change)="onAvatarFileSelected($event)" style="display: none;" />
                  </label>
                </div>
              </div>

              <div class="form-actions">
                <button type="submit" class="btn btn-primary" [disabled]="isSaving()">
                  {{ isSaving() ? 'Saving...' : 'Save Profile Changes' }}
                </button>
              </div>
            </form>
          }

          @if (activeTab() === 'hub') {
            <form (ngSubmit)="saveHubSettings()" class="form-body">
              <div class="form-group">
                <label>Central Dispatch Hub Name</label>
                <input type="text" [(ngModel)]="hubForm.hubName" name="hubName" required />
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Return-to-Hub Radius (km)</label>
                  <input type="number" step="0.5" [(ngModel)]="hubForm.returnRadiusKm" name="returnRadiusKm" required />
                </div>
                <div class="form-group">
                  <label>Support Helpline</label>
                  <input type="text" [(ngModel)]="hubForm.helpline" name="helpline" />
                </div>
              </div>
              <div class="form-group">
                <label>Company GSTIN</label>
                <input type="text" [(ngModel)]="hubForm.gstin" name="gstin" />
              </div>
              <div class="form-actions">
                <button type="submit" class="btn btn-primary">Save Hub Settings</button>
              </div>
            </form>
          }

          @if (activeTab() === 'password') {
            <form (ngSubmit)="changePassword()" class="form-body">
              <div class="form-group">
                <label>Current Password</label>
                <input type="password" [(ngModel)]="passwordForm.currentPassword" name="currentPassword" required />
              </div>
              <div class="form-group">
                <label>New Password</label>
                <input type="password" [(ngModel)]="passwordForm.newPassword" name="newPassword" required minlength="6" />
              </div>
              <div class="form-group">
                <label>Confirm New Password</label>
                <input type="password" [(ngModel)]="passwordForm.confirmPassword" name="confirmPassword" required />
              </div>

              <div class="form-actions">
                <button type="submit" class="btn btn-primary" [disabled]="isSaving()">
                  {{ isSaving() ? 'Updating...' : 'Update Password' }}
                </button>
              </div>
            </form>
          }

          @if (activeTab() === 'activity') {
            <div class="activity-timeline">
              <div class="activity-row">
                <div class="dot active"></div>
                <div class="activity-content">
                  <strong>Current Admin Session</strong>
                  <span>Logged in from 127.0.0.1 • Chrome on Windows</span>
                  <small>Active Now</small>
                </div>
              </div>
              <div class="activity-row">
                <div class="dot"></div>
                <div class="activity-content">
                  <strong>System Dashboard Access</strong>
                  <span>Operational check completed</span>
                  <small>15 mins ago</small>
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-container {
      padding: 1.5rem;
      max-width: 1200px;
      margin: 0 auto;

      .profile-header {
        margin-bottom: 1.5rem;
        h2 { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin: 0; }
        .subtitle { font-size: 0.875rem; color: #64748b; margin-top: 0.25rem; }
      }

      .alert {
        padding: 0.75rem 1rem;
        border-radius: 8px;
        margin-bottom: 1.25rem;
        font-size: 0.875rem;
        &.alert-success { background: #dcfce7; color: #166534; border: 1px solid #86efac; }
        &.alert-danger { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
      }

      .profile-grid {
        display: grid;
        grid-template-columns: 360px 1fr;
        gap: 1.5rem;

        @media (max-width: 900px) {
          grid-template-columns: 1fr;
        }

        .card {
          background: #ffffff;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          padding: 1.5rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.05);
        }

        .profile-info-card {
          .avatar-section {
            display: flex;
            align-items: center;
            gap: 1.25rem;
            padding-bottom: 1.5rem;
            border-bottom: 1px solid #e2e8f0;

            .avatar-lg {
              width: 72px;
              height: 72px;
              border-radius: 50%;
              object-fit: cover;
              border: 3px solid #0284c7;
            }

            .profile-meta {
              h3 { margin: 0 0 0.4rem 0; font-size: 1.15rem; color: #0f172a; }
              display: flex;
              flex-direction: column;
              align-items: flex-start;
              gap: 0.35rem;

              .badge {
                font-size: 0.6875rem;
                font-weight: 700;
                padding: 0.2rem 0.5rem;
                border-radius: 4px;
                &.badge-admin { background: #e0f2fe; color: #0369a1; }
                &.badge-active { background: #dcfce7; color: #15803d; }
              }
            }
          }

          .info-list {
            margin-top: 1.25rem;
            display: flex;
            flex-direction: column;
            gap: 0.875rem;

            .info-item {
              display: flex;
              justify-content: space-between;
              font-size: 0.84rem;

              .label { color: #64748b; font-weight: 500; }
              .value { color: #1e293b; font-weight: 600; }
            }
          }
        }

        .profile-form-card {
          .tab-headers {
            display: flex;
            gap: 0.5rem;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 0.75rem;
            margin-bottom: 1.5rem;

            .tab-btn {
              background: none;
              border: none;
              padding: 0.5rem 1rem;
              font-size: 0.875rem;
              font-weight: 600;
              color: #64748b;
              border-radius: 6px;
              cursor: pointer;

              &.active {
                background: #0f172a;
                color: #ffffff;
              }
            }
          }

          .form-body {
            display: flex;
            flex-direction: column;
            gap: 1.25rem;

            .form-row {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 1rem;
            }

            .form-group {
              display: flex;
              flex-direction: column;
              gap: 0.35rem;

              label { font-size: 0.8125rem; font-weight: 600; color: #475569; }
              input {
                padding: 0.625rem 0.875rem;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                font-size: 0.875rem;
                &:focus { outline: none; border-color: #0284c7; }
              }
            }

            .form-actions {
              margin-top: 0.5rem;
              .btn {
                padding: 0.625rem 1.5rem;
                border: none;
                border-radius: 8px;
                font-weight: 600;
                cursor: pointer;
                &.btn-primary {
                  background: linear-gradient(135deg, #0284c7 0%, #2563eb 100%);
                  color: #ffffff;
                }
              }
            }
          }

          .activity-timeline {
            display: flex;
            flex-direction: column;
            gap: 1rem;

            .activity-row {
              display: flex;
              gap: 1rem;
              padding: 0.75rem;
              background: #f8fafc;
              border-radius: 8px;

              .dot {
                width: 10px;
                height: 10px;
                border-radius: 50%;
                background: #94a3b8;
                margin-top: 5px;
                &.active { background: #22c55e; box-shadow: 0 0 6px #22c55e; }
              }

              .activity-content {
                display: flex;
                flex-direction: column;
                font-size: 0.84rem;
                strong { color: #0f172a; }
                span { color: #64748b; }
                small { color: #94a3b8; margin-top: 0.25rem; }
              }
            }
          }
        }
      }
    }
  `]
})
export class AdminProfileComponent implements OnInit {
  profile = signal<any>(null);
  activeTab = signal<'edit' | 'password' | 'hub' | 'activity'>('edit');
  isSaving = signal(false);
  successMessage = signal('');
  errorMessage = signal('');

  editForm = {
    firstName: '',
    lastName: '',
    phone: '',
    avatarUrl: '',
  };

  passwordForm = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  };

  hubForm = {
    hubName: 'AquaPro Central Hub, Viman Nagar, Pune',
    returnRadiusKm: 2.0,
    helpline: '+91 1800-123-4567',
    gstin: '27AABCA1234D1Z5',
  };

  onAvatarFileSelected(event: any) {
    const file = event?.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 200;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        this.editForm.avatarUrl = canvas.toDataURL('image/jpeg', 0.7);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  saveHubSettings() {
    this.isSaving.set(true);
    this.successMessage.set('');
    this.errorMessage.set('');
    const payload = {
      hubName: this.hubForm.hubName,
      hubRadiusKm: Number(this.hubForm.returnRadiusKm) || 2.0,
      helpline: this.hubForm.helpline,
      gstin: this.hubForm.gstin,
    };
    this.apiService.updateSystemSettings(payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.successMessage.set('Dispatch Hub & Company settings saved to PostgreSQL!');
        setTimeout(() => this.successMessage.set(''), 3000);
      },
      error: (err: any) => {
        this.isSaving.set(false);
        this.errorMessage.set(err?.error?.message || 'Failed to save Dispatch Hub settings.');
      },
    });
  }

  constructor(
    private apiService: ApiService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadProfile();
    this.loadHubSettings();
  }

  loadHubSettings(): void {
    this.apiService.getSystemSettings().subscribe({
      next: (rows: any[]) => {
        if (!Array.isArray(rows)) return;
        const map = new Map(rows.map((r) => [r.key, r.value]));
        if (map.has('hubName')) this.hubForm.hubName = map.get('hubName') || this.hubForm.hubName;
        if (map.has('hubRadiusKm')) this.hubForm.returnRadiusKm = Number(map.get('hubRadiusKm')) || this.hubForm.returnRadiusKm;
        if (map.has('helpline')) this.hubForm.helpline = map.get('helpline') || this.hubForm.helpline;
        if (map.has('gstin')) this.hubForm.gstin = map.get('gstin') || this.hubForm.gstin;
      },
      error: () => {},
    });
  }

  loadProfile(): void {
    const user = this.authService.currentUser();
    this.apiService.getAdminProfile(user?.email).subscribe({
      next: (data: any) => {
        this.profile.set(data);
        this.authService.updateCurrentUser(data);
        this.editForm = {
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          phone: data.phone || '',
          avatarUrl: data.avatarUrl || '',
        };
      },
      error: () => {
        this.profile.set(user);
      }
    });
  }

  saveProfile(): void {
    this.isSaving.set(true);
    this.successMessage.set('');
    this.errorMessage.set('');

    const body = {
      id: this.profile()?.id,
      ...this.editForm,
    };

    this.apiService.updateAdminProfile(body).subscribe({
      next: (res: any) => {
        this.profile.set(res);
        this.authService.updateCurrentUser(res);
        this.isSaving.set(false);
        this.successMessage.set('Profile details updated successfully.');
      },
      error: (err: any) => {
        this.isSaving.set(false);
        this.errorMessage.set(err.error?.message || 'Failed to update profile.');
      }
    });
  }

  changePassword(): void {
    if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
      this.errorMessage.set('New passwords do not match.');
      return;
    }
    this.isSaving.set(true);
    this.successMessage.set('');
    this.errorMessage.set('');

    this.apiService.changeAdminPassword({
      id: this.profile()?.id,
      currentPassword: this.passwordForm.currentPassword,
      newPassword: this.passwordForm.newPassword,
    }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.successMessage.set('Password updated successfully.');
        this.passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
      },
      error: (err: any) => {
        this.isSaving.set(false);
        this.errorMessage.set(err.error?.message || 'Current password incorrect.');
      }
    });
  }
}