import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-payments-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 22px;">💳</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Payments & Technician Payouts</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">PostgreSQL verified customer transactions & daily plumber payout batches.</p>
          </div>
        </div>
        <button (click)="loadAll()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
      </div>

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="loadAll()" style="padding: 5px 12px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Retry</button>
        </div>
      }

      <!-- KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 18px;">
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">VERIFIED CUSTOMER PAYMENTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">₹{{ totalCollected() | number:'1.2-2' }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">COMPLETED PLUMBER PAYOUTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">₹{{ totalPayoutCompleted() | number:'1.2-2' }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">PENDING / PROCESSING PAYOUTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #d97706; margin-top: 4px;">₹{{ totalPayoutPending() | number:'1.2-2' }}</div>
        </div>
      </div>

      <!-- Tabs -->
      <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px;">
        <button (click)="tab.set('customers')" [style.background]="tab() === 'customers' ? '#0284c7' : '#fff'" [style.color]="tab() === 'customers' ? '#fff' : '#334155'" style="padding: 9px 16px; border-radius: 10px; border: 1px solid #cbd5e1; font-weight: 700; cursor: pointer;">
          🧾 Customer Payments ({{ payments().length }})
        </button>
        <button (click)="tab.set('plumbers')" [style.background]="tab() === 'plumbers' ? '#0284c7' : '#fff'" [style.color]="tab() === 'plumbers' ? '#fff' : '#334155'" style="padding: 9px 16px; border-radius: 10px; border: 1px solid #cbd5e1; font-weight: 700; cursor: pointer;">
          👷 Plumber Payout Batches ({{ payouts().length }})
        </button>
        <button (click)="tab.set('refunds')" [style.background]="tab() === 'refunds' ? '#0284c7' : '#fff'" [style.color]="tab() === 'refunds' ? '#fff' : '#334155'" style="padding: 9px 16px; border-radius: 10px; border: 1px solid #cbd5e1; font-weight: 700; cursor: pointer;">
          ↩️ Refunds ({{ refunds().length }})
        </button>
      </div>

      @if (loading()) {
        <div style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; padding: 36px; text-align: center; color: #64748b; font-weight: 600;">
          Loading payment and payout records from PostgreSQL...
        </div>
      } @else {
        <!-- Customer Payments Table -->
        @if (tab() === 'customers') {
          <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
            <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
              <thead>
                <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                  <th style="padding: 12px 16px;">Payment #</th>
                  <th style="padding: 12px 16px;">Customer</th>
                  <th style="padding: 12px 16px;">Booking / Invoice</th>
                  <th style="padding: 12px 16px;">Method & Ref</th>
                  <th style="padding: 12px 16px;">Amount</th>
                  <th style="padding: 12px 16px;">Date</th>
                  <th style="padding: 12px 16px;">Status</th>
                  <th style="padding: 12px 16px;">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (p of payments(); track p.id) {
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 16px; font-weight: 700; color: #0284c7;">{{ p.paymentNumber || p.id }}</td>
                    <td style="padding: 12px 16px;">
                      <div style="font-weight: 600;">{{ p.customer?.fullName || 'Customer' }}</div>
                      <div style="font-size: 11px; color: #64748b;">{{ p.customer?.phone || '—' }}</div>
                    </td>
                    <td style="padding: 12px 16px;">{{ p.booking?.bookingNumber || p.invoice?.invoiceNumber || '—' }}</td>
                    <td style="padding: 12px 16px;">
                      <div>{{ p.method }}</div>
                      <div style="font-size: 11px; color: #64748b;">{{ p.transactionRef || '—' }}</div>
                    </td>
                    <td style="padding: 12px 16px; font-weight: 800; color: #0f172a;">₹{{ p.amount | number:'1.2-2' }}</td>
                    <td style="padding: 12px 16px; color: #64748b;">{{ p.dateFormatted }}</td>
                    <td style="padding: 12px 16px;">
                      <span [style.background]="p.status === 'PAID' ? '#dcfce7' : p.status === 'FAILED' ? '#fee2e2' : '#fef3c7'"
                            [style.color]="p.status === 'PAID' ? '#15803d' : p.status === 'FAILED' ? '#b91c1c' : '#b45309'"
                            style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">{{ p.status }}</span>
                    </td>
                    <td style="padding: 12px 16px;">
                      @if (p.status === 'PAID' && p.remainingRefundable > 0) {
                        <button (click)="openRefundModal(p)" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #fca5a5; background: #fef2f2; color: #b91c1c; font-size: 12px; font-weight: 600; cursor: pointer;">Refund</button>
                      } @else {
                        <span style="color: #94a3b8; font-size: 12px;">—</span>
                      }
                    </td>
                  </tr>
                }
                @if (!payments().length) {
                  <tr><td colspan="8" style="padding: 28px; text-align: center; color: #64748b;">No customer payments recorded in PostgreSQL.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }

        <!-- Plumber Payouts Table -->
        @if (tab() === 'plumbers') {
          <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
            <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
              <thead>
                <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                  <th style="padding: 12px 16px;">Batch #</th>
                  <th style="padding: 12px 16px;">Plumber</th>
                  <th style="padding: 12px 16px;">Account / Ref</th>
                  <th style="padding: 12px 16px;">Amount</th>
                  <th style="padding: 12px 16px;">Created / Processed</th>
                  <th style="padding: 12px 16px;">Status</th>
                </tr>
              </thead>
              <tbody>
                @for (b of payouts(); track b.id) {
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 16px; font-weight: 700; color: #0284c7;">{{ b.batchNumber || b.id }}</td>
                    <td style="padding: 12px 16px;">
                      <div style="font-weight: 600;">{{ b.plumber?.fullName || 'Plumber' }}</div>
                      <div style="font-size: 11px; color: #64748b;">{{ b.plumber?.plumberId || '—' }}</div>
                    </td>
                    <td style="padding: 12px 16px;">
                      <div>{{ b.bankAccountMask || '—' }}</div>
                      <div style="font-size: 11px; color: #64748b;">{{ b.providerTxnRef || '—' }}</div>
                    </td>
                    <td style="padding: 12px 16px; font-weight: 800; color: #0f172a;">₹{{ b.totalAmount | number:'1.2-2' }}</td>
                    <td style="padding: 12px 16px; color: #64748b;">{{ b.dateFormatted }}</td>
                    <td style="padding: 12px 16px;">
                      <span [style.background]="b.status === 'COMPLETED' ? '#dcfce7' : b.status === 'FAILED' ? '#fee2e2' : '#fef3c7'"
                            [style.color]="b.status === 'COMPLETED' ? '#15803d' : b.status === 'FAILED' ? '#b91c1c' : '#b45309'"
                            style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">{{ b.status }}</span>
                    </td>
                  </tr>
                }
                @if (!payouts().length) {
                  <tr><td colspan="6" style="padding: 28px; text-align: center; color: #64748b;">No plumber payout batches recorded in PostgreSQL.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
        <!-- Refunds Table -->
        @if (tab() === 'refunds') {
          <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
            <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
              <thead>
                <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                  <th style="padding: 12px 16px;">Refund #</th>
                  <th style="padding: 12px 16px;">Payment #</th>
                  <th style="padding: 12px 16px;">Customer</th>
                  <th style="padding: 12px 16px;">Reason</th>
                  <th style="padding: 12px 16px;">Amount</th>
                  <th style="padding: 12px 16px;">Date</th>
                  <th style="padding: 12px 16px;">Status</th>
                </tr>
              </thead>
              <tbody>
                @for (r of refunds(); track r.id) {
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 16px; font-weight: 700; color: #b91c1c;">{{ r.refundNumber }}</td>
                    <td style="padding: 12px 16px; color: #0284c7; font-weight: 600;">{{ r.payment?.paymentNumber || r.paymentId }}</td>
                    <td style="padding: 12px 16px;">{{ r.payment?.customer?.fullName || 'Customer' }}</td>
                    <td style="padding: 12px 16px;">{{ r.reason }}</td>
                    <td style="padding: 12px 16px; font-weight: 800; color: #b91c1c;">₹{{ r.amount | number:'1.2-2' }}</td>
                    <td style="padding: 12px 16px; color: #64748b;">{{ r.dateFormatted }}</td>
                    <td style="padding: 12px 16px;">
                      <span style="background: #dcfce7; color: #15803d; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">{{ r.status }}</span>
                    </td>
                  </tr>
                }
                @if (!refunds().length) {
                  <tr><td colspan="7" style="padding: 28px; text-align: center; color: #64748b;">No refunds recorded in PostgreSQL.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      }

      <!-- Refund Modal -->
      @if (refundingPayment(); as pay) {
        <div (click)="refundingPayment.set(null)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 420px; max-width: 92vw;">
            <h3 style="margin: 0 0 6px; font-size: 18px;">↩️ Process Refund</h3>
            <p style="margin: 0 0 14px; font-size: 13px; color: #64748b;">
              Payment <strong>{{ pay.paymentNumber }}</strong> • Remaining Refundable: <strong>₹{{ pay.remainingRefundable | number:'1.2-2' }}</strong>
            </p>
            <input [(ngModel)]="refundForm.amount" type="number" min="0.01" [max]="pay.remainingRefundable" step="0.01" placeholder="Refund Amount (₹)" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="refundForm.reason" placeholder="Refund Reason *" style="width: 100%; padding: 9px; margin-bottom: 16px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button (click)="refundingPayment.set(null)" style="padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer;">Cancel</button>
              <button (click)="submitRefund()" [disabled]="savingRefund()" style="padding: 8px 16px; border-radius: 8px; border: none; background: #b91c1c; color: #fff; font-weight: 700; cursor: pointer;">
                {{ savingRefund() ? 'Processing...' : 'Confirm Refund' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class PaymentsManagementComponent implements OnInit {
  tab = signal<'customers' | 'plumbers' | 'refunds'>('customers');
  loading = signal(true);
  savingRefund = signal(false);
  errorMsg = signal('');
  payments = signal<any[]>([]);
  payouts = signal<any[]>([]);
  refunds = signal<any[]>([]);
  refundingPayment = signal<any>(null);
  refundForm = { amount: 0, reason: '' };

  constructor(private api: ApiService, private route: ActivatedRoute) {}

  ngOnInit() {
    if (this.route.snapshot.routeConfig?.path === 'payouts') {
      this.tab.set('plumbers');
    }
    this.loadAll();
  }

  loadAll() {
    this.loading.set(true);
    this.errorMsg.set('');
    let doneCount = 0;
    const finish = () => {
      doneCount += 1;
      if (doneCount >= 3) this.loading.set(false);
    };

    this.api.getPayments().subscribe({
      next: (res: any[]) => {
        const list = (Array.isArray(res) ? res : []).map((p) => {
          const amt = Number(p.amount || 0);
          const refunded = Array.isArray(p.refunds) ? p.refunds.reduce((s: number, r: any) => s + Number(r.amount || 0), 0) : 0;
          return {
            ...p,
            amount: amt,
            remainingRefundable: Math.max(0, amt - refunded),
            dateFormatted: p.paymentDate ? new Date(p.paymentDate).toLocaleString() : '—',
          };
        });
        this.payments.set(list);
        finish();
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load customer payments.');
        this.payments.set([]);
        finish();
      },
    });

    this.api.getDailyPayouts().subscribe({
      next: (res: any[]) => {
        const list = (Array.isArray(res) ? res : []).map((b) => ({
          ...b,
          totalAmount: Number(b.totalAmount || 0),
          dateFormatted: b.processedAt
            ? new Date(b.processedAt).toLocaleString()
            : b.createdAt
            ? new Date(b.createdAt).toLocaleString()
            : '—',
        }));
        this.payouts.set(list);
        finish();
      },
      error: (err) => {
        if (!this.errorMsg()) {
          this.errorMsg.set(err?.error?.message || 'Failed to load plumber payout batches.');
        }
        this.payouts.set([]);
        finish();
      },
    });

    this.api.getRefunds().subscribe({
      next: (res: any[]) => {
        const list = (Array.isArray(res) ? res : []).map((r) => ({
          ...r,
          amount: Number(r.amount || 0),
          dateFormatted: r.refundDate ? new Date(r.refundDate).toLocaleString() : '—',
        }));
        this.refunds.set(list);
        finish();
      },
      error: () => {
        this.refunds.set([]);
        finish();
      },
    });
  }

  openRefundModal(p: any) {
    this.errorMsg.set('');
    this.refundForm = { amount: p.remainingRefundable, reason: '' };
    this.refundingPayment.set(p);
  }

  submitRefund() {
    const p = this.refundingPayment();
    if (!p || !this.refundForm.reason.trim() || Number(this.refundForm.amount) <= 0) {
      this.errorMsg.set('Valid refund amount and reason are required.');
      return;
    }
    this.savingRefund.set(true);
    this.errorMsg.set('');
    this.api.createRefund(p.id, {
      amount: Number(this.refundForm.amount),
      reason: this.refundForm.reason.trim(),
    }).subscribe({
      next: () => {
        this.savingRefund.set(false);
        this.refundingPayment.set(null);
        this.loadAll();
      },
      error: (err) => {
        this.savingRefund.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to process refund.');
      },
    });
  }

  totalCollected = computed(() =>
    this.payments()
      .filter((p) => p.status === 'PAID')
      .reduce((s, p) => s + p.amount, 0),
  );
  totalPayoutCompleted = computed(() =>
    this.payouts()
      .filter((b) => b.status === 'COMPLETED')
      .reduce((s, b) => s + b.totalAmount, 0),
  );
  totalPayoutPending = computed(() =>
    this.payouts()
      .filter((b) => b.status === 'PENDING' || b.status === 'PROCESSING')
      .reduce((s, b) => s + b.totalAmount, 0),
  );
}
