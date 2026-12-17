import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

export interface WarrantyContractRow {
  id: string;
  contractNumber: string;
  customerName: string;
  phone: string;
  type: string;
  planName: string;
  startDate: string;
  endDate: string;
  daysLeft: number;
  coverageTerms: string;
  cost: number;
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED';
}

@Component({
  selector: 'app-warranty-amc',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 22px;">🛡️</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Warranty & AMC Contracts</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">PostgreSQL customer warranty & Annual Maintenance Contracts.</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="loadWarranties()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
          <button (click)="exportCsv()" [disabled]="!records().length" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">📥 Export CSV</button>
        </div>
      </div>

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="loadWarranties()" style="padding: 5px 12px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Retry</button>
        </div>
      }

      <!-- KPI Strip -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 18px;">
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL CONTRACTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ records().length }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">ACTIVE</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">{{ activeCount() }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">EXPIRING SOON (≤14D)</div>
          <div style="font-size: 24px; font-weight: 800; color: #d97706; margin-top: 4px;">{{ expiringCount() }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">AMC PLANS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">{{ amcCount() }}</div>
        </div>
      </div>

      <!-- Filters -->
      <div style="display: flex; flex-wrap: wrap; gap: 12px; background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search by contract #, customer, or plan..." style="flex: 1; min-width: 220px; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px;" />
        <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)" style="padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px;">
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="EXPIRING_SOON">Expiring Soon</option>
          <option value="EXPIRED">Expired</option>
        </select>
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        @if (loading()) {
          <div style="padding: 36px; text-align: center; color: #64748b; font-weight: 600;">Loading warranty & AMC contracts...</div>
        } @else {
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Contract #</th>
                <th style="padding: 12px 16px;">Customer</th>
                <th style="padding: 12px 16px;">Plan & Type</th>
                <th style="padding: 12px 16px;">Validity</th>
                <th style="padding: 12px 16px;">Cost</th>
                <th style="padding: 12px 16px;">Status</th>
              </tr>
            </thead>
            <tbody>
              @for (r of filteredRecords(); track r.id) {
                <tr (click)="selectedRecord.set(r)" style="border-bottom: 1px solid #f1f5f9; cursor: pointer;">
                  <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">{{ r.contractNumber }}</td>
                  <td style="padding: 12px 16px;">
                    <div style="font-weight: 600;">{{ r.customerName }}</div>
                    <div style="font-size: 11px; color: #64748b;">{{ r.phone }}</div>
                  </td>
                  <td style="padding: 12px 16px;">
                    <div style="font-weight: 600; color: #0284c7;">{{ r.planName }}</div>
                    <div style="font-size: 11px; color: #64748b;">{{ r.type }}</div>
                  </td>
                  <td style="padding: 12px 16px;">
                    <div>{{ r.startDate }} → {{ r.endDate }}</div>
                    <div style="font-size: 11px; color: #64748b;">{{ r.daysLeft }} days remaining</div>
                  </td>
                  <td style="padding: 12px 16px; font-weight: 700;">₹{{ r.cost | number:'1.2-2' }}</td>
                  <td style="padding: 12px 16px;">
                    <span [style.background]="r.status === 'ACTIVE' ? '#dcfce7' : r.status === 'EXPIRING_SOON' ? '#fef3c7' : '#fee2e2'"
                          [style.color]="r.status === 'ACTIVE' ? '#15803d' : r.status === 'EXPIRING_SOON' ? '#b45309' : '#b91c1c'"
                          style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">
                      {{ r.status }}
                    </span>
                  </td>
                </tr>
              }
              @if (!filteredRecords().length) {
                <tr><td colspan="6" style="padding: 32px; text-align: center; color: #64748b;">No warranty or AMC contracts found in PostgreSQL.</td></tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- Details Modal -->
      @if (selectedRecord(); as sel) {
        <div (click)="selectedRecord.set(null)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.55); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 480px; max-width: 94vw;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
              <h3 style="margin: 0; font-size: 18px; color: #0f172a;">🛡️ {{ sel.contractNumber }}</h3>
              <button (click)="selectedRecord.set(null)" style="border: none; background: #f1f5f9; border-radius: 8px; padding: 4px 10px; cursor: pointer; font-weight: 700;">✕</button>
            </div>
            <div style="background: #f8fafc; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; font-size: 13px; line-height: 1.7;">
              <div><strong>Plan:</strong> {{ sel.planName }} ({{ sel.type }})</div>
              <div><strong>Customer:</strong> {{ sel.customerName }} ({{ sel.phone }})</div>
              <div><strong>Validity:</strong> {{ sel.startDate }} to {{ sel.endDate }}</div>
              <div><strong>Coverage Terms:</strong> {{ sel.coverageTerms }}</div>
              <div><strong>Cost:</strong> ₹{{ sel.cost | number:'1.2-2' }}</div>
              <div><strong>Status:</strong> {{ sel.status }}</div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class WarrantyAmcComponent implements OnInit {
  searchQuery = signal('');
  statusFilter = signal('ALL');
  loading = signal(true);
  errorMsg = signal('');
  selectedRecord = signal<WarrantyContractRow | null>(null);
  records = signal<WarrantyContractRow[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadWarranties();
  }

  loadWarranties() {
    this.loading.set(true);
    this.errorMsg.set('');
    this.api.getWarrantyContracts().subscribe({
      next: (rows: any[]) => {
        const now = Date.now();
        const mapped: WarrantyContractRow[] = (Array.isArray(rows) ? rows : []).map((w) => {
          const endMs = w.endDate ? new Date(w.endDate).getTime() : now;
          const diffDays = Math.ceil((endMs - now) / 86400000);
          const status: WarrantyContractRow['status'] =
            !w.isActive || diffDays <= 0 ? 'EXPIRED' : diffDays <= 14 ? 'EXPIRING_SOON' : 'ACTIVE';
          return {
            id: w.id,
            contractNumber: w.contractNumber || w.id,
            customerName: w.customer?.fullName || 'Customer',
            phone: w.customer?.phone || '—',
            type: w.type || 'WARRANTY',
            planName: w.planName || 'Standard Warranty',
            startDate: w.startDate ? new Date(w.startDate).toISOString().split('T')[0] : '—',
            endDate: w.endDate ? new Date(w.endDate).toISOString().split('T')[0] : '—',
            daysLeft: Math.max(0, diffDays),
            coverageTerms: w.coverageTerms || '—',
            cost: Number(w.cost || 0),
            status,
          };
        });
        this.records.set(mapped);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load warranty & AMC contracts.');
        this.records.set([]);
        this.loading.set(false);
      },
    });
  }

  activeCount = computed(() => this.records().filter((r) => r.status === 'ACTIVE').length);
  expiringCount = computed(() => this.records().filter((r) => r.status === 'EXPIRING_SOON').length);
  amcCount = computed(() => this.records().filter((r) => r.type === 'AMC').length);

  filteredRecords = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.statusFilter();
    return this.records().filter((r) => {
      const matchesStatus = st === 'ALL' || r.status === st;
      const matchesQ =
        !q ||
        r.contractNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.planName.toLowerCase().includes(q);
      return matchesStatus && matchesQ;
    });
  });

  exportCsv() {
    const rows = [
      ['Contract #', 'Customer', 'Phone', 'Type', 'Plan', 'Start Date', 'End Date', 'Cost', 'Status'],
      ...this.filteredRecords().map((r) => [r.contractNumber, r.customerName, r.phone, r.type, r.planName, r.startDate, r.endDate, r.cost, r.status]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'warranty-amc-contracts.csv';
    a.click();
  }
}
