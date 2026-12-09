import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-quotations-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="quotations-container">
      @if (toastMessage()) {
        <div class="toast-banner">
          <span>✓ {{ toastMessage() }}</span>
          <button (click)="toastMessage.set(null)">✕</button>
        </div>
      }

      <!-- Page Header -->
      <div class="page-header">
        <div>
          <h2>Quotation Builder & Formal Estimates</h2>
          <p class="subtitle">Draft itemized estimates, calculate GST and advance requirements, send to customers, and track approvals</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-outline" (click)="loadQuotations(); loadPendingEnquiries()">🔄 Refresh</button>
          <button class="btn btn-primary" (click)="openCreateModal()">+ Create New Quotation</button>
        </div>
      </div>

      <!-- INCOMING CUSTOMER REQUESTS WAITING FOR QUOTATION -->
      @if (pendingEnquiries().length > 0) {
        <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:12px; padding:1rem 1.25rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
            <div>
              <h3 style="margin:0; font-size:0.95rem; color:#1e3a8a;">📩 Incoming Customer Requests Waiting for Quotation ({{ pendingEnquiries().length }})</h3>
              <small style="color:#3b82f6;">Customer ने पाठवलेल्या नवीन Requests — लगेच तपासून Quotation पाठवा:</small>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:0.5rem;">
            @for (enq of pendingEnquiries(); track enq.id) {
              <div style="background:white; border:1px solid #dbeafe; border-radius:8px; padding:0.75rem 1rem; display:flex; justify-content:space-between; align-items:center; gap:1rem;">
                <div style="flex:1;">
                  <div style="display:flex; align-items:center; gap:0.5rem;">
                    <code>{{ enq.enquiryNumber }}</code>
                    <strong>{{ enq.customer?.fullName || 'Customer' }}</strong>
                    <small style="color:#64748b;">({{ enq.customer?.phone }})</small>
                    <span class="status-pill sent">{{ enq.priority }}</span>
                  </div>
                  <div style="font-size:0.8125rem; color:#0f172a; margin-top:4px;">
                    <strong>Service:</strong> {{ enq.serviceName || enq.service?.name || 'Plumbing Service' }} • 📍 {{ enq.locationArea }}
                  </div>
                  <div style="font-size:0.75rem; color:#475569; margin-top:2px;">
                    {{ enq.description }}
                  </div>
                </div>
                <div style="display:flex; gap:0.5rem; align-items:center;">
                  <button class="btn btn-outline" style="white-space:nowrap;" (click)="selectedEnquiryDetail.set(enq)">
                    👁️ View Request Details
                  </button>
                  <button class="btn btn-primary" style="white-space:nowrap;" (click)="draftQuotationFromEnquiry(enq)">
                    📝 Create Quotation
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Filters Toolbar -->
      <div class="filters-bar">
        <div class="search-box">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event); loadQuotations()"
            placeholder="Search by quote number, customer name, mobile..."
          />
        </div>

        <div class="filter-controls">
          <div class="select-item">
            <label>Status:</label>
            <select [ngModel]="selectedStatus()" (ngModelChange)="selectedStatus.set($event); loadQuotations()">
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SENT">Sent to Customer</option>
              <option value="ACCEPTED">Customer Approved</option>
              <option value="REJECTED">Declined</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Quotations Table -->
      <div class="table-card">
        @if (isLoading()) {
          <div class="loading-state">
            <div class="spinner"></div>
            <span>Loading quotations...</span>
          </div>
        } @else {
          <table class="crm-table">
            <thead>
              <tr>
                <th>Quotation No.</th>
                <th>Customer Name</th>
                <th>Subtotal</th>
                <th>GST / Tax (18%)</th>
                <th>Grand Total</th>
                <th>30% Advance Due</th>
                <th>Valid Until</th>
                <th>Status</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (q of quotations(); track q.id) {
                <tr (click)="openPreview(q)">
                  <td><code>{{ q.quotationNumber }}</code></td>
                  <td>
                    <strong>{{ q.customer?.fullName }}</strong>
                    <small style="display:block; color:#64748b;">📞 {{ q.customer?.phone }}</small>
                  </td>
                  <td>₹{{ q.subTotal | number:'1.2-2' }}</td>
                  <td>₹{{ q.taxAmount | number:'1.2-2' }}</td>
                  <td><strong style="color:#0f172a; font-size:0.9rem;">₹{{ q.totalAmount | number:'1.2-2' }}</strong></td>
                  <td><span class="advance-tag">₹{{ (q.totalAmount * 0.3) | number:'1.2-2' }}</span></td>
                  <td><small>{{ q.validUntil | date:'mediumDate' }}</small></td>
                  <td>
                    <span class="status-pill" [class.accepted]="q.status === 'ACCEPTED'" [class.sent]="q.status === 'SENT'" [class.rejected]="q.status === 'REJECTED'">
                      {{ q.status === 'REJECTED' ? 'CHANGES REQUESTED' : q.status }}
                    </span>
                    @if (q.status === 'REJECTED' && q.termsConditions) {
                      <small style="display:block; color:#b91c1c; font-size:10px; max-width:180px; margin-top:3px;">
                        {{ q.termsConditions }}
                      </small>
                    }
                  </td>
                  <td class="text-right" (click)="$event.stopPropagation()">
                    <div class="actions-cell">
                      <button class="btn-sm" (click)="openPreview(q)" title="View Quotation">👁️ Preview</button>
                      @if (q.status === 'DRAFT') {
                        <button class="btn-sm btn-book" (click)="sendDraftQuotation(q)" title="Send Quotation to Customer App">📤 Send</button>
                      }
                      @if (q.status === 'SENT') {
                        <button class="btn-sm btn-book" style="background:#0369a1;" (click)="sendDraftQuotation(q)" title="Re-send Quotation Popup to Customer App">📤 Re-send</button>
                      }
                      @if (q.status === 'SENT' || q.status === 'REJECTED' || q.status === 'DRAFT') {
                        <button class="btn-sm" style="background:#fff7ed; color:#c2410c; border:1px solid #fed7aa;" (click)="openReviseModal(q)" title="Revise & Re-send Quotation">✏️ Revise</button>
                      }
                      @if (q.status === 'SENT') {
                        <button class="btn-sm btn-approve" (click)="simulateCustomerApproval(q)" title="Simulate Customer App Approval">✓ Approve</button>
                      }
                      @if (q.status === 'ACCEPTED' && !q.booking) {
                        <button class="btn-sm btn-book" (click)="createBookingFromQuotation(q)" title="Convert to Confirmed Booking">+ Book</button>
                      }
                    </div>
                  </td>
                </tr>
              }

              @if (!quotations().length) {
                <tr>
                  <td colspan="9" class="empty-cell">No quotations found matching the query.</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- CREATE / REVISE QUOTATION MODAL -->
      @if (showCreateModal()) {
        <div class="modal-backdrop" (click)="showCreateModal.set(false)">
          <div class="modal-dialog modal-lg" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>{{ editingQuotationId() ? 'Revise & Re-send Quotation ✏️' : 'Draft Professional Itemized Quotation' }}</h3>
              <button class="close-btn" (click)="showCreateModal.set(false)">✕</button>
            </div>
            <form (ngSubmit)="submitQuotation()">
              <div class="modal-body">
                @if (customerRevisionReason()) {
                  <div style="background:#fef2f2; border:1px solid #fecaca; padding:10px 14px; border-radius:8px; margin-bottom:14px;">
                    <strong style="color:#991b1b; font-size:12px;">💬 Customer Disagreement / Revision Reason:</strong>
                    <div style="color:#b91c1c; font-size:13px; margin-top:4px;">{{ customerRevisionReason() }}</div>
                  </div>
                }

                <div class="form-row">
                  <div class="form-group">
                    <label>Select Customer *</label>
                    <select [(ngModel)]="quoteForm.customerId" name="customerId" [disabled]="!!editingQuotationId()" required>
                      @for (c of customersList(); track c.id) {
                        <option [value]="c.id">{{ c.fullName }} ({{ c.phone }})</option>
                      }
                    </select>
                  </div>
                  <div class="form-group">
                    <label>Validity (Days)</label>
                    <input type="number" [(ngModel)]="quoteForm.validDays" name="validDays" value="14" />
                  </div>
                </div>

                @if (editingQuotationId()) {
                  <div class="form-group" style="margin-bottom: 12px;">
                    <label>Admin Response / Explanation to Customer</label>
                    <input type="text" [(ngModel)]="quoteForm.adminNote" name="adminNote" placeholder="e.g. Discount applied and material charges reduced as discussed." />
                  </div>
                }

                <div class="items-header">
                  <h4>Work Scope & Material Line Items</h4>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-sm btn-outline" (click)="loadStandardTemplate('basic')">🚰 Basic Preset</button>
                    <button type="button" class="btn btn-sm btn-outline" (click)="loadStandardTemplate('pipe')">🔧 Concealed Pipe Preset</button>
                    <button type="button" class="btn btn-sm btn-outline" (click)="loadStandardTemplate('drain')">🪠 Drain Snaking Preset</button>
                    <button type="button" class="btn btn-sm btn-primary" (click)="addItem()">+ Add Item</button>
                  </div>
                </div>

                @for (item of quoteForm.items; track $index; let i = $index) {
                  <div class="item-row">
                    <input type="text" [(ngModel)]="item.description" [name]="'desc_' + i" placeholder="Description (e.g. CPVC pipe leakage repair)" style="flex:2;" required />
                    <input type="number" [(ngModel)]="item.quantity" [name]="'qty_' + i" placeholder="Qty" style="width:70px;" min="1" (input)="recalc()" required />
                    <input type="number" [(ngModel)]="item.unitPrice" [name]="'rate_' + i" placeholder="Rate (₹)" style="width:110px;" min="0" (input)="recalc()" required />
                    <strong style="min-width:80px; text-align:right;">₹{{ (item.quantity * item.unitPrice) || 0 }}</strong>
                    @if (quoteForm.items.length > 1) {
                      <button type="button" class="btn-remove" (click)="removeItem(i)">✕</button>
                    }
                  </div>
                }

                <div class="totals-summary-box">
                  <div><span>Subtotal:</span> <strong>₹{{ calculatedSubtotal() | number:'1.2-2' }}</strong></div>
                  <div><span>Discount:</span> <strong>-₹{{ quoteForm.discountAmount | number:'1.2-2' }}</strong></div>
                  <div><span>GST / Applicable Tax (18%):</span> <strong>₹{{ calculatedTax() | number:'1.2-2' }}</strong></div>
                  <div class="grand-total"><span>Grand Total:</span> <strong>₹{{ calculatedGrandTotal() | number:'1.2-2' }}</strong></div>
                  <div class="advance-total"><span>30% Advance Due on Acceptance:</span> <strong>₹{{ (calculatedGrandTotal() * 0.3) | number:'1.2-2' }}</strong></div>
                </div>
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-outline" (click)="showCreateModal.set(false)">Cancel</button>
                @if (editingQuotationId()) {
                  <button type="submit" class="btn btn-primary">Update & Re-send to Customer 📤</button>
                } @else {
                  <button type="button" class="btn btn-outline" style="border-color:#0284c7; color:#0284c7;" (click)="submitQuotation('DRAFT')">💾 Save Quotation (Draft)</button>
                  <button type="button" class="btn btn-primary" (click)="submitQuotation('SENT')">📤 Create & Send to Customer</button>
                }
              </div>
            </form>
          </div>
        </div>
      }

      <!-- PREVIEW MODAL -->
      @if (previewQuote()) {
        <div class="modal-backdrop" (click)="previewQuote.set(null)">
          <div class="modal-dialog modal-lg" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>AquaPro Formal Estimate: {{ previewQuote()?.quotationNumber }}</h3>
              <button class="close-btn" (click)="previewQuote.set(null)">✕</button>
            </div>
            <div class="modal-body printable-invoice">
              <div class="inv-header">
                <div>
                  <h2 style="margin:0; color:#0284c7;">AquaPro Technologies</h2>
                  <small>Central Service Hub, Viman Nagar, Pune • 1800-AQUAPRO</small>
                </div>
                <div style="text-align:right;">
                  <strong>{{ previewQuote()?.quotationNumber }}</strong>
                  <small style="display:block;">Date: {{ previewQuote()?.createdAt | date:'mediumDate' }}</small>
                  <small>Valid Until: {{ previewQuote()?.validUntil | date:'mediumDate' }}</small>
                </div>
              </div>

              <div class="customer-bill-to">
                <strong>Estimate Prepared For:</strong>
                <div>{{ previewQuote()?.customer?.fullName }}</div>
                <div>📞 {{ previewQuote()?.customer?.phone }} • 📧 {{ previewQuote()?.customer?.email }}</div>
                <div>📍 {{ previewQuote()?.customer?.city }}, {{ previewQuote()?.customer?.area }}</div>
              </div>

              <table class="items-table">
                <thead>
                  <tr>
                    <th>Item Description</th>
                    <th>Qty</th>
                    <th>Unit Rate</th>
                    <th class="text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (it of previewQuote()?.items; track it.id) {
                    <tr>
                      <td>{{ it.description }}</td>
                      <td>{{ it.quantity }}</td>
                      <td>₹{{ it.unitPrice }}</td>
                      <td class="text-right">₹{{ it.totalPrice }}</td>
                    </tr>
                  }
                </tbody>
              </table>

              <div class="inv-summary">
                <div><span>Subtotal:</span> ₹{{ previewQuote()?.subTotal }}</div>
                <div><span>GST (18%):</span> ₹{{ previewQuote()?.taxAmount }}</div>
                <div class="inv-grand"><span>Grand Total:</span> ₹{{ previewQuote()?.totalAmount }}</div>
                <div class="inv-advance"><span>30% Advance Due:</span> ₹{{ (previewQuote()?.totalAmount * 0.3) | number:'1.2-2' }}</div>
              </div>

              <div class="terms-text">
                <small><strong>Terms & Conditions:</strong> {{ previewQuote()?.termsConditions }}</small>
              </div>

              @if (previewQuote()?.status === 'REJECTED') {
                <div style="margin-top:0.75rem; background:#fef2f2; border:1px solid #fecaca; padding:0.75rem; border-radius:8px;">
                  <strong style="color:#991b1b; font-size:0.8rem;">💬 Customer Disagreed / Requested Revision:</strong>
                  <div style="color:#b91c1c; font-size:0.85rem; margin-top:4px;">{{ previewQuote()?.termsConditions }}</div>
                </div>
              }
            </div>
            <div class="modal-footer">
              <button class="btn btn-outline" (click)="previewQuote.set(null)">Close</button>
              @if (previewQuote()?.status === 'REJECTED') {
                <button class="btn btn-primary" style="background:#ea580c;" (click)="openReviseModal(previewQuote()); previewQuote.set(null)">
                  ✏️ Revise / Reply & Re-send Quotation
                </button>
              }
              @if (previewQuote()?.status === 'DRAFT' || previewQuote()?.status === 'SENT') {
                <button class="btn btn-primary" style="background:#16a34a;" (click)="sendDraftQuotation(previewQuote()); previewQuote.set(null)">
                  {{ previewQuote()?.status === 'DRAFT' ? '📤 Send Quotation to Customer' : '📤 Re-send to Customer App' }}
                </button>
              }
              <button class="btn btn-primary" (click)="printQuote()">🖨️ Print / Download PDF</button>
            </div>
          </div>
        </div>
      }

      <!-- DETAILED CUSTOMER REQUEST VIEW MODAL -->
      @if (selectedEnquiryDetail()) {
        <div class="modal-backdrop" (click)="selectedEnquiryDetail.set(null)">
          <div class="modal-dialog modal-lg" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>📩 Request Details: {{ selectedEnquiryDetail()?.enquiryNumber }}</h3>
              <button class="close-btn" (click)="selectedEnquiryDetail.set(null)">✕</button>
            </div>
            <div class="modal-body">
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem; background:#f8fafc; padding:1rem; border-radius:8px; border:1px solid #e2e8f0;">
                <div><small style="color:#64748b;">CUSTOMER NAME</small><div style="font-weight:700;">{{ selectedEnquiryDetail()?.customer?.fullName || 'Customer' }}</div></div>
                <div><small style="color:#64748b;">MOBILE & EMAIL</small><div>📞 {{ selectedEnquiryDetail()?.customer?.phone }} • 📧 {{ selectedEnquiryDetail()?.customer?.email }}</div></div>
                <div><small style="color:#64748b;">SERVICE REQUESTED</small><div style="font-weight:700; color:#0284c7;">{{ selectedEnquiryDetail()?.serviceName || selectedEnquiryDetail()?.service?.name || 'Plumbing Service' }}</div></div>
                <div><small style="color:#64748b;">PRIORITY & DATE</small><div><strong>{{ selectedEnquiryDetail()?.priority }}</strong> • {{ selectedEnquiryDetail()?.createdAt | date:'medium' }}</div></div>
                <div style="grid-column:span 2;"><small style="color:#64748b;">LOCATION & AREA</small><div>📍 {{ selectedEnquiryDetail()?.locationArea }} ({{ selectedEnquiryDetail()?.customer?.city || 'Pune' }})</div></div>
              </div>

              <div style="background:#fffbeb; border:1px solid #fde68a; padding:1rem; border-radius:8px;">
                <small style="color:#92400e; font-weight:700;">PROBLEM DESCRIPTION & CUSTOMER NOTE TO ADMIN:</small>
                <p style="margin:0.35rem 0 0; color:#0f172a; white-space:pre-line; line-height:1.5;">{{ selectedEnquiryDetail()?.description }}</p>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-outline" (click)="selectedEnquiryDetail.set(null)">Close</button>
              <button class="btn btn-primary" (click)="draftQuotationFromEnquiry(selectedEnquiryDetail()); selectedEnquiryDetail.set(null)">📝 Create Quotation for this Request</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .quotations-container { display: flex; flex-direction: column; gap: 1.25rem; font-family: 'Inter', sans-serif; color: #1e293b; }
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
    .table-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
    .crm-table { width: 100%; border-collapse: collapse; font-size: 0.8125rem; }
    .crm-table th { background: #f8fafc; padding: 0.75rem 1rem; text-align: left; font-weight: 700; color: #475569; font-size: 0.75rem; border-bottom: 1px solid #e2e8f0; }
    .crm-table td { padding: 0.75rem 1rem; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .crm-table tr:hover { background: #f8fafc; cursor: pointer; }
    .advance-tag { background: #fef3c7; color: #b45309; font-weight: 700; padding: 0.15rem 0.45rem; border-radius: 4px; font-size: 0.75rem; }
    .status-pill { font-size: 0.6875rem; font-weight: 600; padding: 0.15rem 0.45rem; border-radius: 4px; background: #f1f5f9; color: #475569; }
    .status-pill.accepted { background: #dcfce7; color: #15803d; }
    .status-pill.sent { background: #e0f2fe; color: #0284c7; }
    .status-pill.rejected { background: #fee2e2; color: #b91c1c; }
    .actions-cell { display: flex; gap: 0.35rem; justify-content: flex-end; }
    .btn-sm { padding: 0.25rem 0.5rem; font-size: 0.71875rem; font-weight: 600; border-radius: 4px; border: 1px solid #cbd5e1; background: white; cursor: pointer; }
    .btn-sm.btn-approve { background: #dcfce7; color: #166534; border-color: #86efac; }
    .btn-sm.btn-book { background: #0284c7; color: white; border-color: #0284c7; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); z-index: 2000; display: flex; align-items: center; justify-content: center; }
    .modal-dialog { background: white; border-radius: 12px; width: 500px; max-width: 90vw; overflow: hidden; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); }
    .modal-dialog.modal-lg { width: 680px; }
    .modal-header { display: flex; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid #e2e8f0; h3 { margin: 0; font-size: 1.05rem; } .close-btn { background: none; border: none; font-size: 1rem; cursor: pointer; } }
    .modal-body { padding: 1.25rem; display: flex; flex-direction: column; gap: 0.875rem; max-height: 75vh; overflow-y: auto; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.35rem; label { font-size: 0.75rem; font-weight: 600; color: #475569; } input, select { padding: 0.5rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.8125rem; } }
    .items-header { display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; h4 { margin: 0; font-size: 0.875rem; color: #0f172a; } }
    .item-row { display: flex; gap: 0.5rem; align-items: center; input { padding: 0.45rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.8125rem; } }
    .btn-remove { background: #fee2e2; color: #ef4444; border: none; border-radius: 4px; padding: 0.35rem 0.6rem; cursor: pointer; }
    .totals-summary-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.875rem; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.8125rem; div { display: flex; justify-content: space-between; } .grand-total { font-size: 1rem; color: #0f172a; border-top: 1px solid #e2e8f0; padding-top: 0.35rem; margin-top: 0.2rem; } .advance-total { color: #b45309; font-weight: 700; } }
    .modal-footer { padding: 0.75rem 1.25rem; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 0.5rem; }
    .printable-invoice { .inv-header { display: flex; justify-content: space-between; border-bottom: 2px solid #0284c7; padding-bottom: 0.75rem; margin-bottom: 1rem; } .customer-bill-to { background: #f8fafc; padding: 0.75rem; border-radius: 6px; margin-bottom: 1rem; font-size: 0.8125rem; } .items-table { width: 100%; border-collapse: collapse; margin-bottom: 1rem; th, td { padding: 0.5rem; border-bottom: 1px solid #e2e8f0; font-size: 0.8125rem; } th { background: #f1f5f9; text-align: left; } .text-right { text-align: right; } } .inv-summary { margin-left: auto; width: 240px; display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.8125rem; div { display: flex; justify-content: space-between; } .inv-grand { font-size: 1rem; font-weight: 700; color: #0f172a; border-top: 1px solid #cbd5e1; padding-top: 0.25rem; } .inv-advance { color: #b45309; font-weight: 700; } } .terms-text { margin-top: 1rem; border-top: 1px dashed #cbd5e1; padding-top: 0.5rem; color: #64748b; } }
    .empty-cell { text-align: center; padding: 3rem 1rem; color: #94a3b8; font-style: italic; }
  `]
})
export class QuotationsManagementComponent implements OnInit {
  quotations = signal<any[]>([]);
  customersList = signal<any[]>([]);
  isLoading = signal(true);
  searchQuery = signal('');
  selectedStatus = signal('ALL');
  toastMessage = signal<string | null>(null);

  showCreateModal = signal(false);
  previewQuote = signal<any | null>(null);
  editingQuotationId = signal<string | null>(null);
  customerRevisionReason = signal<string | null>(null);
  pendingEnquiries = signal<any[]>([]);
  selectedEnquiryDetail = signal<any | null>(null);

  quoteForm: any = {
    customerId: '',
    enquiryId: '',
    validDays: 14,
    discountAmount: 0,
    adminNote: '',
    items: [
      { description: 'Bathroom Main Water Pipeline Repair & Valve Assembly', quantity: 1, unitPrice: 850 },
      { description: '1/2" Brass Ball Valve (Heavy Duty)', quantity: 2, unitPrice: 280 },
    ],
  };

  constructor(
    private apiService: ApiService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadQuotations();
    this.loadPendingEnquiries();
    this.loadCustomers();

    // Auto-check for new incoming customer requests every 15 seconds
    setInterval(() => {
      this.loadPendingEnquiries();
    }, 15000);

    // Check if coming from enquiry
    this.route.queryParams.subscribe((params) => {
      if (params['new'] === 'true' && params['customerId']) {
        this.quoteForm.customerId = params['customerId'];
        this.quoteForm.enquiryId = params['enquiryId'];
        if (params['serviceName']) {
          this.quoteForm.items[0].description = params['serviceName'];
        }
        this.showCreateModal.set(true);
      }
    });
  }

  loadQuotations(): void {
    this.isLoading.set(true);
    this.apiService.getQuotations({
      status: this.selectedStatus() !== 'ALL' ? this.selectedStatus() : undefined,
      search: this.searchQuery(),
    }).subscribe({
      next: (data) => {
        this.quotations.set(data);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  loadPendingEnquiries(): void {
    this.apiService.getEnquiries({ status: 'NEW' }).subscribe({
      next: (data) => {
        const waiting = (data || []).filter((e: any) => !e.quotation);
        this.pendingEnquiries.set(waiting);
      },
      error: () => {},
    });
  }

  draftQuotationFromEnquiry(enq: any): void {
    this.editingQuotationId.set(null);
    this.customerRevisionReason.set(null);
    this.quoteForm = {
      customerId: enq.customerId,
      enquiryId: enq.id,
      validDays: 14,
      discountAmount: 0,
      adminNote: '',
      items: [
        {
          description: `${enq.serviceName || enq.service?.name || 'Plumbing Service'} - ${enq.description?.slice(0, 60) || 'Inspection & Repair'}`,
          quantity: 1,
          unitPrice: Number(enq.service?.basePrice || 499),
        },
        { description: 'Standard Consumables & Sealing Material', quantity: 1, unitPrice: 180 },
      ],
    };
    this.showCreateModal.set(true);
  }

  loadCustomers(): void {
    this.apiService.getCustomers({ limit: 50 }).subscribe({
      next: (res) => {
        this.customersList.set(res.items);
        if (res.items.length && !this.quoteForm.customerId) {
          this.quoteForm.customerId = res.items[0].id;
        }
      }
    });
  }

  loadStandardTemplate(type: 'basic' | 'pipe' | 'drain'): void {
    if (type === 'basic') {
      this.quoteForm.items = [
        { description: 'Tap Cartridge & Ceramic Disc Replacement', quantity: 2, unitPrice: 220 },
        { description: 'Certified Plumber Doorstep Labour & Sealing Guarantee', quantity: 1, unitPrice: 299 },
      ];
    } else if (type === 'pipe') {
      this.quoteForm.items = [
        { description: 'Concealed Wall Acoustic Leak Detection & Pressure Testing', quantity: 1, unitPrice: 499 },
        { description: 'Heavy-Duty CPVC Pipe Splicing & Brass Union Coupling', quantity: 2, unitPrice: 350 },
        { description: 'High-Pressure Waterproof Compound Seal (90-Day Warranty)', quantity: 1, unitPrice: 250 },
      ];
    } else if (type === 'drain') {
      this.quoteForm.items = [
        { description: 'Mechanized Heavy Rotary Snake Floor Choke Clearing', quantity: 1, unitPrice: 450 },
        { description: 'Anti-Odor Microbial Drain Sanitization Flush', quantity: 1, unitPrice: 180 },
      ];
    }
  }

  addItem(): void {
    this.quoteForm.items.push({ description: '', quantity: 1, unitPrice: 0 });
  }

  removeItem(index: number): void {
    this.quoteForm.items.splice(index, 1);
  }

  recalc(): void {}

  calculatedSubtotal(): number {
    return this.quoteForm.items.reduce((sum: number, it: any) => sum + ((it.quantity || 1) * (it.unitPrice || 0)), 0);
  }

  calculatedTax(): number {
    const sub = Math.max(0, this.calculatedSubtotal() - (this.quoteForm.discountAmount || 0));
    return Number(((sub * 18) / 100).toFixed(2));
  }

  calculatedGrandTotal(): number {
    return Number((this.calculatedSubtotal() - (this.quoteForm.discountAmount || 0) + this.calculatedTax()).toFixed(2));
  }

  openCreateModal(): void {
    this.editingQuotationId.set(null);
    this.customerRevisionReason.set(null);
    this.quoteForm.adminNote = '';
    this.showCreateModal.set(true);
  }

  openReviseModal(q: any): void {
    this.editingQuotationId.set(q.id);
    this.customerRevisionReason.set(q.termsConditions || null);
    this.quoteForm = {
      customerId: q.customerId,
      enquiryId: q.enquiryId || '',
      validDays: 14,
      discountAmount: Number(q.discountAmount || 0),
      adminNote: '',
      items: (q.items && q.items.length > 0)
        ? q.items.map((it: any) => ({
            description: it.description,
            quantity: Number(it.quantity || 1),
            unitPrice: Number(it.unitPrice || 0),
          }))
        : [{ description: 'Plumbing Repair Service', quantity: 1, unitPrice: Number(q.subTotal || 499) }],
    };
    this.showCreateModal.set(true);
  }

  submitQuotation(targetStatus: 'DRAFT' | 'SENT' = 'DRAFT'): void {
    const revId = this.editingQuotationId();
    if (revId) {
      this.apiService.reviseQuotation(revId, {
        validDays: this.quoteForm.validDays,
        discountAmount: this.quoteForm.discountAmount,
        adminNote: this.quoteForm.adminNote,
        items: this.quoteForm.items,
      }).subscribe({
        next: () => {
          this.showToast('Revised Quotation sent back to Customer App!');
          this.showCreateModal.set(false);
          this.editingQuotationId.set(null);
          this.loadQuotations();
        }
      });
      return;
    }

    this.apiService.createQuotation({
      customerId: this.quoteForm.customerId,
      enquiryId: this.quoteForm.enquiryId || undefined,
      status: targetStatus,
      validDays: this.quoteForm.validDays,
      discountAmount: this.quoteForm.discountAmount,
      items: this.quoteForm.items,
    }).subscribe({
      next: () => {
        this.showToast(
          targetStatus === 'DRAFT'
            ? 'Quotation saved as Draft! Click "📤 Send" when ready to push to Customer.'
            : 'Quotation created and sent to Customer App!'
        );
        this.showCreateModal.set(false);
        this.loadQuotations();
        this.loadPendingEnquiries();
      }
    });
  }

  sendDraftQuotation(q: any): void {
    this.apiService.sendQuotation(q.id).subscribe({
      next: () => {
        const custName = q.customer?.fullName || 'Customer';
        const custPhone = q.customer?.phone || '';
        this.showToast(`Quotation ${q.quotationNumber} sent to ${custName} (${custPhone})! 📤`);
        alert(`✅ Quotation Sent Successfully!\n\nQuotation: ${q.quotationNumber}\nSent To: ${custName} (${custPhone})\n\nCustomer will now see this Quotation in their app (Popup, Home & Orders tab).`);
        this.loadQuotations();
        this.loadPendingEnquiries();
      },
      error: (err) => {
        alert('Failed to send quotation: ' + (err.error?.message || err.message));
      }
    });
  }

  openPreview(q: any): void {
    this.previewQuote.set(q);
  }

  printQuote(): void {
    window.print();
  }

  simulateCustomerApproval(q: any): void {
    this.apiService.approveQuotation(q.id, q.customerId).subscribe({
      next: () => {
        this.showToast(`Quotation ${q.quotationNumber} approved by customer. 30% advance recorded!`);
        this.loadQuotations();
      }
    });
  }

  createBookingFromQuotation(q: any): void {
    this.router.navigate(['/bookings'], {
      queryParams: {
        customerId: q.customerId,
        quotationId: q.id,
        estimatedCost: q.totalAmount,
        advanceAmount: q.totalAmount * 0.3,
        new: 'true',
      }
    });
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }
}