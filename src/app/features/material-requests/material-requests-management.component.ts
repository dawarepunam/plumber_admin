import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-material-requests-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="requests-page">
      <div class="header-card">
        <div class="header-left">
          <div class="icon-box">📦</div>
          <div>
            <h1>Technician Material Requisitions</h1>
            <p>Review, authorize, and issue warehouse plumbing parts requested on-site by field technicians.</p>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn btn-outline" (click)="loadRequests()">🔄 Refresh</button>
        </div>
      </div>

      <!-- KPI Grid -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="label">TOTAL REQUISITIONS</span>
          <span class="val">{{ requests().length }}</span>
          <span class="sub">Linked to Active Jobs</span>
        </div>
        <div class="kpi-card">
          <span class="label">PENDING APPROVAL</span>
          <span class="val text-warning">{{ getPendingCount() }}</span>
          <span class="sub">Requires Warehouse Issue</span>
        </div>
        <div class="kpi-card">
          <span class="label">FULFILLED / ISSUED</span>
          <span class="val text-success">{{ getIssuedCount() }}</span>
          <span class="sub">Deducted from Stock Ledger</span>
        </div>
        <div class="kpi-card">
          <span class="label">INVENTORY RESERVES</span>
          <span class="val text-primary">100%</span>
          <span class="sub">Stock Allocation Health</span>
        </div>
      </div>

      <!-- Filter Card -->
      <div *ngIf="bannerMsg()" [style.background]="bannerError() ? '#fef2f2' : '#dcfce7'" [style.borderColor]="bannerError() ? '#fca5a5' : '#16a34a'" [style.color]="bannerError() ? '#991b1b' : '#166534'" style="border:1.5px solid; padding:12px 16px; border-radius:10px; font-weight:700; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
        <span>{{ bannerMsg() }}</span>
        <button type="button" (click)="bannerMsg.set('')" style="border:none; background:none; font-weight:900; font-size:16px; cursor:pointer; color:inherit;">×</button>
      </div>

      <div class="filter-card">
        <div class="search-box">
          <span>🔍</span>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            (ngModelChange)="applyFilter()"
            placeholder="Search by request number, technician name, or job ID..."
          />
        </div>
      </div>

      <!-- Table Section -->
      <div class="table-card">
        @if (isLoading()) {
          <div class="loading-box"><div class="spinner"></div><p>Loading requisitions from database...</p></div>
        } @else if (filteredRequests().length === 0) {
          <div class="empty-box"><p>No material requisitions found.</p></div>
        } @else {
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>REQ NUMBER</th>
                  <th>LINKED JOB</th>
                  <th>REQUESTING PLUMBER</th>
                  <th>REQUESTED ITEMS</th>
                  <th>STATUS</th>
                  <th>REQUESTED TIME</th>
                  <th style="text-align: right;">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                @for (req of filteredRequests(); track req.id) {
                  <tr>
                    <td><code>{{ req.requestNumber }}</code></td>
                    <td><strong>{{ req.job?.jobNumber }}</strong></td>
                    <td>
                      <strong>{{ req.plumber?.fullName }}</strong>
                      <div class="sub-text">{{ req.plumber?.plumberId }} • {{ req.plumber?.phone }}</div>
                    </td>
                    <td>
                      @for (it of req.items; track it.id) {
                        <div class="item-line">• {{ it.quantity }}x {{ it.material?.name || 'CPVC Fitting' }}</div>
                      }
                    </td>
                    <td>
                      <span class="status-pill" [class.status-pending]="req.status === 'PENDING'" [class.status-active]="req.status === 'FULFILLED' || req.status === 'ISSUED'">
                        {{ req.status }}
                      </span>
                    </td>
                    <td><small class="sub-text">{{ req.createdAt | date:'medium' }}</small></td>
                    <td style="text-align: right;">
                      @if (req.status === 'PENDING') {
                        <button class="action-btn action-approve" [disabled]="processingId() === req.id" (click)="approveRequest(req)">
                          {{ processingId() === req.id ? 'Issuing...' : 'Approve & Issue' }}
                        </button>
                        <button class="action-btn action-reject" [disabled]="processingId() === req.id" (click)="rejectRequest(req)">
                          Reject
                        </button>
                      } @else if (req.status === 'REJECTED') {
                        <span style="color:#dc2626; font-weight:700; font-size:12px;">Rejected</span>
                      } @else {
                        <span style="color:#16a34a; font-weight:700; font-size:12px;">✓ Issued</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .requests-page { padding: 24px; }
    .header-card {
      background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;
      padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .icon-box {
      width: 48px; height: 48px; background: #EFF6FF; border-radius: 10px;
      display: flex; align-items: center; justify-content: center; font-size: 24px;
    }
    .header-left h1 { font-size: 20px; font-weight: 800; color: #0F172A; margin: 0; }
    .header-left p { font-size: 13px; color: #64748B; margin: 4px 0 0; }
    .header-actions { display: flex; gap: 10px; }
    .btn {
      padding: 9px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer;
      border: 1px solid transparent; transition: all 0.2s;
    }
    .btn-outline { background: #FFFFFF; border-color: #CBD5E1; color: #334155; }
    .btn-outline:hover { background: #F8FAFC; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
    .kpi-card {
      background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;
      padding: 18px 20px; display: flex; flex-direction: column;
    }
    .kpi-card .label { font-size: 11px; font-weight: 800; color: #64748B; letter-spacing: 0.05em; }
    .kpi-card .val { font-size: 24px; font-weight: 900; color: #0F172A; margin: 6px 0; }
    .kpi-card .sub { font-size: 11px; color: #94A3B8; }
    .text-primary { color: #0284C7; }
    .text-success { color: #10B981; }
    .text-warning { color: #F59E0B; }
    .filter-card {
      background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;
      padding: 12px 18px; display: flex; align-items: center; margin-bottom: 20px;
    }
    .search-box { display: flex; align-items: center; gap: 8px; flex: 1; max-width: 480px; }
    .search-box input {
      border: 1px solid #CBD5E1; border-radius: 6px; padding: 8px 12px; font-size: 13px; width: 100%; outline: none;
    }
    .table-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden; }
    .table-responsive { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th {
      background: #F8FAFC; padding: 14px 18px; font-size: 11px; font-weight: 800; color: #475569;
      border-bottom: 1px solid #E2E8F0;
    }
    td { padding: 14px 18px; font-size: 13px; color: #334155; border-bottom: 1px solid #F1F5F9; }
    code { background: #F1F5F9; padding: 2px 6px; border-radius: 4px; font-size: 11px; color: #0369A1; font-weight: bold; }
    .sub-text { color: #64748B; font-size: 11px; margin-top: 2px; }
    .item-line { font-size: 12px; color: #0F172A; }
    .status-pill { display: inline-block; padding: 3px 8px; border-radius: 20px; font-size: 11px; font-weight: 700; }
    .status-active { background: #DCFCE7; color: #166534; }
    .status-pending { background: #FEF3C7; color: #92400E; }
    .action-btn {
      background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 6px; padding: 5px 10px;
      font-size: 11px; font-weight: 700; cursor: pointer; margin-left: 6px;
    }
    .action-approve { color: #166534; background: #DCFCE7; border-color: #86EFAC; }
    .action-reject { color: #991B1B; background: #FEE2E2; border-color: #FCA5A5; }
    .loading-box, .empty-box { padding: 50px; text-align: center; color: #64748B; }
    .spinner {
      width: 28px; height: 28px; border: 3px solid #E2E8F0; border-top-color: #0284C7;
      border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class MaterialRequestsManagementComponent implements OnInit {
  requests = signal<any[]>([]);
  filteredRequests = signal<any[]>([]);
  isLoading = signal(false);
  processingId = signal<string | null>(null);
  bannerMsg = signal('');
  bannerError = signal(false);
  searchQuery = '';

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.isLoading.set(true);
    this.apiService.getMaterialRequests().subscribe({
      next: (data) => {
        this.requests.set(data || []);
        this.applyFilter();
        this.isLoading.set(false);
      },
      error: () => {
        this.requests.set([]);
        this.filteredRequests.set([]);
        this.isLoading.set(false);
      }
    });
  }

  applyFilter(): void {
    let list = this.requests();
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
    }
    this.filteredRequests.set(list);
  }

  getPendingCount(): number {
    return this.requests().filter((r) => r.status === 'PENDING').length;
  }

  getIssuedCount(): number {
    return this.requests().filter((r) => r.status === 'FULFILLED' || r.status === 'ISSUED' || r.status === 'APPROVED').length;
  }

  approveRequest(req: any): void {
    this.processingId.set(req.id);
    this.bannerMsg.set('');
    this.apiService.reviewMaterialRequest(req.id, 'APPROVE').subscribe({
      next: (res) => {
        this.processingId.set(null);
        const lowAlerts: string[] = res?.lowStockAlerts || [];
        this.bannerError.set(lowAlerts.length > 0);
        const lowText = lowAlerts.length > 0 ? ` ⚠️ LOW STOCK ALERT: ${lowAlerts.join(' | ')}` : '';
        this.bannerMsg.set(`✅ ${res?.message || `Requisition ${req.requestNumber} approved & deducted from Physical Stock!`}${lowText}`);
        this.loadRequests();
      },
      error: (err) => {
        this.processingId.set(null);
        this.bannerError.set(true);
        const msg = err?.status === 404
          ? 'Backend needs restart (cd backend && npm run start:dev) to load the new Approve & Issue endpoint.'
          : (err?.error?.message || 'Failed to approve requisition.');
        this.bannerMsg.set(`⚠️ ${msg}`);
      },
    });
  }

  rejectRequest(req: any): void {
    this.processingId.set(req.id);
    this.bannerMsg.set('');
    this.apiService.reviewMaterialRequest(req.id, 'REJECT').subscribe({
      next: (res) => {
        this.processingId.set(null);
        this.bannerError.set(false);
        this.bannerMsg.set(`❌ ${res?.message || `Requisition ${req.requestNumber} rejected.`}`);
        this.loadRequests();
      },
      error: (err) => {
        this.processingId.set(null);
        this.bannerError.set(true);
        this.bannerMsg.set(`⚠️ ${err?.error?.message || 'Failed to reject requisition.'}`);
      },
    });
  }
}
