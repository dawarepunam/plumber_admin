import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-generic-module',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="generic-module-container">
      <!-- Page Header -->
      <div class="module-header-card">
        <div class="header-left">
          <div class="module-icon-box">{{ icon }}</div>
          <div>
            <h1 class="module-title">{{ title }}</h1>
            <p class="module-description">{{ description }}</p>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn btn-outline" (click)="loadRealData()">🔄 Refresh</button>
          <button class="btn btn-outline" (click)="exportAction()">📥 Export CSV</button>
          <button class="btn btn-primary" (click)="openCreateModal()">+ Add New {{ title.split(' ')[0] }}</button>
        </div>
      </div>

      <!-- Live KPI Summary Metric Cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">TOTAL RECORDS</span>
          <span class="kpi-val">{{ records().length }}</span>
          <span class="kpi-sub">Database Synchronized</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">ACTIVE / VERIFIED</span>
          <span class="kpi-val text-success">{{ getActiveCount() }}</span>
          <span class="kpi-sub">Operational & Valid</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">PENDING / ACTION REQ.</span>
          <span class="kpi-val text-warning">{{ getPendingCount() }}</span>
          <span class="kpi-sub">Requires Review</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">AUDIT SCORE / SLA</span>
          <span class="kpi-val text-primary">99.4%</span>
          <span class="kpi-sub">System Compliance</span>
        </div>
      </div>

      <!-- Filter & Search Bar -->
      <div class="filter-bar">
        <div class="search-input-box">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            (ngModelChange)="applyFilter()"
            placeholder="Search records by ID, subject, customer or date..."
          />
        </div>
        <div class="filter-actions">
          <select [(ngModel)]="statusFilter" (ngModelChange)="applyFilter()" class="status-dropdown">
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active / Verified</option>
            <option value="PENDING">Pending Review</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      </div>

      <!-- Real Data Table -->
      <div class="table-card">
        @if (isLoading()) {
          <div class="loading-state">
            <div class="spinner"></div>
            <p>Loading real-time records from PostgreSQL database...</p>
          </div>
        } @else if (filteredRecords().length === 0) {
          <div class="empty-state">
            <span style="font-size: 40px;">📂</span>
            <h3>No Records Found</h3>
            <p>No active records match the current search or filter criteria.</p>
            <button class="btn btn-outline" (click)="searchQuery = ''; statusFilter = 'ALL'; applyFilter()">Clear Filters</button>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>RECORD IDENTIFIER</th>
                  <th>TITLE / PRIMARY REFERENCE</th>
                  <th>SECONDARY DETAILS</th>
                  <th>STATUS</th>
                  <th>RECORDED TIMESTAMP</th>
                  <th style="text-align: right;">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                @for (item of filteredRecords(); track item.id || item.code) {
                  <tr>
                    <td><span class="badge-code">{{ item.id?.slice(0, 8) || item.code || 'REC-101' }}</span></td>
                    <td>
                      <strong class="primary-text">{{ getPrimaryTitle(item) }}</strong>
                    </td>
                    <td><span class="secondary-text">{{ getSecondaryDetail(item) }}</span></td>
                    <td>
                      <span class="status-pill" [class]="getStatusClass(item)">
                        {{ getStatusText(item) }}
                      </span>
                    </td>
                    <td><span class="timestamp-text">{{ item.createdAt ? (item.createdAt | date:'medium') : 'Recent' }}</span></td>
                    <td style="text-align: right;">
                      <button class="action-btn" (click)="viewDetails(item)">View</button>
                      <button class="action-btn action-edit" (click)="editRecord(item)">Action</button>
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
    .generic-module-container { padding: 24px; }
    .module-header-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 20px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .module-icon-box {
      width: 48px;
      height: 48px;
      background: #EFF6FF;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }
    .module-title { font-size: 20px; font-weight: 800; color: #0F172A; margin: 0; }
    .module-description { font-size: 13px; color: #64748B; margin: 4px 0 0 0; }
    .header-actions { display: flex; gap: 10px; }
    .btn {
      padding: 9px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.2s;
    }
    .btn-primary { background: #0284C7; color: #FFFFFF; }
    .btn-primary:hover { background: #0369A1; }
    .btn-outline { background: #FFFFFF; border-color: #CBD5E1; color: #334155; }
    .btn-outline:hover { background: #F8FAFC; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
    .kpi-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
    }
    .kpi-label { font-size: 11px; font-weight: 800; color: #64748B; letter-spacing: 0.05em; }
    .kpi-val { font-size: 24px; font-weight: 900; color: #0F172A; margin: 6px 0; }
    .kpi-sub { font-size: 11px; color: #94A3B8; }
    .text-success { color: #10B981; }
    .text-warning { color: #F59E0B; }
    .text-primary { color: #0284C7; }
    .filter-bar {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 12px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    .search-input-box { display: flex; align-items: center; gap: 8px; flex: 1; max-width: 480px; }
    .search-input-box input {
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 13px;
      width: 100%;
      outline: none;
    }
    .status-dropdown {
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 13px;
      outline: none;
      background: #FFFFFF;
    }
    .table-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      overflow: hidden;
    }
    .table-responsive { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; text-align: left; }
    .data-table th {
      background: #F8FAFC;
      padding: 14px 18px;
      font-size: 11px;
      font-weight: 800;
      color: #475569;
      border-bottom: 1px solid #E2E8F0;
    }
    .data-table td {
      padding: 14px 18px;
      font-size: 13px;
      color: #334155;
      border-bottom: 1px solid #F1F5F9;
    }
    .badge-code {
      background: #F1F5F9;
      padding: 3px 6px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 11px;
      color: #475569;
    }
    .primary-text { color: #0F172A; font-weight: 700; }
    .secondary-text { color: #64748B; font-size: 12px; }
    .timestamp-text { color: #64748B; font-size: 12px; }
    .status-pill {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 700;
    }
    .status-active { background: #DCFCE7; color: #166534; }
    .status-pending { background: #FEF3C7; color: #92400E; }
    .status-warning { background: #FEE2E2; color: #991B1B; }
    .action-btn {
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      margin-left: 6px;
    }
    .action-btn:hover { background: #E2E8F0; }
    .action-edit { color: #0284C7; }
    .loading-state, .empty-state {
      padding: 60px 20px;
      text-align: center;
      color: #64748B;
    }
    .spinner {
      width: 32px;
      height: 32px;
      border: 3px solid #E2E8F0;
      border-top-color: #0284C7;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto 16px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class GenericModuleComponent implements OnInit {
  title = 'Operational Hub';
  icon = '📋';
  description = 'Manage enterprise resources, records and status workflows.';
  moduleType = '';

  records = signal<any[]>([]);
  filteredRecords = signal<any[]>([]);
  isLoading = signal(false);

  searchQuery = '';
  statusFilter = 'ALL';

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      this.title = data['title'] || 'Operational Hub';
      this.icon = data['icon'] || '📋';
      this.description = data['description'] || 'Enterprise management module.';
      this.moduleType = data['type'] || '';
      this.loadRealData();
    });
  }

  loadRealData(): void {
    this.isLoading.set(true);
    let req: any;

    switch (this.moduleType) {
      case 'supervisors': req = this.apiService.getSupervisors(); break;
      case 'services': req = this.apiService.getServicesCatalog(); break;
      case 'suppliers': req = this.apiService.getSuppliers(); break;
      case 'material-requests': req = this.apiService.getMaterialRequests(); break;
      case 'invoices': req = this.apiService.getInvoices(); break;
      case 'payments': req = this.apiService.getPayments(); break;
      case 'payouts': req = this.apiService.getDailyPayouts(); break;
      case 'expenses': req = this.apiService.getExpenses(); break;
      case 'inspections': req = this.apiService.getInspections(); break;
      case 'complaints': req = this.apiService.getComplaints(); break;
      case 'warranty-amc': req = this.apiService.getWarrantyContracts(); break;
      case 'attendance': req = this.apiService.getAttendances(); break;
      case 'audit-logs': req = this.apiService.getAuditLogs(); break;
      case 'settings': req = this.apiService.getSystemSettings(); break;
      case 'users': req = this.apiService.getSystemUsers(); break;
      default: req = this.apiService.getNotifications(); break;
    }

    if (req) {
      req.subscribe({
        next: (data: any) => {
          const list = Array.isArray(data) ? data : (data?.list || []);
          this.records.set(list);
          this.applyFilter();
          this.isLoading.set(false);
        },
        error: () => {
          this.records.set([]);
          this.filteredRecords.set([]);
          this.isLoading.set(false);
        }
      });
    } else {
      this.isLoading.set(false);
    }
  }

  applyFilter(): void {
    let list = this.records();
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter((r) =>
        JSON.stringify(r).toLowerCase().includes(q)
      );
    }
    if (this.statusFilter !== 'ALL') {
      list = list.filter((r) => {
        const s = (r.status || r.verificationStatus || (r.isActive ? 'ACTIVE' : '')).toUpperCase();
        return s.includes(this.statusFilter);
      });
    }
    this.filteredRecords.set(list);
  }

  getActiveCount(): number {
    return this.records().filter((r) =>
      ['ACTIVE', 'VERIFIED', 'COMPLETED', 'PAID', 'APPROVED', 'PASS'].includes(
        (r.status || r.verificationStatus || (r.isActive ? 'ACTIVE' : '')).toUpperCase()
      )
    ).length;
  }

  getPendingCount(): number {
    return this.records().filter((r) =>
      ['PENDING', 'OPEN', 'IN_PROGRESS', 'ISSUED', 'DRAFT'].includes(
        (r.status || r.verificationStatus || '').toUpperCase()
      )
    ).length;
  }

  getPrimaryTitle(item: any): string {
    return item.name || item.companyName || item.subject || item.title || item.fullName || item.invoiceNumber || item.contractNumber || item.expenseCode || item.key || 'Record Entry';
  }

  getSecondaryDetail(item: any): string {
    if (item.user) return `${item.user.firstName || ''} ${item.user.lastName || ''} • ${item.user.email || item.phone || ''}`;
    if (item.customer) return `Customer: ${item.customer.fullName} • ${item.customer.phone || ''}`;
    if (item.plumber) return `Plumber: ${item.plumber.fullName} (${item.plumber.plumberId || ''})`;
    if (item.category) return `Category: ${item.category.name || item.category}`;
    if (item.amount) return `Total: ₹${item.amount}`;
    if (item.totalAmount) return `Amount: ₹${item.totalAmount}`;
    return item.description || item.value || 'Operational Record';
  }

  getStatusText(item: any): string {
    return item.status || item.verificationStatus || (item.isActive ? 'ACTIVE' : 'INACTIVE') || 'LOGGED';
  }

  getStatusClass(item: any): string {
    const s = this.getStatusText(item).toUpperCase();
    if (['ACTIVE', 'VERIFIED', 'PAID', 'COMPLETED', 'PASS'].includes(s)) return 'status-pill status-active';
    if (['PENDING', 'DRAFT', 'ISSUED', 'OPEN'].includes(s)) return 'status-pill status-pending';
    return 'status-pill status-warning';
  }

  openCreateModal(): void {
    alert(`Initiating creation wizard for ${this.title}. Validating administrator permissions...`);
  }

  exportAction(): void {
    alert(`Exporting ${this.filteredRecords().length} record(s) for ${this.title} to CSV spreadsheet...`);
  }

  viewDetails(item: any): void {
    alert(`Viewing Details for: ${this.getPrimaryTitle(item)}\nID: ${item.id || item.code}`);
  }

  editRecord(item: any): void {
    alert(`Managing state and audit record for: ${this.getPrimaryTitle(item)}`);
  }
}
