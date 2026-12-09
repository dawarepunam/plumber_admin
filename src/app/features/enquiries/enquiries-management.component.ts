import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-enquiries-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="enquiries-container">
      @if (toastMessage()) {
        <div class="toast-banner">
          <span>✓ {{ toastMessage() }}</span>
          <button (click)="toastMessage.set(null)">✕</button>
        </div>
      }

      <!-- Page Header -->
      <div class="page-header">
        <div>
          <h2>Customer Enquiries & Service Requests</h2>
          <p class="subtitle">Process customer service requests, review site inspection needs, draft quotations, and dispatch bookings</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-outline" (click)="loadEnquiries()">🔄 Refresh</button>
          <button class="btn btn-primary" (click)="openNewRequestModal()">+ New Customer Request</button>
        </div>
      </div>

      <!-- Filters Toolbar -->
      <div class="filters-bar">
        <div class="search-box">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event); onFilterChange()"
            placeholder="Search by Enquiry ID, customer name, mobile..."
          />
        </div>

        <div class="filter-controls">
          <div class="select-item">
            <label>Status:</label>
            <select [ngModel]="selectedStatus()" (ngModelChange)="selectedStatus.set($event); onFilterChange()">
              <option value="ALL">All Statuses</option>
              <option value="NEW">New Requests</option>
              <option value="CONTACTED">Customer Contacted</option>
              <option value="QUOTATION_SENT">Quotation Sent</option>
              <option value="CONVERTED">Converted to Booking</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div class="select-item">
            <label>Priority:</label>
            <select [ngModel]="selectedPriority()" (ngModelChange)="selectedPriority.set($event); onFilterChange()">
              <option value="ALL">All Priorities</option>
              <option value="EMERGENCY">Emergency (Urgent)</option>
              <option value="HIGH">High Priority</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <button class="btn-reset" (click)="clearFilters()">Reset</button>
        </div>
      </div>

      <!-- Enquiries Table -->
      <div class="table-card">
        @if (isLoading()) {
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Loading customer service requests...</span>
          </div>
        } @else {
          <table class="crm-table">
            <thead>
              <tr>
                <th>Enquiry ID</th>
                <th>Customer Info</th>
                <th>Service Requested</th>
                <th>Problem Description</th>
                <th>Location Area</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Submitted Date</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (enq of enquiries(); track enq.id) {
                <tr (click)="openDetailModal(enq)">
                  <td><code>{{ enq.enquiryNumber }}</code></td>
                  <td>
                    <div class="customer-info">
                      <strong>{{ enq.customer?.fullName || 'Customer' }}</strong>
                      <small>📞 {{ enq.customer?.phone || 'No Phone' }}</small>
                    </div>
                  </td>
                  <td>{{ enq.serviceName || enq.service?.name || 'General Plumbing' }}</td>
                  <td>
                    <div class="desc-cell" [title]="enq.description">
                      {{ enq.description }}
                    </div>
                  </td>
                  <td>📍 {{ enq.locationArea }}</td>
                  <td>
                    <span class="priority-pill" [class]="enq.priority?.toLowerCase()">
                      {{ enq.priority }}
                    </span>
                  </td>
                  <td>
                    <span class="status-pill" [class.converted]="enq.status === 'CONVERTED'">
                      {{ enq.status }}
                    </span>
                  </td>
                  <td><small>{{ enq.createdAt | date:'short' }}</small></td>
                  <td class="text-right" (click)="$event.stopPropagation()">
                    <div class="actions-cell">
                      <button class="btn-sm btn-call" (click)="callCustomer(enq.customer?.phone)" title="Call Customer">📞</button>
                      <button class="btn-sm btn-wa" (click)="whatsappCustomer(enq.customer?.phone, enq.customer?.fullName)" title="WhatsApp">💬</button>
                      <button class="btn-sm btn-quote" (click)="createQuotationFromEnquiry(enq)" title="Draft Itemized Quotation">📑 Quote</button>
                      @if (enq.status !== 'CONVERTED') {
                        <button class="btn-sm btn-convert" (click)="convertToBooking(enq.id)" title="Convert Directly to Booking">⚡ Convert</button>
                      }
                    </div>
                  </td>
                </tr>
              }

              @if (!enquiries().length) {
                <tr>
                  <td colspan="9" class="empty-cell">No customer enquiries found matching the selected filters.</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- DETAIL MODAL -->
      @if (selectedEnquiry()) {
        <div class="modal-backdrop" (click)="selectedEnquiry.set(null)">
          <div class="modal-dialog" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Enquiry Details: {{ selectedEnquiry()?.enquiryNumber }}</h3>
              <button class="close-btn" (click)="selectedEnquiry.set(null)">✕</button>
            </div>
            <div class="modal-body">
              <div class="detail-grid">
                <div><strong>Customer:</strong> {{ selectedEnquiry()?.customer?.fullName }} ({{ selectedEnquiry()?.customer?.phone }})</div>
                <div><strong>Service:</strong> {{ selectedEnquiry()?.serviceName }}</div>
                <div><strong>Location:</strong> {{ selectedEnquiry()?.locationArea }}</div>
                <div><strong>Priority:</strong> {{ selectedEnquiry()?.priority }}</div>
                <div class="full-width"><strong>Description:</strong> {{ selectedEnquiry()?.description }}</div>
              </div>

              <div class="form-group" style="margin-top: 1rem;">
                <label>Update Status</label>
                <select [(ngModel)]="newStatus">
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="QUOTATION_SENT">QUOTATION_SENT</option>
                  <option value="CONVERTED">CONVERTED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>

              <div class="form-group">
                <label>Add Internal Follow-Up Note</label>
                <textarea [(ngModel)]="internalNote" rows="3" placeholder="Customer confirmed water leakage behind washbasin. Scheduled visit for 2 PM..."></textarea>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-outline" (click)="selectedEnquiry.set(null)">Close</button>
              <button class="btn btn-primary" (click)="saveStatusUpdate()">Save Update</button>
            </div>
          </div>
        </div>
      }

      <!-- NEW CUSTOMER REQUEST MODAL -->
      @if (showNewRequestModal()) {
        <div class="modal-backdrop" (click)="showNewRequestModal.set(false)">
          <div class="modal-dialog" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Create Customer Service Request</h3>
              <button class="close-btn" (click)="showNewRequestModal.set(false)">✕</button>
            </div>
            <form (ngSubmit)="submitCustomerRequest()">
              <div class="modal-body">
                <div class="form-group">
                  <label>Customer Mobile Number *</label>
                  <input type="text" [(ngModel)]="newRequestForm.phone" name="phone" required placeholder="+91 98220 12345" />
                </div>
                <div class="form-group">
                  <label>Customer Full Name *</label>
                  <input type="text" [(ngModel)]="newRequestForm.fullName" name="fullName" required placeholder="e.g. Ramesh Kulkarni" />
                </div>
                <div class="form-group">
                  <label>Service Type</label>
                  <input type="text" [(ngModel)]="newRequestForm.serviceName" name="serviceName" placeholder="Pipe Leakage / Drain Unclogging" />
                </div>
                <div class="form-group">
                  <label>Problem Description *</label>
                  <textarea [(ngModel)]="newRequestForm.description" name="description" rows="3" required placeholder="Describe problem, leaking fixtures, water pressure..."></textarea>
                </div>
                <div class="form-group">
                  <label>Area / Locality</label>
                  <input type="text" [(ngModel)]="newRequestForm.locationArea" name="locationArea" placeholder="Viman Nagar, Pune" />
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-outline" (click)="showNewRequestModal.set(false)">Cancel</button>
                <button type="submit" class="btn btn-primary">Create Request</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .enquiries-container { display: flex; flex-direction: column; gap: 1.25rem; font-family: 'Inter', sans-serif; color: #1e293b; }
    .toast-banner { background: #0284c7; color: white; padding: 0.75rem 1.25rem; border-radius: 8px; display: flex; justify-content: space-between; font-weight: 600; }
    .page-header { display: flex; justify-content: space-between; align-items: center; background: white; padding: 1.25rem 1.5rem; border-radius: 12px; border: 1px solid #e2e8f0; }
    .page-header h2 { margin: 0; font-size: 1.35rem; color: #0f172a; }
    .subtitle { margin: 0.25rem 0 0; font-size: 0.8125rem; color: #64748b; }
    .header-actions { display: flex; gap: 0.75rem; }
    .btn { padding: 0.5rem 1rem; border-radius: 8px; font-weight: 600; font-size: 0.8125rem; cursor: pointer; border: none; }
    .btn-primary { background: linear-gradient(135deg, #0284c7 0%, #2563eb 100%); color: white; }
    .btn-outline { background: white; border: 1px solid #cbd5e1; color: #334155; }
    .filters-bar { display: flex; justify-content: space-between; background: white; padding: 0.75rem 1.25rem; border-radius: 10px; border: 1px solid #e2e8f0; }
    .search-box { position: relative; width: 340px; }
    .search-box input { width: 100%; height: 36px; padding: 0 1rem 0 2.2rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.8125rem; }
    .search-icon { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 0.8125rem; }
    .filter-controls { display: flex; gap: 0.75rem; align-items: center; }
    .select-item { display: flex; align-items: center; gap: 0.35rem; font-size: 0.75rem; color: #64748b; font-weight: 600; }
    .select-item select { height: 36px; padding: 0 0.5rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.78125rem; }
    .btn-reset { height: 36px; padding: 0 0.75rem; border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer; }
    .table-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
    .crm-table { width: 100%; border-collapse: collapse; font-size: 0.8125rem; }
    .crm-table th { background: #f8fafc; padding: 0.75rem 1rem; text-align: left; font-weight: 700; color: #475569; font-size: 0.75rem; border-bottom: 1px solid #e2e8f0; }
    .crm-table td { padding: 0.75rem 1rem; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .crm-table tr:hover { background: #f8fafc; cursor: pointer; }
    .customer-info { display: flex; flex-direction: column; gap: 0.15rem; }
    .customer-info strong { color: #0f172a; }
    .customer-info small { color: #64748b; font-size: 0.71875rem; }
    .desc-cell { max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #475569; }
    .priority-pill { font-size: 0.625rem; font-weight: 700; padding: 0.15rem 0.45rem; border-radius: 4px; text-transform: uppercase; }
    .priority-pill.emergency { background: #fee2e2; color: #b91c1c; }
    .priority-pill.high { background: #ffedd5; color: #c2410c; }
    .priority-pill.medium { background: #fef3c7; color: #b45309; }
    .priority-pill.low { background: #f1f5f9; color: #64748b; }
    .status-pill { font-size: 0.6875rem; font-weight: 600; padding: 0.15rem 0.45rem; border-radius: 4px; background: #f1f5f9; color: #475569; }
    .status-pill.converted { background: #dcfce7; color: #15803d; }
    .actions-cell { display: flex; gap: 0.35rem; justify-content: flex-end; }
    .btn-sm { padding: 0.25rem 0.5rem; font-size: 0.71875rem; font-weight: 600; border-radius: 4px; border: 1px solid #cbd5e1; background: white; cursor: pointer; }
    .btn-sm.btn-quote { background: #f0f9ff; color: #0369a1; border-color: #bae6fd; }
    .btn-sm.btn-convert { background: #dcfce7; color: #166534; border-color: #86efac; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); z-index: 2000; display: flex; align-items: center; justify-content: center; }
    .modal-dialog { background: white; border-radius: 12px; width: 480px; max-width: 90vw; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); }
    .modal-header { display: flex; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid #e2e8f0; h3 { margin: 0; font-size: 1.05rem; } .close-btn { background: none; border: none; font-size: 1rem; cursor: pointer; } }
    .modal-body { padding: 1.25rem; display: flex; flex-direction: column; gap: 0.875rem; }
    .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; font-size: 0.8125rem; .full-width { grid-column: span 2; } }
    .form-group { display: flex; flex-direction: column; gap: 0.35rem; label { font-size: 0.75rem; font-weight: 600; color: #475569; } input, select, textarea { padding: 0.5rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.8125rem; } }
    .modal-footer { padding: 0.75rem 1.25rem; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 0.5rem; }
    .empty-cell { text-align: center; padding: 3rem 1rem; color: #94a3b8; font-style: italic; }
  `]
})
export class EnquiriesManagementComponent implements OnInit {
  enquiries = signal<any[]>([]);
  isLoading = signal(true);
  searchQuery = signal('');
  selectedStatus = signal('ALL');
  selectedPriority = signal('ALL');
  toastMessage = signal<string | null>(null);

  selectedEnquiry = signal<any | null>(null);
  newStatus = 'CONTACTED';
  internalNote = '';

  showNewRequestModal = signal(false);
  newRequestForm = {
    phone: '',
    fullName: '',
    serviceName: 'Water Leakage Inspection & Repair',
    description: '',
    locationArea: 'Viman Nagar, Pune',
  };

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadEnquiries();
  }

  loadEnquiries(): void {
    this.isLoading.set(true);
    this.apiService.getEnquiries({
      status: this.selectedStatus() !== 'ALL' ? this.selectedStatus() : undefined,
      priority: this.selectedPriority() !== 'ALL' ? this.selectedPriority() : undefined,
      search: this.searchQuery(),
    }).subscribe({
      next: (data) => {
        this.enquiries.set(data);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  onFilterChange(): void {
    this.loadEnquiries();
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.selectedStatus.set('ALL');
    this.selectedPriority.set('ALL');
    this.loadEnquiries();
  }

  callCustomer(phone?: string): void {
    if (phone) window.open(`tel:${phone}`, '_self');
  }

  whatsappCustomer(phone?: string, name?: string): void {
    if (!phone) return;
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hello ${name || 'Customer'}, this is AquaPro regarding your service enquiry.`);
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
  }

  createQuotationFromEnquiry(enq: any): void {
    this.router.navigate(['/quotations'], {
      queryParams: { enquiryId: enq.id, customerId: enq.customerId, serviceName: enq.serviceName, new: 'true' }
    });
  }

  convertToBooking(id: string): void {
    if (!confirm('Convert this enquiry into a confirmed booking?')) return;
    this.apiService.convertEnquiryToBooking(id).subscribe({
      next: () => {
        this.showToast('Enquiry converted to confirmed booking successfully!');
        this.loadEnquiries();
      }
    });
  }

  openDetailModal(enq: any): void {
    this.selectedEnquiry.set(enq);
    this.newStatus = enq.status;
    this.internalNote = '';
  }

  saveStatusUpdate(): void {
    const enq = this.selectedEnquiry();
    if (!enq) return;

    this.apiService.updateEnquiryStatus(enq.id, this.newStatus, this.internalNote).subscribe({
      next: () => {
        this.showToast('Enquiry status updated successfully.');
        this.selectedEnquiry.set(null);
        this.loadEnquiries();
      }
    });
  }

  openNewRequestModal(): void {
    this.showNewRequestModal.set(true);
  }

  submitCustomerRequest(): void {
    // Check or create customer, then submit request
    this.apiService.createCustomer({
      fullName: this.newRequestForm.fullName,
      phone: this.newRequestForm.phone,
      city: 'Pune',
      area: this.newRequestForm.locationArea,
    }).subscribe({
      next: (cust) => {
        this.apiService.createCustomerRequest({
          customerId: cust.id,
          serviceName: this.newRequestForm.serviceName,
          description: this.newRequestForm.description,
          locationArea: this.newRequestForm.locationArea,
          priority: 'HIGH',
        }).subscribe({
          next: () => {
            this.showToast('New service request created successfully!');
            this.showNewRequestModal.set(false);
            this.loadEnquiries();
          }
        });
      }
    });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }
}