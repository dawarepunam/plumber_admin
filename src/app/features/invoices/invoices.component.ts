import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; font-size: 22px;">🧾</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Invoicing & Tax Compliance</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">Auto-generated GST invoices from confirmed & completed bookings.</p>
          </div>
        </div>
        <button (click)="loadInvoices()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
      </div>

      <!-- KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px;">
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL INVOICES</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ invoices().length }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL BILLED</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">₹{{ totalBilled() | number:'1.0-0' }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">GST (18% INCLUDED)</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">₹{{ totalGst() | number:'1.0-0' }}</div>
        </div>
      </div>

      <!-- Search -->
      <div style="background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [(ngModel)]="searchQuery" placeholder="🔍 Search invoice #, booking #, customer..." style="width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
              <th style="padding: 12px 16px;">Invoice #</th>
              <th style="padding: 12px 16px;">Booking & Date</th>
              <th style="padding: 12px 16px;">Customer</th>
              <th style="padding: 12px 16px;">Service</th>
              <th style="padding: 12px 16px;">Amount (100% Paid)</th>
              <th style="padding: 12px 16px;">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (inv of filteredInvoices(); track inv.id) {
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">{{ inv.invoiceNo }}</td>
                <td style="padding: 12px 16px;">
                  <div style="color: #0284c7; font-weight: 700;">{{ inv.bookingNumber }}</div>
                  <div style="font-size: 11px; color: #64748b;">{{ inv.date }}</div>
                </td>
                <td style="padding: 12px 16px;">
                  <div style="font-weight: 600;">{{ inv.customerName }}</div>
                  <div style="font-size: 11px; color: #64748b;">{{ inv.phone }}</div>
                </td>
                <td style="padding: 12px 16px;">{{ inv.serviceName }}</td>
                <td style="padding: 12px 16px; font-weight: 800; color: #16a34a;">₹{{ inv.amount | number:'1.0-0' }}</td>
                <td style="padding: 12px 16px;">
                  <button (click)="printInvoice(inv)" style="padding: 6px 12px; border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; font-weight: 700; font-size: 12px; cursor: pointer;">🖨️ Print</button>
                </td>
              </tr>
            }
            @if (!filteredInvoices().length) {
              <tr><td colspan="6" style="padding: 28px; text-align: center; color: #64748b;">No invoices found.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class InvoicesComponent implements OnInit {
  searchQuery = '';
  invoices = signal<any[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadInvoices();
  }

  loadInvoices() {
    this.api.getBookings({}).subscribe({
      next: (res: any[]) => {
        const clean = (res || []).filter((b) => b && String(b.bookingNumber || '').trim().length > 0);
        const mapped = clean.map((b, i) => ({
          id: b.id,
          invoiceNo: `INV-2026-${String(i + 1).padStart(3, '0')}`,
          bookingNumber: b.bookingNumber,
          date: new Date(b.scheduledDate || b.createdAt || Date.now()).toLocaleDateString(),
          customerName: b.customer?.name || b.customer?.fullName || 'Customer',
          phone: b.customer?.phone || '—',
          serviceName: b.serviceCategory || b.service?.name || 'Plumbing Service',
          amount: Number(b.totalAmount || b.estimatedAmount || b.service?.basePrice || 179),
        }));
        this.invoices.set(mapped);
      },
    });
  }

  totalBilled = computed(() => this.invoices().reduce((s, i) => s + i.amount, 0));
  totalGst = computed(() => Math.round(this.totalBilled() * 0.18));

  filteredInvoices = computed(() => {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.invoices();
    return this.invoices().filter(
      (i) =>
        i.invoiceNo.toLowerCase().includes(q) ||
        i.bookingNumber.toLowerCase().includes(q) ||
        i.customerName.toLowerCase().includes(q)
    );
  });

  printInvoice(inv: any) {
    const w = window.open('', '_blank', 'width=600,height=700');
    if (!w) return;
    w.document.write(`
      <html><body style="font-family:sans-serif;padding:30px;">
        <h2>AquaPro Plumbing Services • TAX INVOICE</h2>
        <p><strong>Invoice #:</strong> ${inv.invoiceNo} | <strong>Date:</strong> ${inv.date}</p>
        <p><strong>Booking #:</strong> ${inv.bookingNumber}</p>
        <p><strong>Customer:</strong> ${inv.customerName} (${inv.phone})</p>
        <hr/>
        <p><strong>Service:</strong> ${inv.serviceName}</p>
        <h3>Total Paid (incl. 18% GST): ₹${inv.amount}</h3>
        <p style="color:green;font-weight:bold;">✓ 100% PAID</p>
        <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  }
}
