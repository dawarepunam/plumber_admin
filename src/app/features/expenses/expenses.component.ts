import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

export interface ExpenseRow {
  id: string;
  expenseCode: string;
  category: string;
  description: string;
  amount: number;
  rawDate: string;
  date: string;
  approvedBy: string;
}

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #fef2f2; display: flex; align-items: center; justify-content: center; font-size: 22px;">📉</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Expenses & Operational Costs</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">PostgreSQL operational expense ledger (fuel, tools & maintenance).</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="loadExpenses()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
          <button (click)="exportCsv()" [disabled]="!expenses().length" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">📥 Export CSV</button>
          <button (click)="openAddModal()" style="padding: 9px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">+ Add Expense</button>
        </div>
      </div>

      @if (successMsg()) {
        <div style="background: #dcfce7; color: #15803d; padding: 12px 16px; border-radius: 10px; font-weight: 700; margin-bottom: 16px;">
          ✅ {{ successMsg() }}
        </div>
      }

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="errorMsg.set('')" style="padding: 4px 10px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Dismiss</button>
        </div>
      }

      <!-- KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 18px;">
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL EXPENSES</div>
          <div style="font-size: 24px; font-weight: 800; color: #b91c1c; margin-top: 4px;">₹{{ totalAmount() | number:'1.2-2' }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">LOGGED RECORDS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ expenses().length }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">CATEGORIES</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">{{ categoryCount() }}</div>
        </div>
      </div>

      <!-- Search -->
      <div style="background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search expenses by code, category, or description..." style="width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        @if (loading()) {
          <div style="padding: 36px; text-align: center; color: #64748b; font-weight: 600;">Loading operational expenses from PostgreSQL...</div>
        } @else {
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Code</th>
                <th style="padding: 12px 16px;">Category</th>
                <th style="padding: 12px 16px;">Description</th>
                <th style="padding: 12px 16px;">Date</th>
                <th style="padding: 12px 16px;">Amount</th>
                <th style="padding: 12px 16px;">Approved By</th>
                <th style="padding: 12px 16px;">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (e of filtered(); track e.id) {
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">{{ e.expenseCode }}</td>
                  <td style="padding: 12px 16px;"><span style="background: #f1f5f9; color: #334155; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 700;">{{ e.category }}</span></td>
                  <td style="padding: 12px 16px;">{{ e.description }}</td>
                  <td style="padding: 12px 16px; color: #64748b;">{{ e.date }}</td>
                  <td style="padding: 12px 16px; font-weight: 800; color: #b91c1c;">₹{{ e.amount | number:'1.2-2' }}</td>
                  <td style="padding: 12px 16px; color: #475569;">{{ e.approvedBy }}</td>
                  <td style="padding: 12px 16px; display: flex; gap: 8px;">
                    <button (click)="openEditModal(e)" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; font-size: 12px; font-weight: 600; cursor: pointer;">Edit</button>
                    <button (click)="deleteExpense(e)" [disabled]="saving()" style="padding: 5px 10px; border-radius: 6px; border: none; background: #fee2e2; color: #b91c1c; font-size: 12px; font-weight: 600; cursor: pointer;">Delete</button>
                  </td>
                </tr>
              }
              @if (!filtered().length) {
                <tr><td colspan="7" style="padding: 28px; text-align: center; color: #64748b;">No expense records found in PostgreSQL.</td></tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- Add / Edit Expense Modal -->
      @if (showModal()) {
        <div (click)="showModal.set(false)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 420px; max-width: 92vw;">
            <h3 style="margin: 0 0 14px; font-size: 18px;">{{ editingId() ? '✏️ Edit Expense' : '📉 Add Expense' }}</h3>
            <select [(ngModel)]="form.category" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px;">
              <option value="Tools & Equipment">Tools & Equipment</option>
              <option value="Vehicle Fuel">Vehicle Fuel</option>
              <option value="Workshop Rent">Workshop Rent</option>
              <option value="Marketing">Marketing</option>
              <option value="Other">Other</option>
            </select>
            <input [(ngModel)]="form.description" placeholder="Description *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="form.amount" type="number" min="0.01" step="0.01" placeholder="Amount (₹) *" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <input [(ngModel)]="form.expenseDate" type="date" style="width: 100%; padding: 9px; margin-bottom: 16px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button (click)="showModal.set(false)" style="padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer;">Cancel</button>
              <button (click)="saveExpense()" [disabled]="saving()" style="padding: 8px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">
                {{ saving() ? 'Saving...' : 'Save Expense' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ExpensesComponent implements OnInit {
  searchQuery = signal('');
  loading = signal(true);
  saving = signal(false);
  errorMsg = signal('');
  successMsg = signal('');
  showModal = signal(false);
  editingId = signal<string | null>(null);
  expenses = signal<ExpenseRow[]>([]);

  form = {
    category: 'Tools & Equipment',
    description: '',
    amount: 500,
    expenseDate: new Date().toISOString().split('T')[0],
  };

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadExpenses();
  }

  loadExpenses() {
    this.loading.set(true);
    this.errorMsg.set('');
    this.api.getExpenses().subscribe({
      next: (rows: any[]) => {
        const mapped: ExpenseRow[] = (Array.isArray(rows) ? rows : []).map((e) => ({
          id: e.id,
          expenseCode: e.expenseCode || e.id,
          category: e.category || 'General',
          description: e.description || '—',
          amount: Number(e.amount || 0),
          rawDate: e.expenseDate ? new Date(e.expenseDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          date: e.expenseDate ? new Date(e.expenseDate).toLocaleDateString() : '—',
          approvedBy: e.approvedBy || '—',
        }));
        this.expenses.set(mapped);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load expenses.');
        this.expenses.set([]);
        this.loading.set(false);
      },
    });
  }

  totalAmount = computed(() => this.expenses().reduce((s, e) => s + e.amount, 0));
  categoryCount = computed(() => new Set(this.expenses().map((e) => e.category)).size);

  filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return this.expenses();
    return this.expenses().filter(
      (e) =>
        e.expenseCode.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q),
    );
  });

  openAddModal() {
    this.errorMsg.set('');
    this.editingId.set(null);
    this.form = {
      category: 'Tools & Equipment',
      description: '',
      amount: 500,
      expenseDate: new Date().toISOString().split('T')[0],
    };
    this.showModal.set(true);
  }

  openEditModal(e: ExpenseRow) {
    this.errorMsg.set('');
    this.editingId.set(e.id);
    this.form = {
      category: e.category,
      description: e.description,
      amount: e.amount,
      expenseDate: e.rawDate,
    };
    this.showModal.set(true);
  }

  saveExpense() {
    if (!this.form.description.trim() || Number(this.form.amount) <= 0) {
      this.errorMsg.set('Description and amount (> 0) are required.');
      return;
    }
    this.saving.set(true);
    this.errorMsg.set('');
    const id = this.editingId();
    const payload = {
      category: this.form.category,
      description: this.form.description.trim(),
      amount: Number(this.form.amount),
      expenseDate: this.form.expenseDate,
    };
    const req$ = id ? this.api.updateExpense(id, payload) : this.api.createExpense(payload);
    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.successMsg.set(id ? 'Expense updated in PostgreSQL.' : 'Expense saved to PostgreSQL.');
        this.loadExpenses();
        setTimeout(() => this.successMsg.set(''), 3000);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to save expense.');
      },
    });
  }

  deleteExpense(e: ExpenseRow) {
    if (!confirm(`Delete expense ${e.expenseCode}?`)) return;
    this.saving.set(true);
    this.errorMsg.set('');
    this.api.deleteExpense(e.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMsg.set(`Expense ${e.expenseCode} deleted.`);
        this.loadExpenses();
        setTimeout(() => this.successMsg.set(''), 3000);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to delete expense.');
      },
    });
  }

  exportCsv() {
    const rows = [
      ['Code', 'Category', 'Description', 'Date', 'Amount', 'Approved By'],
      ...this.filtered().map((e) => [e.expenseCode, e.category, e.description, e.date, e.amount, e.approvedBy]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'operational-expenses.csv';
    a.click();
  }
}
