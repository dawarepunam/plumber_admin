import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

interface WarrantyRecord {
  id: string;
  customerName: string;
  phone: string;
  jobNumber: string;
  serviceName: string;
  planType: string;
  startDate: string;
  validTill: string;
  daysLeft: number;
  plumberName: string;
  photos: string[];
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED';
}

@Component({
  selector: 'app-warranty-amc',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 22px;">🛡️</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Warranty & AMC Contracts</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">Auto-generated from completed orders based on service type (30 / 90 / 365 days).</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="loadFromJobs()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
          <button (click)="exportCsv()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">📥 Export CSV</button>
          <button (click)="showModal.set(true)" style="padding: 9px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">+ Add New Warranty</button>
        </div>
      </div>

      <!-- KPI Strip -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 18px;">
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL CONTRACTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ records().length }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">ACTIVE</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">{{ activeCount() }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">EXPIRING SOON</div>
          <div style="font-size: 24px; font-weight: 800; color: #d97706; margin-top: 4px;">{{ expiringCount() }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">AMC PLANS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">{{ amcCount() }}</div>
        </div>
      </div>

      <!-- Filters -->
      <div style="display: flex; gap: 12px; background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [(ngModel)]="searchQuery" placeholder="🔍 Search by ID, customer, service, or job number..." style="flex: 1; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px;" />
        <select [(ngModel)]="statusFilter" style="padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px;">
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="EXPIRING_SOON">Expiring Soon</option>
          <option value="EXPIRED">Expired</option>
        </select>
      </div>

      <!-- Table -->
      <div style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
              <th style="padding: 12px 16px;">Warranty ID</th>
              <th style="padding: 12px 16px;">Customer</th>
              <th style="padding: 12px 16px;">Job & Service</th>
              <th style="padding: 12px 16px;">Coverage</th>
              <th style="padding: 12px 16px;">Valid Till</th>
              <th style="padding: 12px 16px;">Status</th>
            </tr>
          </thead>
          <tbody>
            @for (r of filteredRecords(); track r.id) {
              <tr (click)="selectedRecord.set(r)" style="border-bottom: 1px solid #f1f5f9; cursor: pointer;" title="Click to view full warranty & job details">
                <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">{{ r.id }}</td>
                <td style="padding: 12px 16px;">
                  <div style="font-weight: 600;">{{ r.customerName }}</div>
                  <div style="font-size: 11px; color: #64748b;">{{ r.phone }}</div>
                </td>
                <td style="padding: 12px 16px;">
                  <div style="color: #0284c7; font-weight: 700; text-decoration: underline;">{{ r.jobNumber }}</div>
                  <div style="font-size: 12px; color: #334155;">{{ r.serviceName }}</div>
                </td>
                <td style="padding: 12px 16px; font-weight: 600;">{{ r.planType }}</td>
                <td style="padding: 12px 16px;">{{ r.validTill }}</td>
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
              <tr>
                <td colspan="6" style="padding: 32px; text-align: center; color: #64748b;">
                  No completed orders with warranty found yet.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Details Modal -->
      @if (selectedRecord(); as sel) {
        <div (click)="selectedRecord.set(null)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.55); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 480px; max-width: 94vw; max-height: 88vh; overflow-y: auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
              <h3 style="margin: 0; font-size: 18px; color: #0f172a;">🛡️ {{ sel.jobNumber }} • Warranty Details</h3>
              <button (click)="selectedRecord.set(null)" style="border: none; background: #f1f5f9; border-radius: 8px; padding: 4px 10px; cursor: pointer; font-weight: 700;">✕</button>
            </div>
            <div style="background: #f8fafc; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 14px; font-size: 13px; line-height: 1.7;">
              <div><strong>Service:</strong> {{ sel.serviceName }}</div>
              <div><strong>Customer:</strong> {{ sel.customerName }} ({{ sel.phone }})</div>
              <div><strong>Plumber:</strong> 🔧 {{ sel.plumberName }}</div>
              <div><strong>Service Taken Date:</strong> {{ sel.startDate }}</div>
              <div><strong>Valid Till:</strong> {{ sel.validTill }}</div>
              <div>
                <strong>Remaining Warranty:</strong>
                <span [style.color]="sel.daysLeft > 0 ? '#16a34a' : '#dc2626'" style="font-weight: 800; margin-left: 4px;">
                  {{ sel.daysLeft > 0 ? sel.daysLeft + ' Days Remaining' : 'Expired' }}
                </span>
              </div>
            </div>
            <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 8px;">📷 Work Photos ({{ sel.photos.length }})</div>
            @if (sel.photos.length) {
              <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                @for (ph of sel.photos; track ph) {
                  <a [href]="ph" target="_blank">
                    <img [src]="ph" style="width: 96px; height: 96px; object-fit: cover; border-radius: 10px; border: 1px solid #cbd5e1;" />
                  </a>
                }
              </div>
            } @else {
              <div style="font-size: 12px; color: #64748b; background: #f8fafc; padding: 10px; border-radius: 8px;">No work photos uploaded for this job.</div>
            }
          </div>
        </div>
      }

      <!-- Add Modal -->
      @if (showModal()) {
        <div style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div style="background: #fff; padding: 24px; border-radius: 16px; width: 420px; max-width: 92vw;">
            <h3 style="margin: 0 0 14px; font-size: 18px;">Add New Warranty / AMC</h3>
            <input [(ngModel)]="newCustomer" placeholder="Customer Name" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newPhone" placeholder="Phone Number" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newJob" placeholder="Job Number (e.g. JOB-20261207-008)" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <select [(ngModel)]="newPlan" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px;">
              <option value="30-Day Service Warranty">30-Day Service Warranty</option>
              <option value="90-Day Parts & Labour Warranty">90-Day Parts & Labour Warranty</option>
              <option value="Silver AMC (₹999/yr)">Silver AMC (₹999/yr)</option>
              <option value="Gold AMC (₹1,999/yr)">Gold AMC (₹1,999/yr)</option>
            </select>
            <input [(ngModel)]="newValidTill" type="date" style="width: 100%; padding: 9px; margin-bottom: 16px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button (click)="showModal.set(false)" style="padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer;">Cancel</button>
              <button (click)="addRecord()" style="padding: 8px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">Save Contract</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class WarrantyAmcComponent implements OnInit {
  searchQuery = '';
  statusFilter = 'ALL';
  showModal = signal(false);
  selectedRecord = signal<WarrantyRecord | null>(null);

  newCustomer = '';
  newPhone = '';
  newJob = '';
  newPlan = '30-Day Service Warranty';
  newValidTill = '2027-01-07';

  records = signal<WarrantyRecord[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadFromJobs();
  }

  loadFromJobs() {
    this.api.getJobs().subscribe({
      next: (jobs: any[]) => {
        const completed = (jobs || []).filter((j) => j.status === 'COMPLETED' || j.status === 'INSPECTED');
        const mapped: WarrantyRecord[] = completed.map((j, idx) => {
          const svc = String(j.booking?.service?.name || j.serviceName || 'Plumbing Service');
          const low = svc.toLowerCase();
          const days = low.includes('amc') || low.includes('bathroom') || low.includes('package')
            ? 365
            : low.includes('pipe') || low.includes('valve') || low.includes('motor') || low.includes('geyser') || low.includes('tank') || low.includes('shower')
            ? 90
            : 30;
          const start = new Date(j.completionTime || j.updatedAt || j.createdAt || Date.now());
          const end = new Date(start.getTime() + days * 86400000);
          const diffDays = Math.ceil((end.getTime() - Date.now()) / 86400000);
          const status: WarrantyRecord['status'] = diffDays <= 0 ? 'EXPIRED' : diffDays <= 7 ? 'EXPIRING_SOON' : 'ACTIVE';
          const photos: string[] = [
            ...(Array.isArray(j.beforePhotos) ? j.beforePhotos : []),
            ...(Array.isArray(j.afterPhotos) ? j.afterPhotos : []),
            ...(Array.isArray(j.completionPhotoUrls) ? j.completionPhotoUrls : []),
          ].filter(Boolean);
          return {
            id: `WRN-${String(idx + 1).padStart(3, '0')}`,
            customerName: j.booking?.customer?.fullName || j.customerName || 'Customer',
            phone: j.booking?.customer?.phone || j.customerPhone || '—',
            jobNumber: j.jobNumber || j.id,
            serviceName: svc,
            planType: days === 365 ? '365-Day Full Warranty' : days === 90 ? '90-Day Parts & Service' : '30-Day Service Warranty',
            startDate: start.toISOString().split('T')[0],
            validTill: end.toISOString().split('T')[0],
            daysLeft: Math.max(0, diffDays),
            plumberName: j.plumber?.fullName || j.plumberName || 'Assigned Plumber',
            photos,
            status,
          };
        });
        this.records.set(mapped);
      },
      error: () => {},
    });
  }

  activeCount = computed(() => this.records().filter((r) => r.status === 'ACTIVE').length);
  expiringCount = computed(() => this.records().filter((r) => r.status === 'EXPIRING_SOON').length);
  amcCount = computed(() => this.records().filter((r) => r.planType.includes('AMC') || r.planType.includes('365')).length);

  filteredRecords = computed(() => {
    const q = this.searchQuery.trim().toLowerCase();
    return this.records().filter((r) => {
      const matchesStatus = this.statusFilter === 'ALL' || r.status === this.statusFilter;
      const matchesQ =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.serviceName.toLowerCase().includes(q) ||
        r.jobNumber.toLowerCase().includes(q);
      return matchesStatus && matchesQ;
    });
  });

  addRecord() {
    if (!this.newCustomer.trim()) return;
    const isAmc = this.newPlan.includes('AMC');
    const id = `${isAmc ? 'AMC' : 'WRN'}-2026-${String(this.records().length + 1).padStart(3, '0')}`;
    this.records.update((list) => [
      {
        id,
        customerName: this.newCustomer.trim(),
        phone: this.newPhone.trim() || '9800000000',
        jobNumber: this.newJob.trim() || 'JOB-NEW',
        serviceName: this.newPlan,
        planType: this.newPlan,
        startDate: new Date().toISOString().split('T')[0],
        validTill: this.newValidTill,
        daysLeft: 30,
        plumberName: 'Admin Added',
        photos: [],
        status: 'ACTIVE',
      },
      ...list,
    ]);
    this.newCustomer = '';
    this.newPhone = '';
    this.newJob = '';
    this.showModal.set(false);
  }

  exportCsv() {
    const rows = [
      ['ID', 'Customer', 'Phone', 'Job', 'Service', 'Coverage', 'Valid Till', 'Status'],
      ...this.records().map((r) => [r.id, r.customerName, r.phone, r.jobNumber, r.serviceName, r.planType, r.validTill, r.status]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'warranty-amc-contracts.csv';
    a.click();
  }
}
