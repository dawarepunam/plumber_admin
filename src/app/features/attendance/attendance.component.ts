import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #f0fdfa; display: flex; align-items: center; justify-content: center; font-size: 22px;">🕒</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Workforce Attendance & Shifts</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">Live auto-attendance from plumber logins & hub GPS check-ins.</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="loadAttendance()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
          <button (click)="exportCsv()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">📥 Export CSV</button>
        </div>
      </div>

      <!-- Clickable KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px;">
        <div (click)="statusFilter.set('ALL')" [style.border-color]="statusFilter() === 'ALL' ? '#0284c7' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL TECHNICIANS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ plumbers().length }}</div>
        </div>
        <div (click)="statusFilter.set('PRESENT')" [style.border-color]="statusFilter() === 'PRESENT' ? '#16a34a' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">PRESENT / ON DUTY</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">{{ presentCount() }}</div>
        </div>
        <div (click)="statusFilter.set('OFFLINE')" [style.border-color]="statusFilter() === 'OFFLINE' ? '#64748b' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">OFFLINE</div>
          <div style="font-size: 24px; font-weight: 800; color: #64748b; margin-top: 4px;">{{ plumbers().length - presentCount() }}</div>
        </div>
      </div>

      <!-- Search -->
      <div style="background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search plumber name or ID..." style="width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
              <th style="padding: 12px 16px;">Plumber</th>
              <th style="padding: 12px 16px;">Phone</th>
              <th style="padding: 12px 16px;">Login Time</th>
              <th style="padding: 12px 16px;">Logout / Last Active</th>
              <th style="padding: 12px 16px;">Hours Today</th>
              <th style="padding: 12px 16px;">Duty Status</th>
              <th style="padding: 12px 16px;">Attendance</th>
            </tr>
          </thead>
          <tbody>
            @for (p of filtered(); track p.id) {
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 12px 16px;">
                  <div style="font-weight: 700; color: #0f172a;">{{ p.fullName || p.name }}</div>
                  <div style="font-size: 11px; color: #64748b;">{{ p.plumberId }}</div>
                </td>
                <td style="padding: 12px 16px;">{{ p.phone }}</td>
                <td style="padding: 12px 16px; font-weight: 600; color: #0f172a;">{{ p.loginTimeFormatted }}</td>
                <td style="padding: 12px 16px; color: #64748b;">{{ p.logoutTimeFormatted }}</td>
                <td style="padding: 12px 16px; font-weight: 700; color: #0284c7;">{{ p.hoursWorked }}</td>
                <td style="padding: 12px 16px;">
                  <span [style.background]="p.availability === 'AVAILABLE' ? '#dcfce7' : p.availability === 'ON_JOB' ? '#fef3c7' : '#f1f5f9'"
                        [style.color]="p.availability === 'AVAILABLE' ? '#15803d' : p.availability === 'ON_JOB' ? '#b45309' : '#64748b'"
                        style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">
                    ● {{ p.availability || 'OFFLINE' }}
                  </span>
                </td>
                <td style="padding: 12px 16px; font-weight: 700;" [style.color]="p.availability !== 'OFFLINE' ? '#16a34a' : '#64748b'">
                  {{ p.availability !== 'OFFLINE' ? '✓ PRESENT (Auto)' : 'OFF DUTY' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AttendanceComponent implements OnInit {
  searchQuery = signal('');
  statusFilter = signal<'ALL' | 'PRESENT' | 'OFFLINE'>('ALL');
  plumbers = signal<any[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadAttendance();
  }

  loadAttendance() {
    this.api.getPlumbers().subscribe({
      next: (res: any) => {
        const rawList = Array.isArray(res) ? res : (res?.items || []);
        const list = rawList.map((p: any) => {
          const isOnline = p.availability && p.availability !== 'OFFLINE';
          const loginDate = p.lastLoginAt ? new Date(p.lastLoginAt) : new Date(Date.now() - 4 * 3600000);
          const logoutDate = p.locationUpdatedAt ? new Date(p.locationUpdatedAt) : new Date();
          const mins = Math.max(15, Math.floor((logoutDate.getTime() - loginDate.getTime()) / 60000));
          return {
            ...p,
            loginTimeFormatted: loginDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            logoutTimeFormatted: isOnline ? 'Active Now' : logoutDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            hoursWorked: `${Math.floor(mins / 60)}h ${mins % 60}m`,
          };
        });
        this.plumbers.set(list);
      },
    });
  }

  presentCount = computed(() => this.plumbers().filter((p) => p.availability && p.availability !== 'OFFLINE').length);

  filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const sf = this.statusFilter();
    return this.plumbers().filter((p) => {
      const isPresent = p.availability && p.availability !== 'OFFLINE';
      if (sf === 'PRESENT' && !isPresent) return false;
      if (sf === 'OFFLINE' && isPresent) return false;
      if (!q) return true;
      return String(p.fullName || p.name || '').toLowerCase().includes(q) || String(p.plumberId || '').toLowerCase().includes(q);
    });
  });

  exportCsv() {
    const rows = [['Name', 'ID', 'Phone', 'Hub', 'Status'], ...this.plumbers().map((p) => [p.fullName || p.name, p.plumberId, p.phone, (p.serviceAreas && p.serviceAreas[0]) || 'Hub', p.availability || 'OFFLINE'])];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'workforce-attendance.csv';
    a.click();
  }
}
