import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface ExpenseItem {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  status: 'APPROVED' | 'PENDING';
}

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #fef2f2; display: flex; align-items: center; justify-content: center; font-size: 22px;">📉</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Operational Expenses</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">Log tool purchases, vehicle fuel, and workshop operational costs.</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="exportCsv()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">📥 Export CSV</button>
          <button (click)="showModal.set(true)" style="padding: 9px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">+ Add Expense</button>
        </div>
      </div>

      <!-- KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px;">
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL EXPENSES</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">₹{{ totalAmount() | number:'1.0-0' }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">APPROVED</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">₹{{ approvedAmount() | number:'1.0-0' }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL ENTRIES</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">{{ expenses().length }}</div>
        </div>
      </div>

      <!-- Search -->
      <div style="background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [(ngModel)]="searchQuery" placeholder="🔍 Search expenses by ID, category, or description..." style="width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
              <th style="padding: 12px 16px;">Expense ID</th>
              <th style="padding: 12px 16px;">Category</th>
              <th style="padding: 12px 16px;">Description</th>
              <th style="padding: 12px 16px;">Date</th>
              <th style="padding: 12px 16px;">Amount</th>
              <th style="padding: 12px 16px;">Status</th>
            </tr>
          </thead>
          <tbody>
            @for (e of filtered(); track e.id) {
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">{{ e.id }}</td>
                <td style="padding: 12px 16px; font-weight: 600; color: #0284c7;">{{ e.category }}</td>
                <td style="padding: 12px 16px;">{{ e.description }}</td>
                <td style="padding: 12px 16px; color: #64748b;">{{ e.date }}</td>
                <td style="padding: 12px 16px; font-weight: 800; color: #dc2626;">₹{{ e.amount | number:'1.0-0' }}</td>
                <td style="padding: 12px 16px;">
                  <span style="background: #dcfce7; color: #15803d; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">{{ e.status }}</span>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Add Modal -->
      @if (showModal()) {
        <div (click)="showModal.set(false)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 420px; max-width: 92vw;">
            <h3 style="margin: 0 0 14px; font-size: 18px;">📉 Add Operational Expense</h3>
            <select [(ngModel)]="newCat" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px;">
              <option value="Tools & Equipment">Tools & Equipment</option>
              <option value="Vehicle Fuel">Vehicle Fuel</option>
              <option value="Workshop Rent">Workshop Rent</option>
              <option value="Marketing">Marketing</option>
              <option value="Other">Other</option>
            </select>
            <input [(ngModel)]="newDesc" placeholder="Description (e.g. Pipe Wrench Set)" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newAmt" type="number" placeholder="Amount (₹)" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="newDate" type="date" style="width: 100%; padding: 9px; margin-bottom: 16px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button (click)="showModal.set(false)" style="padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer;">Cancel</button>
              <button (click)="addExpense()" style="padding: 8px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">Save Expense</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ExpensesComponent {
  searchQuery = '';
  showModal = signal(false);
  newCat = 'Tools & Equipment';
  newDesc = '';
  newAmt = 500;
  newDate = new Date().toISOString().split('T')[0];

  expenses = signal<ExpenseItem[]>(this.loadStored());

  loadStored(): ExpenseItem[] {
    try {
      const raw = localStorage.getItem('aquapro_expenses');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [
      { id: 'EXP-001', category: 'Tools & Equipment', description: 'Heavy Duty Pipe Wrench & Cutter Set', amount: 1850, date: '2026-12-05', status: 'APPROVED' },
      { id: 'EXP-002', category: 'Vehicle Fuel', description: 'Field Scooter Petrol Allowance (Viman Nagar)', amount: 650, date: '2026-12-07', status: 'APPROVED' },
    ];
  }

  totalAmount = computed(() => this.expenses().reduce((s, e) => s + e.amount, 0));
  approvedAmount = computed(() => this.expenses().filter((e) => e.status === 'APPROVED').reduce((s, e) => s + e.amount, 0));

  filtered = computed(() => {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.expenses();
    return this.expenses().filter(
      (e) => e.id.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || e.description.toLowerCase().includes(q)
    );
  });

  addExpense() {
    if (!this.newDesc.trim()) return;
    const item: ExpenseItem = {
      id: `EXP-${String(this.expenses().length + 1).padStart(3, '0')}`,
      category: this.newCat,
      description: this.newDesc.trim(),
      amount: Number(this.newAmt) || 0,
      date: this.newDate,
      status: 'APPROVED',
    };
    this.expenses.update((list) => {
      const next = [item, ...list];
      try { localStorage.setItem('aquapro_expenses', JSON.stringify(next)); } catch {}
      return next;
    });
    this.newDesc = '';
    this.showModal.set(false);
  }

  exportCsv() {
    const rows = [['ID', 'Category', 'Description', 'Date', 'Amount', 'Status'], ...this.expenses().map((e) => [e.id, e.category, e.description, e.date, e.amount, e.status])];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'operational-expenses.csv';
    a.click();
  }
}
