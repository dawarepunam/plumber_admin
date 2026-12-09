import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-supervisor-payroll-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="payroll-container">
      <div class="page-header">
        <div class="header-left">
          <div class="icon-badge">💼</div>
          <div>
            <h1>Supervisor Monthly Payroll & Remuneration</h1>
            <p class="subtitle">Fixed monthly salary, attendance audit, performance bonuses, and direct disbursement</p>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" (click)="openRunPayrollModal()">⚡ Run Monthly Payroll</button>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-icon">📋</div>
          <div class="kpi-info">
            <span class="label">Total Supervisors</span>
            <span class="value">{{ supervisors.length }}</span>
          </div>
        </div>
        <div class="kpi-card highlight">
          <div class="kpi-icon">💵</div>
          <div class="kpi-info">
            <span class="label">Total Monthly Payroll</span>
            <span class="value">₹{{ summary.totalSupervisorPayroll | number }}</span>
          </div>
        </div>
        <div class="kpi-card warning">
          <div class="kpi-icon">⏳</div>
          <div class="kpi-info">
            <span class="label">Pending Approval</span>
            <span class="value">₹{{ summary.pendingSupervisorApproval | number }}</span>
          </div>
        </div>
        <div class="kpi-card success">
          <div class="kpi-icon">✅</div>
          <div class="kpi-info">
            <span class="label">Disbursed This Month</span>
            <span class="value">₹{{ summary.paidSupervisorPayroll | number }}</span>
          </div>
        </div>
      </div>

      <!-- Supervisor Salaries Table -->
      <div class="table-card mb-4">
        <div class="table-header">
          <h2>Supervisor Salary Configurations (Fixed Monthly Remuneration)</h2>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Supervisor ID</th>
                <th>Full Name</th>
                <th>Department / Area</th>
                <th>Monthly Fixed Salary</th>
                <th>Assigned Technicians</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let s of supervisors">
                <td><span class="code">{{ s.supervisorId }}</span></td>
                <td><strong>{{ s.user?.firstName }} {{ s.user?.lastName }}</strong></td>
                <td>{{ s.assignedArea || 'Pune Central & West' }}</td>
                <td><strong class="currency">₹{{ s.salaryConfig?.monthlySalary || 25000 }}</strong></td>
                <td>{{ s.plumbers?.length || 3 }} Plumbers Monitored</td>
                <td>
                  <button class="btn btn-sm btn-outline" (click)="openSalaryConfig(s)">✏️ Configure Salary</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Monthly Payroll Records Table -->
      <div class="table-card">
        <div class="table-header">
          <h2>Monthly Payroll Ledgers & Disbursement Audit</h2>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Payroll #</th>
                <th>Supervisor</th>
                <th>Month</th>
                <th>Base</th>
                <th>Bonus</th>
                <th>Deductions</th>
                <th>Net Payable</th>
                <th>Status</th>
                <th>Disbursement Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of payrolls">
                <td><span class="code">{{ p.payrollNumber }}</span></td>
                <td>{{ p.supervisor?.user?.firstName }} {{ p.supervisor?.user?.lastName }}</td>
                <td><strong>{{ p.payrollMonth }}</strong></td>
                <td>₹{{ p.baseSalary }}</td>
                <td><span class="bonus">+₹{{ p.bonus }}</span></td>
                <td><span class="deduction">-₹{{ p.deductions }}</span></td>
                <td><strong class="net-currency">₹{{ p.netSalary }}</strong></td>
                <td>
                  <span class="pill" [ngClass]="getStatusClass(p.status)">{{ p.status }}</span>
                </td>
                <td>
                  <div class="action-buttons">
                    <button *ngIf="p.status === 'CALCULATED' || p.status === 'PENDING_APPROVAL'" class="btn btn-sm btn-primary" (click)="approvePayroll(p)">
                      ✓ Approve
                    </button>
                    <button *ngIf="p.status === 'APPROVED'" class="btn btn-sm btn-success" (click)="processPayout(p)">
                      💳 Disburse Payout
                    </button>
                    <span *ngIf="p.status === 'PAID'" class="paid-ref">
                      Txn: {{ p.providerTxnRef || 'RZPX_COMPLETED' }}
                    </span>
                  </div>
                </td>
              </tr>
              <tr *ngIf="payrolls.length === 0">
                <td colspan="9" class="text-center py-4">No monthly payroll batches generated. Click 'Run Monthly Payroll' to calculate.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODAL: Configure Salary -->
      <div *ngIf="selectedSupervisorForSalary" class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-header">
            <h3>Set Monthly Salary: {{ selectedSupervisorForSalary.user?.firstName }}</h3>
            <button class="close-btn" (click)="selectedSupervisorForSalary = null">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Monthly Fixed Remuneration (₹)</label>
              <input type="number" [(ngModel)]="salaryForm.monthlySalary" class="form-control" />
              <small class="help">Standard base monthly remuneration before incentives and attendance audit.</small>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="selectedSupervisorForSalary = null">Cancel</button>
            <button class="btn btn-primary" (click)="saveSalaryConfig()">Save Salary</button>
          </div>
        </div>
      </div>

      <!-- MODAL: Run Payroll -->
      <div *ngIf="showRunPayrollModal" class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-header">
            <h3>Calculate Monthly Payroll Batch</h3>
            <button class="close-btn" (click)="showRunPayrollModal = false">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Select Supervisor</label>
              <select [(ngModel)]="runPayrollForm.supervisorId" class="form-control">
                <option *ngFor="let sup of supervisors" [value]="sup.id">
                  {{ sup.user?.firstName }} {{ sup.user?.lastName }} ({{ sup.supervisorId }})
                </option>
              </select>
            </div>
            <div class="form-group">
              <label>Payroll Month (YYYY-MM)</label>
              <input type="month" [(ngModel)]="runPayrollForm.payrollMonth" class="form-control" />
            </div>
            <div class="form-row">
              <div class="form-group col">
                <label>Quality & SLA Bonus (₹)</label>
                <input type="number" [(ngModel)]="runPayrollForm.bonus" class="form-control" />
              </div>
              <div class="form-group col">
                <label>Leave / TDS Deductions (₹)</label>
                <input type="number" [(ngModel)]="runPayrollForm.deductions" class="form-control" />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showRunPayrollModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="executeRunPayroll()">Run Calculation</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .payroll-container { padding: 24px; max-width: 1400px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .icon-badge { font-size: 32px; background: #EEF2F6; width: 60px; height: 60px; display: flex; align-items: center; justify-content: center; border-radius: 12px; }
    h1 { font-size: 24px; font-weight: 700; color: #1E293B; margin: 0; }
    .subtitle { color: #64748B; margin: 4px 0 0; font-size: 14px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .kpi-card { background: #FFFFFF; border-radius: 12px; padding: 20px; display: flex; align-items: center; gap: 16px; border: 1px solid #E2E8F0; }
    .kpi-card.highlight { border-left: 4px solid #0284C7; }
    .kpi-card.warning { border-left: 4px solid #F59E0B; }
    .kpi-card.success { border-left: 4px solid #10B981; }
    .kpi-icon { font-size: 28px; }
    .kpi-info { display: flex; flex-direction: column; }
    .kpi-info .label { font-size: 12px; color: #64748B; font-weight: 600; text-transform: uppercase; }
    .kpi-info .value { font-size: 22px; font-weight: 700; color: #0F172A; }
    .table-card { background: #FFFFFF; border-radius: 12px; border: 1px solid #E2E8F0; overflow: hidden; }
    .mb-4 { margin-bottom: 24px; }
    .table-header { padding: 16px 20px; border-bottom: 1px solid #E2E8F0; }
    .table-header h2 { font-size: 16px; margin: 0; font-weight: 700; }
    .data-table { width: 100%; border-collapse: collapse; text-align: left; }
    .data-table th, .data-table td { padding: 14px 18px; border-bottom: 1px solid #F1F5F9; font-size: 13px; }
    .data-table th { background: #F8FAFC; color: #475569; font-weight: 600; }
    .code { font-family: monospace; color: #0284C7; font-weight: 600; }
    .currency { font-weight: 600; color: #334155; }
    .net-currency { color: #059669; font-size: 15px; font-weight: 700; }
    .bonus { color: #10B981; font-weight: 600; }
    .deduction { color: #EF4444; font-weight: 600; }
    .paid-ref { font-size: 11px; color: #059669; font-weight: 600; }
    .pill { display: inline-block; padding: 3px 8px; border-radius: 6px; font-size: 10px; font-weight: 700; }
    .pill-calculated { background: #FEF3C7; color: #92400E; }
    .pill-approved { background: #DBEAFE; color: #1E40AF; }
    .pill-paid { background: #DCFCE7; color: #166534; }
    .action-buttons { display: flex; gap: 6px; }
    .btn { padding: 8px 14px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer; border: none; }
    .btn-sm { padding: 4px 8px; font-size: 11px; }
    .btn-primary { background: #0284C7; color: #FFFFFF; }
    .btn-success { background: #10B981; color: #FFFFFF; }
    .btn-outline { background: #FFFFFF; border: 1px solid #CBD5E1; color: #334155; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 999; }
    .modal-box { background: #FFFFFF; border-radius: 12px; width: 480px; max-width: 90vw; padding: 24px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); }
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .modal-header h3 { margin: 0; font-size: 16px; font-weight: 700; }
    .close-btn { background: none; border: none; font-size: 18px; cursor: pointer; }
    .form-group { margin-bottom: 14px; }
    .form-group label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 6px; color: #334155; }
    .form-control { width: 100%; padding: 8px 12px; border: 1px solid #CBD5E1; border-radius: 6px; box-sizing: border-box; }
    .form-row { display: flex; gap: 12px; }
    .col { flex: 1; }
    .help { font-size: 10px; color: #64748B; margin-top: 4px; display: block; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }
  `]
})
export class SupervisorPayrollManagementComponent implements OnInit {
  supervisors: any[] = [];
  payrolls: any[] = [];
  summary: any = {
    totalSupervisorPayroll: 0,
    pendingSupervisorApproval: 0,
    paidSupervisorPayroll: 0,
  };

  selectedSupervisorForSalary: any = null;
  salaryForm = { monthlySalary: 25000 };

  showRunPayrollModal = false;
  runPayrollForm = { supervisorId: '', payrollMonth: '2026-11', bonus: 2000, deductions: 500 };

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadAllData();
  }

  loadAllData(): void {
    this.apiService.getSupervisors().subscribe({
      next: (data) => {
        this.supervisors = data || [];
        if (this.supervisors.length > 0 && !this.runPayrollForm.supervisorId) {
          this.runPayrollForm.supervisorId = this.supervisors[0].id;
        }
      },
      error: () => {},
    });
    this.apiService.getSupervisorPayrolls().subscribe({
      next: (data) => (this.payrolls = data || []),
      error: () => {},
    });
    this.apiService.getFinanceAndEarningsSummary().subscribe({
      next: (data) => (this.summary = data || this.summary),
      error: () => {},
    });
  }

  getStatusClass(status: string): string {
    if (status === 'PAID') return 'pill-paid';
    if (status === 'APPROVED') return 'pill-approved';
    return 'pill-calculated';
  }

  openSalaryConfig(sup: any): void {
    this.selectedSupervisorForSalary = sup;
    this.salaryForm.monthlySalary = sup.salaryConfig?.monthlySalary || 25000;
  }

  saveSalaryConfig(): void {
    if (!this.selectedSupervisorForSalary) return;
    this.apiService.setSupervisorSalary(
      this.selectedSupervisorForSalary.id,
      this.salaryForm.monthlySalary
    ).subscribe({
      next: () => {
        alert('Supervisor monthly remuneration saved successfully!');
        this.selectedSupervisorForSalary = null;
        this.loadAllData();
      },
      error: (err) => alert(err?.error?.message || 'Failed to save salary'),
    });
  }

  openRunPayrollModal(): void {
    this.showRunPayrollModal = true;
  }

  executeRunPayroll(): void {
    if (!this.runPayrollForm.supervisorId) return;
    this.apiService.calculateSupervisorMonthlyPayroll(this.runPayrollForm.supervisorId, {
      payrollMonth: this.runPayrollForm.payrollMonth,
      bonus: this.runPayrollForm.bonus,
      deductions: this.runPayrollForm.deductions,
    }).subscribe({
      next: () => {
        alert('Monthly payroll batch calculated successfully!');
        this.showRunPayrollModal = false;
        this.loadAllData();
      },
      error: (err) => alert(err?.error?.message || 'Failed to calculate payroll'),
    });
  }

  approvePayroll(p: any): void {
    this.apiService.approveSupervisorPayroll(p.id, 'admin-1').subscribe({
      next: () => {
        alert('Supervisor monthly payroll approved!');
        this.loadAllData();
      },
      error: (err) => alert(err?.error?.message || 'Approval failed'),
    });
  }

  processPayout(p: any): void {
    this.apiService.processSupervisorSalaryPayout(p.id).subscribe({
      next: (res) => {
        alert(res.message || 'Supervisor salary disbursed successfully!');
        this.loadAllData();
      },
      error: (err) => alert(err?.error?.message || 'Payout failed'),
    });
  }
}
