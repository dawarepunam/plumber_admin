import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-bookings-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="bookings-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="badge-tag">Service Operations</div>
          <h1>Confirmed Bookings & Field Dispatch</h1>
          <p>Schedule, manage plumber dispatches, track advance payments, and monitor work orders.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" (click)="loadBookings()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
            Refresh
          </button>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div class="metrics-strip">
        <div class="metric-pill">
          <div class="metric-icon blue">📅</div>
          <div class="metric-info">
            <span class="label">Total Bookings</span>
            <strong class="value">{{ bookings().length }}</strong>
          </div>
        </div>
        <div class="metric-pill">
          <div class="metric-icon orange">⏳</div>
          <div class="metric-info">
            <span class="label">Scheduled / Pending</span>
            <strong class="value">{{ getStatusCount('SCHEDULED') + getStatusCount('PENDING') }}</strong>
          </div>
        </div>
        <div class="metric-pill">
          <div class="metric-icon green">⚡</div>
          <div class="metric-info">
            <span class="label">In Progress</span>
            <strong class="value">{{ getStatusCount('IN_PROGRESS') }}</strong>
          </div>
        </div>
        <div class="metric-pill">
          <div class="metric-icon purple">💰</div>
          <div class="metric-info">
            <span class="label">Total Advance Collected</span>
            <strong class="value">₹{{ getTotalAdvanceCollected() | number:'1.0-0' }}</strong>
          </div>
        </div>
      </div>

      <!-- Filters & Search Toolbar -->
      <div class="toolbar-card">
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" placeholder="Search by booking #, customer, address..." [(ngModel)]="searchTerm" (input)="filterBookings()" />
        </div>
        <div class="filter-group">
          <select [(ngModel)]="statusFilter" (change)="loadBookings()">
            <option value="">All Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select [(ngModel)]="dateFilter" (change)="filterBookings()">
            <option value="">All Dates</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="upcoming">Upcoming</option>
            <option value="past">Past</option>
          </select>
        </div>
      </div>

      <!-- Bookings Table -->
      <div class="table-container">
        <table class="enterprise-table">
          <thead>
            <tr>
              <th>Booking No. & Slot</th>
              <th>Customer</th>
              <th>Service Details</th>
              <th>Location</th>
              <th>Assigned Plumber</th>
              <th>Billing / Advance</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngIf="loading()">
              <td colspan="8" class="loading-state">
                <div class="spinner"></div>
                <span>Loading bookings & scheduling data...</span>
              </td>
            </tr>
            <tr *ngIf="!loading() && filteredBookings().length === 0">
              <td colspan="8" class="empty-state">
                <span class="empty-icon">📂</span>
                <p>No bookings found matching criteria</p>
              </td>
            </tr>
            <ng-container *ngFor="let b of filteredBookings()">
              <tr *ngIf="b.bookingNumber">
              <td>
                <div class="booking-ref">
                  <strong>{{ b.bookingNumber }}</strong>
                  <span class="slot-badge">{{ b.scheduledDate | date:'mediumDate' }} • {{ b.timeSlot || 'Immediate' }}</span>
                </div>
              </td>
              <td>
                <div class="cust-info">
                  <strong>{{ b.customer?.name || 'Walk-in / App User' }}</strong>
                  <span class="sub-text">{{ b.customer?.phone || 'N/A' }}</span>
                </div>
              </td>
              <td>
                <div class="service-detail">
                  <span class="service-name">{{ b.serviceCategory || 'Plumbing Service' }}</span>
                  <span class="problem-snippet">{{ b.problemDescription || 'General maintenance' }}</span>
                </div>
              </td>
              <td>
                <div class="loc-text" [title]="b.address">
                  <span>📍 {{ b.city || 'Pune' }}</span>
                  <small>{{ b.address || 'Viman Nagar / Kalyani Nagar' }}</small>
                </div>
              </td>
              <td>
                <div *ngIf="b.job?.plumber; else unassignedTpl" class="plumber-chip">
                  <span class="avatar">{{ (b.job.plumber.name || b.job.plumber.fullName || 'P').charAt(0) }}</span>
                  <div>
                    <strong>{{ b.job.plumber.name || b.job.plumber.fullName || 'Assigned Plumber' }}</strong>
                    <small>{{ b.job.plumber.phone }}</small>
                  </div>
                </div>
                <ng-template #unassignedTpl>
                  <button class="btn btn-xs btn-outline-warning" (click)="openAssignModal(b)">
                    + Assign Plumber
                  </button>
                </ng-template>
              </td>
              <td>
                <div class="billing-info">
                  <strong>₹{{ (b.totalAmount || b.estimatedAmount || b.service?.basePrice || 0) | number:'1.0-0' }}</strong>
                  <span class="advance-tag paid" style="background: #dcfce7; color: #15803d;">
                    ✓ 100% Paid
                  </span>
                </div>
              </td>
              <td>
                <span class="status-badge" [ngClass]="b.status?.toLowerCase()">
                  {{ b.status }}
                </span>
              </td>
              <td>
                <div class="action-buttons">
                  <button class="btn-icon" title="View Details" (click)="viewBookingDetails(b)">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  </button>
                  <button class="btn-icon" *ngIf="!b.job?.plumber" title="Dispatch Plumber" (click)="openAssignModal(b)">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7.5" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
                  </button>
                </div>
              </td>
              </tr>
            </ng-container>
          </tbody>
        </table>
      </div>

      <!-- Assign Plumber Modal -->
      <div class="modal-backdrop" *ngIf="showAssignModal">
        <div class="modal-card">
          <div class="modal-header">
            <h3>Assign Field Plumber to Booking</h3>
            <button class="btn-close" (click)="showAssignModal = false">×</button>
          </div>
          <div class="modal-body" *ngIf="selectedBooking">
            <div class="summary-box">
              <p><strong>Booking:</strong> {{ selectedBooking.bookingNumber }}</p>
              <p><strong>Customer:</strong> {{ selectedBooking.customer?.name }} ({{ selectedBooking.customer?.phone }})</p>
              <p><strong>Location:</strong> {{ selectedBooking.address }}, {{ selectedBooking.city }}</p>
            </div>

            <div class="form-group">
              <label>Select Certified Field Plumber *</label>
              <select [(ngModel)]="assignedPlumberId">
                <option value="">-- Choose Plumber --</option>
                <option *ngFor="let p of availablePlumbers()" [value]="p.id">
                  {{ p.name }} ({{ p.phone }}) - {{ p.rating || 4.8 }}★ - {{ p.status }}
                </option>
              </select>
            </div>

            <div class="form-group">
              <label>Dispatch Instructions & Safety Notes</label>
              <textarea [(ngModel)]="dispatchInstructions" rows="3" placeholder="e.g. Call customer 10 mins prior. Customer reported severe pipe leakage under kitchen sink."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showAssignModal = false">Cancel</button>
            <button class="btn btn-primary" [disabled]="!assignedPlumberId || dispatching()" (click)="confirmDispatch()">
              {{ dispatching() ? 'Dispatching...' : 'Confirm & Dispatch Plumber' }}
            </button>
          </div>
        </div>
      </div>

      <!-- View Booking Details Modal -->
      <div class="modal-backdrop" *ngIf="showDetailsModal">
        <div class="modal-card wide">
          <div class="modal-header">
            <h3>Booking #{{ selectedBooking?.bookingNumber }} Details</h3>
            <button class="btn-close" (click)="showDetailsModal = false">×</button>
          </div>
          <div class="modal-body" *ngIf="selectedBooking">
            <div class="details-grid">
              <div class="detail-section">
                <h4>Customer Information</h4>
                <div class="detail-row"><span class="k">Name:</span> <span class="v">{{ selectedBooking.customer?.name }}</span></div>
                <div class="detail-row"><span class="k">Phone:</span> <span class="v">{{ selectedBooking.customer?.phone }}</span></div>
                <div class="detail-row"><span class="k">Address:</span> <span class="v">{{ selectedBooking.address }}, {{ selectedBooking.city }}</span></div>
              </div>

              <div class="detail-section">
                <h4>Service & Schedule</h4>
                <div class="detail-row"><span class="k">Category:</span> <span class="v">{{ selectedBooking.serviceCategory }}</span></div>
                <div class="detail-row"><span class="k">Scheduled Date:</span> <span class="v">{{ selectedBooking.scheduledDate | date:'medium' }}</span></div>
                <div class="detail-row"><span class="k">Time Slot:</span> <span class="v">{{ selectedBooking.timeSlot || 'Immediate' }}</span></div>
                <div class="detail-row"><span class="k">Status:</span> <span class="v">{{ selectedBooking.status }}</span></div>
              </div>

              <div class="detail-section">
                <h4>Payment (100% Paid)</h4>
                <div class="detail-row"><span class="k">Total Estimation:</span> <span class="v">₹{{ selectedBooking.totalAmount | number:'1.2-2' }}</span></div>
                <div class="detail-row"><span class="k">Advance Required:</span> <span class="v">₹{{ selectedBooking.advanceRequired | number:'1.2-2' }}</span></div>
                <div class="detail-row"><span class="k">Advance Paid:</span> <span class="v highlight">₹{{ selectedBooking.advancePaid | number:'1.2-2' }}</span></div>
                <div class="detail-row"><span class="k">Payment Status:</span> <span class="v">{{ selectedBooking.advancePaymentStatus }}</span></div>
              </div>

              <div class="detail-section" *ngIf="selectedBooking.job">
                <h4>Associated Work Order / Job</h4>
                <div class="detail-row"><span class="k">Job No:</span> <span class="v"><strong>{{ selectedBooking.job.jobNumber }}</strong></span></div>
                <div class="detail-row"><span class="k">Plumber:</span> <span class="v">{{ selectedBooking.job.plumber?.name || 'Unassigned' }}</span></div>
                <div class="detail-row"><span class="k">Job Status:</span> <span class="v">{{ selectedBooking.job.status }}</span></div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showDetailsModal = false">Close</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .bookings-page {
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      .badge-tag {
        display: inline-block;
        padding: 0.2rem 0.6rem;
        background: #eff6ff;
        color: #2563eb;
        border-radius: 999px;
        font-size: 0.75rem;
        font-weight: 700;
        margin-bottom: 0.4rem;
      }
      h1 { font-size: 1.6rem; font-weight: 800; color: #0f172a; margin: 0; }
      p { color: #64748b; font-size: 0.88rem; margin: 0.25rem 0 0; }
    }
    .metrics-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }
    .metric-pill {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1rem 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      box-shadow: 0 1px 3px rgba(0,0,0,0.03);
      .metric-icon {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.3rem;
        &.blue { background: #eff6ff; }
        &.orange { background: #fff7ed; }
        &.green { background: #f0fdf4; }
        &.purple { background: #faf5ff; }
      }
      .metric-info {
        display: flex;
        flex-direction: column;
        .label { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
        .value { font-size: 1.35rem; color: #0f172a; font-weight: 800; }
      }
    }
    .toolbar-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 0.85rem 1.25rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .search-box {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 0.5rem 0.85rem;
      flex: 1;
      max-width: 400px;
      svg { color: #94a3b8; }
      input {
        border: none;
        background: transparent;
        outline: none;
        font-size: 0.88rem;
        width: 100%;
        color: #0f172a;
      }
    }
    .filter-group {
      display: flex;
      gap: 0.75rem;
      select {
        padding: 0.5rem 0.85rem;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        font-size: 0.85rem;
        color: #334155;
        outline: none;
        cursor: pointer;
      }
    }
    .table-container {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      overflow-x: auto;
      box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    }
    .enterprise-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.88rem;
      th {
        background: #f8fafc;
        color: #475569;
        font-weight: 700;
        font-size: 0.78rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        padding: 0.85rem 1rem;
        border-bottom: 1px solid #e2e8f0;
      }
      td {
        padding: 1rem;
        border-bottom: 1px solid #f1f5f9;
        color: #1e293b;
        vertical-align: middle;
      }
      tr:last-child td { border-bottom: none; }
      tr:hover td { background: #fafcff; }
    }
    .booking-ref {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      strong { font-weight: 700; color: #0284c7; }
      .slot-badge { font-size: 0.75rem; color: #64748b; }
    }
    .cust-info, .service-detail, .loc-text, .billing-info {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      strong { font-weight: 600; color: #0f172a; }
      .sub-text, small, .problem-snippet { font-size: 0.78rem; color: #64748b; }
      .problem-snippet { max-width: 180px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    }
    .advance-tag {
      font-size: 0.72rem;
      color: #b45309;
      background: #fef3c7;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      font-weight: 600;
      width: fit-content;
      &.paid { background: #dcfce7; color: #15803d; }
    }
    .plumber-chip {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      .avatar {
        width: 28px;
        height: 28px;
        background: #0284c7;
        color: #ffffff;
        font-weight: 700;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.75rem;
      }
      strong { font-size: 0.82rem; color: #0f172a; display: block; }
      small { font-size: 0.72rem; color: #64748b; display: block; }
    }
    .status-badge {
      display: inline-block;
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      &.scheduled { background: #eff6ff; color: #2563eb; }
      &.in_progress { background: #fef3c7; color: #d97706; }
      &.completed { background: #f0fdf4; color: #16a34a; }
      &.cancelled { background: #fef2f2; color: #dc2626; }
    }
    .action-buttons {
      display: flex;
      gap: 0.4rem;
    }
    .btn-icon {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: #475569;
      transition: all 0.2s;
      &:hover { background: #0284c7; color: #ffffff; border-color: #0284c7; }
    }
    .btn {
      padding: 0.55rem 1rem;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      border: none;
      transition: all 0.2s;
      &.btn-primary { background: #0284c7; color: #ffffff; &:hover { background: #0369a1; } }
      &.btn-secondary { background: #ffffff; color: #334155; border: 1px solid #cbd5e1; &:hover { background: #f8fafc; } }
      &.btn-xs { padding: 0.3rem 0.6rem; font-size: 0.75rem; }
      &.btn-outline-warning {
        background: #fffbeb;
        border: 1px solid #fde68a;
        color: #b45309;
        font-weight: 700;
        &:hover { background: #fef3c7; }
      }
    }
    .loading-state, .empty-state {
      text-align: center;
      padding: 3rem 1rem;
      color: #64748b;
      .spinner {
        width: 28px;
        height: 28px;
        border: 3px solid #e2e8f0;
        border-top-color: #0284c7;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
        margin: 0 auto 0.5rem;
      }
      .empty-icon { font-size: 2.2rem; display: block; margin-bottom: 0.5rem; }
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    .modal-card {
      background: #ffffff;
      border-radius: 14px;
      width: 90%;
      max-width: 520px;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);
      overflow: hidden;
      &.wide { max-width: 720px; }
    }
    .modal-header {
      padding: 1.25rem 1.5rem;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      h3 { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin: 0; }
      .btn-close {
        background: transparent;
        border: none;
        font-size: 1.5rem;
        cursor: pointer;
        color: #64748b;
        line-height: 1;
      }
    }
    .modal-body {
      padding: 1.5rem;
      max-height: 70vh;
      overflow-y: auto;
    }
    .modal-footer {
      padding: 1rem 1.5rem;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
    }
    .summary-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 0.85rem 1rem;
      margin-bottom: 1.25rem;
      p { margin: 0.25rem 0; font-size: 0.85rem; color: #334155; }
    }
    .form-group {
      margin-bottom: 1.1rem;
      label { display: block; font-size: 0.82rem; font-weight: 700; color: #334155; margin-bottom: 0.4rem; }
      select, textarea {
        width: 100%;
        padding: 0.6rem 0.85rem;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.85rem;
        outline: none;
        &:focus { border-color: #0284c7; }
      }
    }
    .details-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1.25rem;
    }
    .detail-section {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 1rem;
      h4 { margin: 0 0 0.75rem; font-size: 0.88rem; font-weight: 700; color: #0284c7; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.4rem; }
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.4rem;
      font-size: 0.82rem;
      .k { color: #64748b; font-weight: 500; }
      .v { color: #0f172a; font-weight: 600; text-align: right; }
      .highlight { color: #16a34a; font-weight: 700; }
    }
  `]
})
export class BookingsManagementComponent implements OnInit {
  bookings = signal<any[]>([]);
  filteredBookings = signal<any[]>([]);
  availablePlumbers = signal<any[]>([]);
  loading = signal<boolean>(false);
  dispatching = signal<boolean>(false);

  searchTerm = '';
  statusFilter = '';
  dateFilter = '';

  showAssignModal = false;
  showDetailsModal = false;
  selectedBooking: any = null;
  assignedPlumberId = '';
  dispatchInstructions = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadBookings();
    this.loadAvailablePlumbers();
  }

  loadBookings(): void {
    this.loading.set(true);
    this.api.getBookings({ status: this.statusFilter, search: this.searchTerm, dateFilter: this.dateFilter }).subscribe({
      next: (res) => {
        const clean = (res || []).filter((b: any) => b && String(b.bookingNumber || '').trim().length > 0);
        this.bookings.set(clean);
        this.filterBookings();
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  loadAvailablePlumbers(): void {
    this.api.getPlumbers().subscribe({
      next: (res: any) => {
        const list = Array.isArray(res) ? res : (res?.items || []);
        this.availablePlumbers.set(list);
      }
    });
  }

  filterBookings(): void {
    const term = this.searchTerm.toLowerCase().trim();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000;

    const list = this.bookings().filter((b) => {
      if (!b || !b.bookingNumber) return false;
      if (this.dateFilter) {
        const d = new Date(b.scheduledDate || b.createdAt || Date.now()).getTime();
        if (this.dateFilter === 'today' && (d < startOfToday || d >= endOfToday)) return false;
        if (this.dateFilter === 'week' && d < startOfToday - 7 * 86400000) return false;
        if (this.dateFilter === 'month' && d < startOfToday - 30 * 86400000) return false;
        if (this.dateFilter === 'upcoming' && d < startOfToday) return false;
        if (this.dateFilter === 'past' && d >= startOfToday) return false;
      }
      if (!term) return true;
      return (
        b.bookingNumber?.toLowerCase().includes(term) ||
        b.customer?.name?.toLowerCase().includes(term) ||
        b.customer?.phone?.includes(term) ||
        b.address?.toLowerCase().includes(term) ||
        b.serviceCategory?.toLowerCase().includes(term)
      );
    });
    this.filteredBookings.set(list);
  }

  getStatusCount(status: string): number {
    return this.bookings().filter(b => b.status === status).length;
  }

  getTotalAdvanceCollected(): number {
    return this.bookings().reduce((sum, b) => sum + (Number(b.advancePaid) || 0), 0);
  }

  openAssignModal(booking: any): void {
    this.selectedBooking = booking;
    this.assignedPlumberId = booking.job?.plumberId || '';
    this.dispatchInstructions = '';
    this.showAssignModal = true;
  }

  confirmDispatch(): void {
    if (!this.selectedBooking || !this.assignedPlumberId) return;
    this.dispatching.set(true);

    if (this.selectedBooking.job?.id) {
      this.api.assignJobPlumber(this.selectedBooking.job.id, this.assignedPlumberId, this.dispatchInstructions).subscribe({
        next: () => {
          this.dispatching.set(false);
          this.showAssignModal = false;
          this.loadBookings();
        },
        error: () => this.dispatching.set(false)
      });
    } else {
      // Re-fetch booking details to ensure job reference is populated
      this.api.getBookingById(this.selectedBooking.id).subscribe({
        next: (fresh) => {
          if (fresh.job?.id) {
            this.api.assignJobPlumber(fresh.job.id, this.assignedPlumberId, this.dispatchInstructions).subscribe({
              next: () => {
                this.dispatching.set(false);
                this.showAssignModal = false;
                this.loadBookings();
              },
              error: () => this.dispatching.set(false)
            });
          } else {
            this.dispatching.set(false);
            this.showAssignModal = false;
          }
        },
        error: () => this.dispatching.set(false)
      });
    }
  }

  viewBookingDetails(booking: any): void {
    this.selectedBooking = booking;
    this.showDetailsModal = true;
  }
}
