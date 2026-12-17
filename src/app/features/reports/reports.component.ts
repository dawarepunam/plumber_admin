import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 22px;">📈</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Financial & Operations Reports</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">PostgreSQL verified payments, bookings, jobs & plumber earnings summary.</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="loadReports()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
          <button (click)="exportCsv()" [disabled]="!jobs().length" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">📥 Export CSV</button>
        </div>
      </div>

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="loadReports()" style="padding: 5px 12px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Retry</button>
        </div>
      }

      <!-- Clickable KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 18px;">
        <div (click)="filterType.set('ALL')" [style.border-color]="filterType() === 'ALL' ? '#0284c7' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL JOBS (BOOKINGS: {{ bookingsCount() }})</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ loading() ? '—' : jobs().length }}</div>
        </div>
        <div (click)="filterType.set('COMPLETED')" [style.border-color]="filterType() === 'COMPLETED' ? '#16a34a' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">COMPLETED JOBS</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">{{ loading() ? '—' : completedCount() }}</div>
        </div>
        <div (click)="filterType.set('ACTIVE')" [style.border-color]="filterType() === 'ACTIVE' ? '#d97706' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">ACTIVE JOBS</div>
          <div style="font-size: 24px; font-weight: 800; color: #d97706; margin-top: 4px;">{{ loading() ? '—' : activeCount() }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">VERIFIED PAID REVENUE</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">
            {{ loading() ? '—' : (verifiedPaymentsTotal() === null ? 'Unavailable' : ('₹' + (verifiedPaymentsTotal() | number:'1.2-2'))) }}
          </div>
        </div>
      </div>

      <!-- Search -->
      <div style="background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search report by job #, plumber, or service..." style="width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        @if (loading()) {
          <div style="padding: 36px; text-align: center; color: #64748b; font-weight: 600;">Loading reports from PostgreSQL...</div>
        } @else {
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Job #</th>
                <th style="padding: 12px 16px;">Service</th>
                <th style="padding: 12px 16px;">Plumber</th>
                <th style="padding: 12px 16px;">Agreed / Billed</th>
                <th style="padding: 12px 16px;">Status</th>
              </tr>
            </thead>
            <tbody>
              @for (j of filtered(); track j.id) {
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 12px 16px; font-weight: 700; color: #0284c7;">{{ j.jobNumber }}</td>
                  <td style="padding: 12px 16px;">{{ j.serviceName }}</td>
                  <td style="padding: 12px 16px; font-weight: 600;">{{ j.plumberName }}</td>
                  <td style="padding: 12px 16px; font-weight: 800; color: #16a34a;">
                    {{ j.amount === null ? '—' : ('₹' + (j.amount | number:'1.2-2')) }}
                  </td>
                  <td style="padding: 12px 16px;">
                    <span [style.background]="j.status === 'COMPLETED' ? '#dcfce7' : '#fef3c7'" [style.color]="j.status === 'COMPLETED' ? '#15803d' : '#b45309'" style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">{{ j.status }}</span>
                  </td>
                </tr>
              }
              @if (!filtered().length) {
                <tr><td colspan="5" style="padding: 28px; text-align: center; color: #64748b;">No job/revenue records found in PostgreSQL.</td></tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class ReportsComponent implements OnInit {
  searchQuery = signal('');
  filterType = signal<'ALL' | 'COMPLETED' | 'ACTIVE'>('ALL');
  loading = signal(true);
  errorMsg = signal('');
  jobs = signal<any[]>([]);
  bookingsCount = signal<number>(0);
  verifiedPaymentsTotal = signal<number | null>(null);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadReports();
  }

  loadReports() {
    this.loading.set(true);
    this.errorMsg.set('');

    let hadError = false;
    forkJoin({
      jobs: this.api.getJobs().pipe(catchError(() => { hadError = true; return of(null); })),
      bookings: this.api.getBookings({}).pipe(catchError(() => { hadError = true; return of(null); })),
      payments: this.api.getPayments().pipe(catchError(() => { hadError = true; return of(null); })),
      finance: this.api.getFinanceAndEarningsSummary().pipe(catchError(() => of(null))),
    }).subscribe(({ jobs, bookings, payments }) => {
      if (hadError) {
        this.errorMsg.set('Some report datasets could not be fetched from backend.');
      }
      this.bookingsCount.set(Array.isArray(bookings) ? bookings.length : 0);
      if (Array.isArray(payments)) {
        const paid = payments
          .filter((p) => p.status === 'PAID')
          .reduce((s, p) => s + Number(p.amount || 0), 0);
        this.verifiedPaymentsTotal.set(paid);
      } else {
        this.verifiedPaymentsTotal.set(null);
      }

      const mapped = (Array.isArray(jobs) ? jobs : []).map((j) => {
        const rawAmt = j.earning?.agreedAmount ?? j.booking?.estimatedCost ?? j.booking?.totalAmount ?? null;
        return {
          id: j.id,
          jobNumber: j.jobNumber || j.id,
          serviceName: j.booking?.service?.name || 'Plumbing Service',
          plumberName: j.plumber?.fullName || 'Unassigned',
          amount: rawAmt !== null && rawAmt !== undefined ? Number(rawAmt) : null,
          status: j.status,
        };
      });
      this.jobs.set(mapped);
      this.loading.set(false);
    });
  }

  completedCount = computed(() => this.jobs().filter((j) => j.status === 'COMPLETED' || j.status === 'CLOSED').length);
  activeCount = computed(() => this.jobs().filter((j) => j.status !== 'COMPLETED' && j.status !== 'CLOSED' && j.status !== 'CANCELLED').length);

  filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const ft = this.filterType();
    return this.jobs().filter((j) => {
      if (ft === 'COMPLETED' && j.status !== 'COMPLETED' && j.status !== 'CLOSED') return false;
      if (ft === 'ACTIVE' && (j.status === 'COMPLETED' || j.status === 'CLOSED' || j.status === 'CANCELLED')) return false;
      if (!q) return true;
      return (
        j.jobNumber.toLowerCase().includes(q) ||
        j.serviceName.toLowerCase().includes(q) ||
        j.plumberName.toLowerCase().includes(q)
      );
    });
  });

  exportCsv() {
    const rows = [
      ['Job #', 'Service', 'Plumber', 'Amount', 'Status'],
      ...this.filtered().map((j) => [j.jobNumber, j.serviceName, j.plumberName, j.amount ?? '', j.status]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'operations-report.csv';
    a.click();
  }
}
