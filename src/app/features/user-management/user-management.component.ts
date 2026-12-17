import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

export interface SystemUserRow {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  createdAt: string;
}

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 22px;">👤</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">User Management & Roles</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">PostgreSQL system users, roles, and account statuses.</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="loadUsers()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
          <button (click)="openAddModal()" style="padding: 9px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">+ Add User</button>
        </div>
      </div>

      @if (successMsg()) {
        <div style="background: #dcfce7; color: #15803d; padding: 12px 16px; border-radius: 10px; font-weight: 700; margin-bottom: 16px;">
          ✅ {{ successMsg() }}
        </div>
      }

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="errorMsg.set('')" style="padding: 4px 10px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Dismiss</button>
        </div>
      }

      <!-- Clickable KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 18px;">
        <div (click)="roleFilter.set('ALL')" [style.border-color]="roleFilter() === 'ALL' ? '#0284c7' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL USERS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ users().length }}</div>
        </div>
        <div (click)="roleFilter.set('ACTIVE')" [style.border-color]="roleFilter() === 'ACTIVE' ? '#16a34a' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">ACTIVE ACCOUNTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">{{ activeCount() }}</div>
        </div>
        <div (click)="roleFilter.set('ADMIN')" [style.border-color]="roleFilter() === 'ADMIN' ? '#0284c7' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">ADMINS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">{{ adminCount() }}</div>
        </div>
      </div>

      <!-- Search -->
      <div style="background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search user by name, email, phone, or role..." style="width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        @if (loading()) {
          <div style="padding: 36px; text-align: center; color: #64748b; font-weight: 600;">Loading system users from PostgreSQL...</div>
        } @else {
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Name</th>
                <th style="padding: 12px 16px;">Email</th>
                <th style="padding: 12px 16px;">Phone</th>
                <th style="padding: 12px 16px;">Role</th>
                <th style="padding: 12px 16px;">Status</th>
                <th style="padding: 12px 16px;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (u of filtered(); track u.id) {
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">{{ u.name }}</td>
                  <td style="padding: 12px 16px; color: #475569;">{{ u.email }}</td>
                  <td style="padding: 12px 16px; color: #475569;">{{ u.phone }}</td>
                  <td style="padding: 12px 16px;">
                    <select [ngModel]="u.role" (ngModelChange)="changeRole(u, $event)" [disabled]="saving()" style="padding: 4px 8px; border-radius: 6px; border: 1px solid #cbd5e1; font-size: 12px; font-weight: 700; color: #1d4ed8; background: #eff6ff;">
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      <option value="ADMIN">ADMIN</option>
                      <option value="DISPATCHER">DISPATCHER</option>
                      <option value="SUPERVISOR">SUPERVISOR</option>
                      <option value="PLUMBER">PLUMBER</option>
                      <option value="CUSTOMER">CUSTOMER</option>
                    </select>
                  </td>
                  <td style="padding: 12px 16px;">
                    <span [style.background]="u.status === 'ACTIVE' ? '#dcfce7' : '#fee2e2'" [style.color]="u.status === 'ACTIVE' ? '#15803d' : '#b91c1c'" style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">{{ u.status }}</span>
                  </td>
                  <td style="padding: 12px 16px; display: flex; gap: 8px;">
                    <button (click)="viewUser.set(u)" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; font-size: 12px; font-weight: 600; cursor: pointer;">View</button>
                    <button (click)="toggleStatus(u)" [disabled]="saving()" style="padding: 5px 10px; border-radius: 6px; border: none; background: #0f172a; color: #fff; font-size: 12px; font-weight: 600; cursor: pointer;">
                      {{ u.status === 'ACTIVE' ? 'Deactivate' : 'Activate' }}
                    </button>
                  </td>
                </tr>
              }
              @if (!filtered().length) {
                <tr><td colspan="6" style="padding: 28px; text-align: center; color: #64748b;">No user accounts found.</td></tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- View Modal -->
      @if (viewUser(); as vu) {
        <div (click)="viewUser.set(null)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 400px; max-width: 92vw;">
            <h3 style="margin: 0 0 12px; font-size: 18px;">👤 {{ vu.name }}</h3>
            <p style="margin: 6px 0; font-size: 13px;"><strong>Email:</strong> {{ vu.email }}</p>
            <p style="margin: 6px 0; font-size: 13px;"><strong>Phone:</strong> {{ vu.phone }}</p>
            <p style="margin: 6px 0; font-size: 13px;"><strong>Role:</strong> {{ vu.role }}</p>
            <p style="margin: 6px 0; font-size: 13px;"><strong>Status:</strong> {{ vu.status }}</p>
            <p style="margin: 6px 0 16px; font-size: 13px;"><strong>Created:</strong> {{ vu.createdAt }}</p>
            <button (click)="viewUser.set(null)" style="padding: 8px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">Close</button>
          </div>
        </div>
      }

      <!-- Add User Modal -->
      @if (showAddModal()) {
        <div (click)="showAddModal.set(false)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 420px; max-width: 92vw;">
            <h3 style="margin: 0 0 14px; font-size: 18px;">👤 Add System User</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px;">
              <input [(ngModel)]="newUser.firstName" placeholder="First Name *" style="padding: 9px; border: 1px solid #cbd5e1; border-radius: 8px;" />
              <input [(ngModel)]="newUser.lastName" placeholder="Last Name *" style="padding: 9px; border: 1px solid #cbd5e1; border-radius: 8px;" />
            </div>
            <input [(ngModel)]="newUser.email" type="email" placeholder="Email Address *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newUser.phone" placeholder="Phone Number" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newUser.password" type="password" placeholder="Password (min 6 chars) *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <select [(ngModel)]="newUser.role" style="width: 100%; padding: 9px; margin-bottom: 16px; border: 1px solid #cbd5e1; border-radius: 8px;">
              <option value="ADMIN">ADMIN</option>
              <option value="DISPATCHER">DISPATCHER</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="SUPERVISOR">SUPERVISOR</option>
            </select>
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button (click)="showAddModal.set(false)" style="padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer;">Cancel</button>
              <button (click)="saveUser()" [disabled]="saving()" style="padding: 8px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">
                {{ saving() ? 'Saving...' : 'Create User' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class UserManagementComponent implements OnInit {
  searchQuery = signal('');
  roleFilter = signal<'ALL' | 'ACTIVE' | 'ADMIN'>('ALL');
  viewUser = signal<SystemUserRow | null>(null);
  showAddModal = signal(false);
  loading = signal(true);
  saving = signal(false);
  errorMsg = signal('');
  successMsg = signal('');
  users = signal<SystemUserRow[]>([]);

  newUser = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    role: 'ADMIN',
  };

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.loading.set(true);
    this.errorMsg.set('');
    this.api.getSystemUsers().subscribe({
      next: (rows: any[]) => {
        const mapped: SystemUserRow[] = (Array.isArray(rows) ? rows : []).map((u) => ({
          id: u.id,
          firstName: u.firstName || '',
          lastName: u.lastName || '',
          name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || 'User',
          email: u.email || '—',
          phone: u.phone || '—',
          role: u.role || 'USER',
          status: u.status || 'ACTIVE',
          createdAt: u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—',
        }));
        this.users.set(mapped);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load system users.');
        this.users.set([]);
        this.loading.set(false);
      },
    });
  }

  activeCount = computed(() => this.users().filter((u) => u.status === 'ACTIVE').length);
  adminCount = computed(() => this.users().filter((u) => u.role === 'SUPER_ADMIN' || u.role === 'ADMIN').length);

  filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const rf = this.roleFilter();
    return this.users().filter((u) => {
      if (rf === 'ACTIVE' && u.status !== 'ACTIVE') return false;
      if (rf === 'ADMIN' && u.role !== 'SUPER_ADMIN' && u.role !== 'ADMIN') return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  });

  openAddModal() {
    this.errorMsg.set('');
    this.showAddModal.set(true);
  }

  saveUser() {
    if (!this.newUser.firstName.trim() || !this.newUser.lastName.trim() || !this.newUser.email.trim() || this.newUser.password.length < 6) {
      this.errorMsg.set('First name, last name, valid email, and password (min 6 chars) are required.');
      return;
    }
    this.saving.set(true);
    this.errorMsg.set('');
    this.api.createSystemUser({
      firstName: this.newUser.firstName.trim(),
      lastName: this.newUser.lastName.trim(),
      email: this.newUser.email.trim(),
      phone: this.newUser.phone.trim() || undefined,
      password: this.newUser.password,
      role: this.newUser.role,
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.showAddModal.set(false);
        this.newUser = { firstName: '', lastName: '', email: '', phone: '', password: '', role: 'ADMIN' };
        this.successMsg.set('System user created in PostgreSQL.');
        this.loadUsers();
        setTimeout(() => this.successMsg.set(''), 3000);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to create user.');
      },
    });
  }

  toggleStatus(u: SystemUserRow) {
    const nextStatus = u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.saving.set(true);
    this.errorMsg.set('');
    this.api.updateSystemUserStatus(u.id, nextStatus).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMsg.set(`User ${u.email} marked as ${nextStatus}.`);
        this.loadUsers();
        setTimeout(() => this.successMsg.set(''), 3000);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to update user status.');
      },
    });
  }

  changeRole(u: SystemUserRow, nextRole: string) {
    if (nextRole === u.role) return;
    this.saving.set(true);
    this.errorMsg.set('');
    this.api.updateSystemUserRole(u.id, nextRole).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMsg.set(`User ${u.email} role updated to ${nextRole}.`);
        this.loadUsers();
        setTimeout(() => this.successMsg.set(''), 3000);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to update user role.');
        this.loadUsers();
      },
    });
  }
}
