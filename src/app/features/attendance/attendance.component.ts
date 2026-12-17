import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

export interface AttendanceRow {
  id: string;
  plumberName: string;
  plumberId: string;
  phone: string;
  date: string;
  checkIn: string;
  checkOut: string;
  hoursWorked: string;
  status: string;
}

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 22px;">🕒</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Workforce Attendance & Shifts</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">PostgreSQL technician check-in, check-out & shift attendance records.</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="loadAttendance()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
          <button (click)="exportCsv()" [disabled]="!records().length" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">📥 Export CSV</button>
        </div>
      </div>

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="loadAttendance()" style="padding: 5px 12px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Retry</button>
        </div>
      }

      <!-- Clickable KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 18px;">
        <div (click)="statusFilter.set('ALL')" [style.border-color]="statusFilter() === 'ALL' ? '#0284c7' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL LOGGED SHIFTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ records().length }}</div>
        </div>
        <div (click)="statusFilter.set('PRESENT')" [style.border-color]="statusFilter() === 'PRESENT' ? '#16a34a' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">PRESENT</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">{{ presentCount() }}</div>
        </div>
        <div (click)="statusFilter.set('OTHER')" [style.border-color]="statusFilter() === 'OTHER' ? '#64748b' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">ABSENT / HALF-DAY / LEAVE</div>
          <div style="font-size: 24px; font-weight: 800; color: #64748b; margin-top: 4px;">{{ records().length - presentCount() }}</div>
        </div>
      </div>

      <!-- Search -->
      <div style="background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search plumber name, ID, or date..." style="width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        @if (loading()) {
          <div style="padding: 36px; text-align: center; color: #64748b; font-weight: 600;">Loading attendance logs from PostgreSQL...</div>
        } @else {
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Plumber</th>
                <th style="padding: 12px 16px;">Phone</th>
                <th style="padding: 12px 16px;">Date</th>
                <th style="padding: 12px 16px;">Check-In</th>
                <th style="padding: 12px 16px;">Check-Out</th>
                <th style="padding: 12px 16px;">Hours Worked</th>
                <th style="padding: 12px 16px;">Status</th>
              </tr>
            </thead>
            <tbody>
              @for (a of filtered(); track a.id) {
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 12px 16px;">
                    <div style="font-weight: 700; color: #0f172a;">{{ a.plumberName }}</div>
                    <div style="font-size: 11px; color: #64748b;">{{ a.plumberId }}</div>
                  </td>
                  <td style="padding: 12px 16px;">{{ a.phone }}</td>
                  <td style="padding: 12px 16px; color: #475569;">{{ a.date }}</td>
                  <td style="padding: 12px 16px; font-weight: 600; color: #0f172a;">{{ a.checkIn }}</td>
                  <td style="padding: 12px 16px; color: #64748b;">{{ a.checkOut }}</td>
                  <td style="padding: 12px 16px; font-weight: 700; color: #0284c7;">{{ a.hoursWorked }}</td>
                  <td style="padding: 12px 16px;">
                    <span [style.background]="a.status === 'PRESENT' ? '#dcfce7' : '#fef3c7'"
                          [style.color]="a.status === 'PRESENT' ? '#15803d' : '#b45309'"
                          style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">
                      {{ a.status }}
                    </span>
                  </td>
                </tr>
              }
              @if (!filtered().length) {
                <tr><td colspan="7" style="padding: 28px; text-align: center; color: #64748b;">No attendance records found in PostgreSQL.</td></tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class AttendanceComponent implements OnInit {
  searchQuery = signal('');
  statusFilter = signal<'ALL' | 'PRESENT' | 'OTHER'>('ALL');
  loading = signal(true);
  errorMsg = signal('');
  records = signal<AttendanceRow[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadAttendance();
  }

  loadAttendance() {
    this.loading.set(true);
    this.errorMsg.set('');
    this.api.getAttendances().subscribe({
      next: (rows: any[]) => {
        const mapped: AttendanceRow[] = (Array.isArray(rows) ? rows : []).map((att) => {
          const checkInDate = att.checkIn ? new Date(att.checkIn) : null;
          const checkOutDate = att.checkOut ? new Date(att.checkOut) : null;
          let hoursWorked = '—';
          if (checkInDate && checkOutDate && checkOutDate.getTime() >= checkInDate.getTime()) {
            const mins = Math.floor((checkOutDate.getTime() - checkInDate.getTime()) / 60000);
            hoursWorked = `${Math.floor(mins / 60)}h ${mins % 60}m`;
          }
          return {
            id: att.id,
            plumberName: att.plumber?.fullName || 'Plumber',
            plumberId: att.plumber?.plumberId || '—',
            phone: att.plumber?.phone || '—',
            date: att.date ? new Date(att.date).toLocaleDateString() : '—',
            checkIn: checkInDate ? checkInDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
            checkOut: checkOutDate ? checkOutDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
            hoursWorked,
            status: att.status || 'PRESENT',
          };
        });
        this.records.set(mapped);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load attendance records.');
        this.records.set([]);
        this.loading.set(false);
      },
    });
  }

  presentCount = computed(() => this.records().filter((r) => r.status === 'PRESENT').length);

  filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const sf = this.statusFilter();
    return this.records().filter((r) => {
      if (sf === 'PRESENT' && r.status !== 'PRESENT') return false;
      if (sf === 'OTHER' && r.status === 'PRESENT') return false;
      if (!q) return true;
      return (
        r.plumberName.toLowerCase().includes(q) ||
        r.plumberId.toLowerCase().includes(q) ||
        r.date.toLowerCase().includes(q)
      );
    });
  });

  exportCsv() {
    const rows = [
      ['Plumber', 'ID', 'Phone', 'Date', 'Check-In', 'Check-Out', 'Hours Worked', 'Status'],
      ...this.filtered().map((r) => [r.plumberName, r.plumberId, r.phone, r.date, r.checkIn, r.checkOut, r.hoursWorked, r.status]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'workforce-attendance.csv';
    a.click();
  }
}
