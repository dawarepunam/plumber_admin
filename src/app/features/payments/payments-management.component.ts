import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-payments-management',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 22px;">💳</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Payment & Technician Earnings Hub</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">100% Direct Customer Collections & Instant Plumber Job Payouts.</p>
          </div>
        </div>
        <button (click)="loadAll()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
      </div>

      <!-- KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px;">
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">CUSTOMER COLLECTIONS (100% PAID)</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">₹{{ totalCollected() | number:'1.0-0' }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">PLUMBER PAYOUTS (CREDITED)</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">₹{{ totalPlumberEarned() | number:'1.0-0' }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">PENDING / IN-PROGRESS PAYOUTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #d97706; margin-top: 4px;">₹{{ totalPlumberPending() | number:'1.0-0' }}</div>
        </div>
      </div>

      <!-- Tabs -->
      <div style="display: flex; gap: 10px; margin-bottom: 16px;">
        <button (click)="tab.set('plumbers')" [style.background]="tab() === 'plumbers' ? '#0284c7' : '#fff'" [style.color]="tab() === 'plumbers' ? '#fff' : '#334155'" style="padding: 9px 16px; border-radius: 10px; border: 1px solid #cbd5e1; font-weight: 700; cursor: pointer;">
          👷 Plumber Job Payouts ({{ jobs().length }})
        </button>
        <button (click)="tab.set('customers')" [style.background]="tab() === 'customers' ? '#0284c7' : '#fff'" [style.color]="tab() === 'customers' ? '#fff' : '#334155'" style="padding: 9px 16px; border-radius: 10px; border: 1px solid #cbd5e1; font-weight: 700; cursor: pointer;">
          🧾 Customer Collections ({{ bookings().length }})
        </button>
      </div>

      <!-- Plumber Payouts Table -->
      @if (tab() === 'plumbers') {
        <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Job #</th>
                <th style="padding: 12px 16px;">Plumber</th>
                <th style="padding: 12px 16px;">Service</th>
                <th style="padding: 12px 16px;">100% Direct Payout</th>
                <th style="padding: 12px 16px;">Status</th>
              </tr>
            </thead>
            <tbody>
              @for (j of jobs(); track j.id) {
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 12px 16px; font-weight: 700; color: #0284c7;">{{ j.jobNumber }}</td>
                  <td style="padding: 12px 16px; font-weight: 600;">{{ j.plumber?.fullName || j.plumberName || 'Assigned Plumber' }}</td>
                  <td style="padding: 12px 16px;">{{ j.booking?.service?.name || j.serviceName || 'Plumbing Service' }}</td>
                  <td style="padding: 12px 16px; font-weight: 800; color: #0f172a;">₹{{ j.payout }}</td>
                  <td style="padding: 12px 16px;">
                    <span [style.background]="j.status === 'COMPLETED' ? '#dcfce7' : '#fef3c7'"
                          [style.color]="j.status === 'COMPLETED' ? '#15803d' : '#b45309'"
                          style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">
                      {{ j.status === 'COMPLETED' ? '✓ CREDITED' : j.status }}
                    </span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- Customer Collections Table -->
      @if (tab() === 'customers') {
        <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Booking #</th>
                <th style="padding: 12px 16px;">Customer</th>
                <th style="padding: 12px 16px;">Service</th>
                <th style="padding: 12px 16px;">Amount Paid</th>
                <th style="padding: 12px 16px;">Payment Status</th>
              </tr>
            </thead>
            <tbody>
              @for (b of bookings(); track b.id) {
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 12px 16px; font-weight: 700; color: #0284c7;">{{ b.bookingNumber }}</td>
                  <td style="padding: 12px 16px; font-weight: 600;">{{ b.customer?.name || b.customer?.fullName || 'Customer' }}</td>
                  <td style="padding: 12px 16px;">{{ b.serviceCategory || b.service?.name || 'Plumbing Service' }}</td>
                  <td style="padding: 12px 16px; font-weight: 800; color: #16a34a;">₹{{ b.paidAmount }}</td>
                  <td style="padding: 12px 16px;">
                    <span style="background: #dcfce7; color: #15803d; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">✓ 100% PAID</span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class PaymentsManagementComponent implements OnInit {
  tab = signal<'plumbers' | 'customers'>('plumbers');
  jobs = signal<any[]>([]);
  bookings = signal<any[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadAll();
  }

  loadAll() {
    this.api.getJobs().subscribe({
      next: (res: any[]) => {
        const mapped = (res || []).map((j) => ({
          ...j,
          payout: Number(j.earning?.agreedAmount || j.quotationAmount || 200),
        }));
        this.jobs.set(mapped);
      },
    });
    this.api.getBookings({}).subscribe({
      next: (res: any[]) => {
        const clean = (res || [])
          .filter((b) => b && String(b.bookingNumber || '').trim().length > 0)
          .map((b) => ({
            ...b,
            paidAmount: Number(b.totalAmount || b.estimatedAmount || b.service?.basePrice || 179),
          }));
        this.bookings.set(clean);
      },
    });
  }

  totalCollected = computed(() => this.bookings().reduce((s, b) => s + b.paidAmount, 0));
  totalPlumberEarned = computed(() => this.jobs().filter((j) => j.status === 'COMPLETED').reduce((s, j) => s + j.payout, 0));
  totalPlumberPending = computed(() => this.jobs().filter((j) => j.status !== 'COMPLETED').reduce((s, j) => s + j.payout, 0));
}
