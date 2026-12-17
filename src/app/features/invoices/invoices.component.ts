import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

export interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  bookingNumber: string;
  customerName: string;
  phone: string;
  status: string;
  issueDate: string;
  dueDate: string;
  subTotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
}

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 22px;">🧾</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Invoicing & Tax Compliance</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">PostgreSQL GST invoices, tax amounts & payment status.</p>
          </div>
        </div>
        <button (click)="loadInvoices()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
      </div>

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="loadInvoices()" style="padding: 5px 12px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Retry</button>
        </div>
      }

      <!-- KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 18px;">
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL INVOICES</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ invoices().length }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL BILLED</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">₹{{ totalBilled() | number:'1.2-2' }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL TAX</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">₹{{ totalTax() | number:'1.2-2' }}</div>
        </div>
      </div>

      <!-- Search & Filter -->
      <div style="display: flex; flex-wrap: wrap; gap: 12px; background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search invoice #, booking #, or customer..." style="flex: 1; min-width: 220px; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
        <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)" style="padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px;">
          <option value="ALL">All Statuses</option>
          <option value="PAID">Paid</option>
          <option value="ISSUED">Issued</option>
          <option value="PARTIALLY_PAID">Partially Paid</option>
          <option value="OVERDUE">Overdue</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        @if (loading()) {
          <div style="padding: 36px; text-align: center; color: #64748b; font-weight: 600;">Loading invoices from PostgreSQL...</div>
        } @else {
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Invoice #</th>
                <th style="padding: 12px 16px;">Customer</th>
                <th style="padding: 12px 16px;">Booking #</th>
                <th style="padding: 12px 16px;">Issue / Due Date</th>
                <th style="padding: 12px 16px;">Total (Tax)</th>
                <th style="padding: 12px 16px;">Paid</th>
                <th style="padding: 12px 16px;">Status</th>
                <th style="padding: 12px 16px;">Action</th>
              </tr>
            </thead>
            <tbody>
              @for (inv of filteredInvoices(); track inv.id) {
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">{{ inv.invoiceNumber }}</td>
                  <td style="padding: 12px 16px;">
                    <div style="font-weight: 600;">{{ inv.customerName }}</div>
                    <div style="font-size: 11px; color: #64748b;">{{ inv.phone }}</div>
                  </td>
                  <td style="padding: 12px 16px; color: #0284c7; font-weight: 600;">{{ inv.bookingNumber }}</td>
                  <td style="padding: 12px 16px; color: #64748b;">
                    <div>{{ inv.issueDate }}</div>
                    <div style="font-size: 11px;">Due: {{ inv.dueDate }}</div>
                  </td>
                  <td style="padding: 12px 16px;">
                    <div style="font-weight: 800; color: #0f172a;">₹{{ inv.totalAmount | number:'1.2-2' }}</div>
                    <div style="font-size: 11px; color: #64748b;">Tax: ₹{{ inv.taxAmount | number:'1.2-2' }}</div>
                  </td>
                  <td style="padding: 12px 16px; font-weight: 700; color: #16a34a;">₹{{ inv.paidAmount | number:'1.2-2' }}</td>
                  <td style="padding: 12px 16px;">
                    <span [style.background]="inv.status === 'PAID' ? '#dcfce7' : '#fef3c7'" [style.color]="inv.status === 'PAID' ? '#15803d' : '#b45309'" style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">{{ inv.status }}</span>
                  </td>
                  <td style="padding: 12px 16px;">
                    <button (click)="printInvoice(inv)" style="padding: 6px 12px; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; font-size: 12px; cursor: pointer;">🖨️ Print</button>
                  </td>
                </tr>
              }
              @if (!filteredInvoices().length) {
                <tr><td colspan="8" style="padding: 28px; text-align: center; color: #64748b;">No invoices found in PostgreSQL.</td></tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class InvoicesComponent implements OnInit {
  searchQuery = signal('');
  statusFilter = signal('ALL');
  loading = signal(true);
  errorMsg = signal('');
  invoices = signal<InvoiceRow[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadInvoices();
  }

  loadInvoices() {
    this.loading.set(true);
    this.errorMsg.set('');
    this.api.getInvoices().subscribe({
      next: (rows: any[]) => {
        const mapped: InvoiceRow[] = (Array.isArray(rows) ? rows : []).map((inv) => ({
          id: inv.id,
          invoiceNumber: inv.invoiceNumber || inv.id,
          bookingNumber: inv.booking?.bookingNumber || '—',
          customerName: inv.customer?.fullName || 'Customer',
          phone: inv.customer?.phone || '—',
          status: inv.status || 'ISSUED',
          issueDate: inv.issueDate ? new Date(inv.issueDate).toLocaleDateString() : '—',
          dueDate: inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : '—',
          subTotal: Number(inv.subTotal || 0),
          taxAmount: Number(inv.taxAmount || 0),
          totalAmount: Number(inv.totalAmount || 0),
          paidAmount: Number(inv.paidAmount || 0),
        }));
        this.invoices.set(mapped);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load invoices.');
        this.invoices.set([]);
        this.loading.set(false);
      },
    });
  }

  totalBilled = computed(() => this.invoices().reduce((s, i) => s + i.totalAmount, 0));
  totalTax = computed(() => this.invoices().reduce((s, i) => s + i.taxAmount, 0));

  filteredInvoices = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.statusFilter();
    return this.invoices().filter((i) => {
      if (st !== 'ALL' && i.status !== st) return false;
      if (!q) return true;
      return (
        i.invoiceNumber.toLowerCase().includes(q) ||
        i.bookingNumber.toLowerCase().includes(q) ||
        i.customerName.toLowerCase().includes(q)
      );
    });
  });

  printInvoice(inv: InvoiceRow) {
    const w = window.open('', '_blank', 'width=600,height=700');
    if (!w) return;
    w.document.write(`
      <html><body style="font-family: sans-serif; padding: 30px;">
        <h2 style="color: #0284c7; margin: 0;">AquaPro Plumbing Services</h2>
        <p style="color: #64748b; margin-top: 4px;">GST Tax Invoice</p>
        <hr style="margin: 18px 0;" />
        <p><strong>Invoice #:</strong> ${inv.invoiceNumber}</p>
        <p><strong>Issue Date:</strong> ${inv.issueDate} | <strong>Due Date:</strong> ${inv.dueDate}</p>
        <p><strong>Customer:</strong> ${inv.customerName} (${inv.phone})</p>
        <p><strong>Booking Ref:</strong> ${inv.bookingNumber}</p>
        <p><strong>Subtotal:</strong> ₹${inv.subTotal.toFixed(2)}</p>
        <p><strong>Tax:</strong> ₹${inv.taxAmount.toFixed(2)}</p>
        <h3 style="color: #16a34a;">Total: ₹${inv.totalAmount.toFixed(2)} (Paid: ₹${inv.paidAmount.toFixed(2)} • ${inv.status})</h3>
      </body></html>
    `);
    w.document.close();
    w.print();
  }
}
