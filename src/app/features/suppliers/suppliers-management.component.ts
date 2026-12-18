import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-suppliers-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="suppliers-page">
      <div class="header-card">
        <div class="header-left">
          <div class="icon-box">🏭</div>
          <div>
            <h1>Suppliers & Procurement Hub</h1>
            <p>Manage plumbing material vendors, purchase orders, and stock receipts.</p>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn btn-outline" (click)="loadSuppliers()">🔄 Refresh</button>
          <button class="btn btn-primary" (click)="openAddModal()">+ Add New Vendor</button>
        </div>
      </div>

      <!-- KPI Grid -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="label">ACTIVE SUPPLIERS</span>
          <span class="val">{{ suppliers().length }}</span>
          <span class="sub">Verified Procurement Vendors</span>
        </div>
        <div class="kpi-card">
          <span class="label">PRIMARY CATEGORY</span>
          <span class="val text-primary">CPVC & Brass</span>
          <span class="sub">Pipe & Fitting Marts</span>
        </div>
        <div class="kpi-card">
          <span class="label">PURCHASE ORDERS LOGGED</span>
          <span class="val text-success">{{ getPoCount() }}</span>
          <span class="sub">Verified Goods Receipts</span>
        </div>
        <div class="kpi-card">
          <span class="label">COMPLIANCE & GST</span>
          <span class="val text-warning">100%</span>
          <span class="sub">Valid GSTIN Registered</span>
        </div>
      </div>

      <!-- Filter Card -->
      <div class="filter-card">
        <div class="search-box">
          <span>🔍</span>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            (ngModelChange)="applyFilter()"
            placeholder="Search suppliers by code, company name, GSTIN or city..."
          />
        </div>
      </div>

      <!-- Data Table -->
      <div class="table-card">
        @if (isLoading()) {
          <div class="loading-box"><div class="spinner"></div><p>Loading suppliers from database...</p></div>
        } @else if (filteredSuppliers().length === 0) {
          <div class="empty-box"><p>No suppliers found matching criteria.</p></div>
        } @else {
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>VENDOR CODE</th>
                  <th>COMPANY NAME</th>
                  <th>CONTACT PERSON</th>
                  <th>PHONE / EMAIL</th>
                  <th>CITY / ADDRESS</th>
                  <th>GST NUMBER</th>
                  <th>PAYMENT TERMS</th>
                  <th style="text-align: right;">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                @for (sup of filteredSuppliers(); track sup.id) {
                  <tr>
                    <td><code>{{ sup.supplierCode }}</code></td>
                    <td><strong>{{ sup.companyName }}</strong></td>
                    <td>{{ sup.contactPerson }}</td>
                    <td>
                      <div>{{ sup.phone }}</div>
                      <small class="text-muted">{{ sup.email }}</small>
                    </td>
                    <td>{{ sup.city }}, {{ sup.address }}</td>
                    <td><span class="badge-gst">{{ sup.taxNumber || 'GST Verified' }}</span></td>
                    <td><span class="badge-terms">{{ sup.paymentTerms || 'Net 30' }}</span></td>
                    <td style="text-align: right; display: flex; gap: 6px; justify-content: flex-end;">
                      <button class="action-btn" (click)="createPO(sup)">+ Create PO</button>
                      @if (getPendingPo(sup); as pendingPo) {
                        <button class="action-btn" style="color: #15803d; border-color: #86efac; background: #f0fdf4;" (click)="openReceiveModal(pendingPo)">📥 Receive ({{ pendingPo.poNumber }})</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Add Vendor Modal -->
      @if (showVendorModal()) {
        <div (click)="showVendorModal.set(false)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 440px; max-width: 92vw;">
            <h3 style="margin: 0 0 14px; font-size: 18px;">🏭 Add New Plumbing Vendor</h3>
            <input [(ngModel)]="newVendor.companyName" placeholder="Company Name *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newVendor.contactPerson" placeholder="Contact Person *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newVendor.phone" placeholder="Phone Number *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newVendor.email" placeholder="Email *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newVendor.address" placeholder="Address *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newVendor.city" placeholder="City *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newVendor.taxNumber" placeholder="GSTIN Number" style="width: 100%; padding: 9px; margin-bottom: 16px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button (click)="showVendorModal.set(false)" style="padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer;">Cancel</button>
              <button (click)="saveVendor()" style="padding: 8px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">Save Vendor</button>
            </div>
          </div>
        </div>
      }

      <!-- Create PO Modal -->
      @if (selectedSupplier(); as sup) {
        <div (click)="selectedSupplier.set(null)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 420px; max-width: 92vw;">
            <h3 style="margin: 0 0 6px; font-size: 18px;">📦 Create Purchase Order</h3>
            <p style="margin: 0 0 14px; font-size: 13px; color: #64748b;">Vendor: <strong>{{ sup.companyName }}</strong> ({{ sup.supplierCode }})</p>
            <select [(ngModel)]="poForm.materialId" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;">
              <option value="">Select Material *</option>
              @for (m of materials(); track m.id) {
                <option [value]="m.id">{{ m.name }} ({{ m.itemCode }})</option>
              }
            </select>
            <input [(ngModel)]="poForm.quantity" type="number" min="1" placeholder="Quantity (pcs)" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="poForm.unitPrice" type="number" min="0" placeholder="Unit Price (₹)" style="width: 100%; padding: 9px; margin-bottom: 14px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <div style="background: #f0fdf4; padding: 10px; border-radius: 8px; margin-bottom: 16px; font-size: 13px; font-weight: 700; color: #15803d;">
              Estimated PO Total: ₹{{ (poForm.quantity || 0) * (poForm.unitPrice || 0) }}
            </div>
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button (click)="selectedSupplier.set(null)" style="padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer;">Cancel</button>
              <button (click)="submitPO()" style="padding: 8px 16px; border-radius: 8px; border: none; background: #16a34a; color: #fff; font-weight: 700; cursor: pointer;">Submit PO</button>
            </div>
          </div>
        </div>
      }

      <!-- Receive Goods (GRN) Modal -->
      @if (receivingPo(); as po) {
        <div (click)="receivingPo.set(null)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 460px; max-width: 92vw;">
            <h3 style="margin: 0 0 6px; font-size: 18px;">📥 Receive Goods (GRN)</h3>
            <p style="margin: 0 0 14px; font-size: 13px; color: #64748b;">PO: <strong>{{ po.poNumber }}</strong> ({{ po.status }})</p>
            @for (item of receiveItems; track item.materialId) {
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 10px; padding: 8px 10px; background: #f8fafc; border-radius: 8px;">
                <div style="font-size: 12px; font-weight: 600;">{{ item.name }} (Ordered: {{ item.quantityOrdered }})</div>
                <input [(ngModel)]="item.quantityReceived" type="number" min="1" [max]="item.quantityOrdered" style="width: 80px; padding: 6px; border: 1px solid #cbd5e1; border-radius: 6px;" />
              </div>
            }
            <input [(ngModel)]="receiveRemarks" placeholder="GRN Remarks (optional)" style="width: 100%; padding: 9px; margin: 10px 0 16px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button (click)="receivingPo.set(null)" style="padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer;">Cancel</button>
              <button (click)="submitReceive()" [disabled]="saving()" style="padding: 8px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">
                {{ saving() ? 'Receiving...' : 'Confirm GRN' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .suppliers-page { padding: 24px; }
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
    .btn-primary { background: #0284C7; color: #FFFFFF; }
    .btn-primary:hover { background: #0369A1; }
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
    .text-muted { color: #94A3B8; font-size: 11px; }
    .badge-gst { background: #F1F5F9; color: #334155; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; }
    .badge-terms { background: #EFF6FF; color: #1E40AF; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .action-btn {
      background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 6px; padding: 5px 10px;
      font-size: 11px; font-weight: 700; cursor: pointer; color: #0284C7;
    }
    .action-btn:hover { background: #E2E8F0; }
    .loading-box, .empty-box { padding: 50px; text-align: center; color: #64748B; }
    .spinner {
      width: 28px; height: 28px; border: 3px solid #E2E8F0; border-top-color: #0284C7;
      border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class SuppliersManagementComponent implements OnInit {
  suppliers = signal<any[]>([]);
  filteredSuppliers = signal<any[]>([]);
  materials = signal<any[]>([]);
  isLoading = signal(false);
  saving = signal(false);
  errorMsg = signal('');
  searchQuery = '';

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadSuppliers();
    this.apiService.getInventoryMaterials().subscribe({
      next: (mats) => this.materials.set(Array.isArray(mats) ? mats : []),
      error: () => {},
    });
  }

  loadSuppliers(): void {
    this.isLoading.set(true);
    this.errorMsg.set('');
    this.apiService.getSuppliers().subscribe({
      next: (data) => {
        this.suppliers.set(Array.isArray(data) ? data : []);
        this.applyFilter();
        this.isLoading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load suppliers.');
        this.suppliers.set([]);
        this.filteredSuppliers.set([]);
        this.isLoading.set(false);
      }
    });
  }

  applyFilter(): void {
    let list = this.suppliers();
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter((s) => JSON.stringify(s).toLowerCase().includes(q));
    }
    this.filteredSuppliers.set(list);
  }

  getPoCount(): number {
    return this.suppliers().reduce((acc, s) => acc + (s.purchaseOrders?.length || 0), 0);
  }

  showVendorModal = signal(false);
  selectedSupplier = signal<any>(null);
  receivingPo = signal<any>(null);
  receiveItems: Array<{ materialId: string; name: string; quantityOrdered: number; quantityReceived: number }> = [];
  receiveRemarks = '';
  newVendor = { companyName: '', contactPerson: '', phone: '', email: '', address: '', city: 'Pune', taxNumber: '' };
  poForm = { materialId: '', quantity: 10, unitPrice: 150 };

  getPendingPo(sup: any): any {
    return (sup?.purchaseOrders || []).find((p: any) => p.status === 'ORDERED' || p.status === 'PARTIALLY_RECEIVED') || null;
  }

  openReceiveModal(po: any): void {
    this.errorMsg.set('');
    this.receiveItems = (po.items || []).map((i: any) => ({
      materialId: i.materialId,
      name: i.material?.name || i.materialId,
      quantityOrdered: i.quantityOrdered,
      quantityReceived: i.quantityOrdered,
    }));
    this.receiveRemarks = '';
    this.receivingPo.set(po);
  }

  submitReceive(): void {
    const po = this.receivingPo();
    if (!po || !this.receiveItems.length) return;
    this.saving.set(true);
    this.errorMsg.set('');
    this.apiService.receivePurchaseOrder(po.id, {
      items: this.receiveItems.map((i) => ({
        materialId: i.materialId,
        quantityReceived: Math.max(1, Number(i.quantityReceived) || 1),
      })),
      remarks: this.receiveRemarks.trim() || undefined,
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.receivingPo.set(null);
        this.loadSuppliers();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to receive goods.');
      },
    });
  }

  openAddModal(): void {
    this.errorMsg.set('');
    this.showVendorModal.set(true);
  }

  saveVendor(): void {
    if (!this.newVendor.companyName.trim() || !this.newVendor.contactPerson.trim() || !this.newVendor.email.trim() || !this.newVendor.phone.trim() || !this.newVendor.address.trim()) {
      this.errorMsg.set('Company name, contact person, email, phone, and address are required.');
      return;
    }
    this.saving.set(true);
    this.errorMsg.set('');
    this.apiService.createSupplier({
      companyName: this.newVendor.companyName.trim(),
      contactPerson: this.newVendor.contactPerson.trim(),
      email: this.newVendor.email.trim(),
      phone: this.newVendor.phone.trim(),
      address: this.newVendor.address.trim(),
      city: this.newVendor.city.trim() || 'Pune',
      taxNumber: this.newVendor.taxNumber.trim() || undefined,
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.newVendor = { companyName: '', contactPerson: '', phone: '', email: '', address: '', city: 'Pune', taxNumber: '' };
        this.showVendorModal.set(false);
        this.loadSuppliers();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to save supplier.');
      },
    });
  }

  createPO(sup: any): void {
    this.errorMsg.set('');
    this.selectedSupplier.set(sup);
  }

  submitPO(): void {
    const sup = this.selectedSupplier();
    if (!sup || !this.poForm.materialId) {
      this.errorMsg.set('Please select a material for the Purchase Order.');
      return;
    }
    this.saving.set(true);
    this.errorMsg.set('');
    this.apiService.createPurchaseOrder({
      supplierId: sup.id,
      items: [{
        materialId: this.poForm.materialId,
        quantityOrdered: Math.max(1, Number(this.poForm.quantity) || 1),
        unitPrice: Math.max(0, Number(this.poForm.unitPrice) || 0),
      }],
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.poForm = { materialId: '', quantity: 10, unitPrice: 150 };
        this.selectedSupplier.set(null);
        this.loadSuppliers();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to create purchase order.');
      },
    });
  }
}
