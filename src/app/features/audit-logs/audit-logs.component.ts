import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

export interface AuditLogRow {
  id: string;
  action: string;
  module: string;
  ref: string;
  actor: string;
  detailsText: string;
  ipAddress: string;
  time: string;
}

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #fef3c7; display: flex; align-items: center; justify-content: center; font-size: 22px;">📜</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Enterprise Audit Logs</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">PostgreSQL security & administrative activity ledger.</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="loadLogs()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
          <button (click)="exportCsv()" [disabled]="!logs().length" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">📥 Export CSV</button>
        </div>
      </div>

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="loadLogs()" style="padding: 5px 12px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Retry</button>
        </div>
      }

      <!-- KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 18px;">
        <div (click)="moduleFilter.set('ALL')" [style.border-color]="moduleFilter() === 'ALL' ? '#0284c7' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL AUDIT EVENTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ logs().length }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">MODULES TRACKED</div>
          <div style="font-size: 24px; font-weight: 800; color: #0284c7; margin-top: 4px;">{{ modules().length }}</div>
        </div>
        <div style="background: #fff; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">MATCHING FILTER</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">{{ filtered().length }}</div>
        </div>
      </div>

      <!-- Search & Module Filter -->
      <div style="display: flex; flex-wrap: wrap; gap: 12px; background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search audit logs by action, module, actor, reference, or details..." style="flex: 1; min-width: 240px; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
        <select [ngModel]="moduleFilter()" (ngModelChange)="moduleFilter.set($event)" style="padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px;">
          <option value="ALL">All Modules</option>
          @for (m of modules(); track m) {
            <option [value]="m">{{ m }}</option>
          }
        </select>
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        @if (loading()) {
          <div style="padding: 36px; text-align: center; color: #64748b; font-weight: 600;">Loading audit logs from PostgreSQL...</div>
        } @else {
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Action</th>
                <th style="padding: 12px 16px;">Module</th>
                <th style="padding: 12px 16px;">Actor</th>
                <th style="padding: 12px 16px;">Reference / Details</th>
                <th style="padding: 12px 16px;">IP Address</th>
                <th style="padding: 12px 16px;">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              @for (l of filtered(); track l.id) {
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">{{ l.action }}</td>
                  <td style="padding: 12px 16px;">
                    <span style="background: #eff6ff; color: #1d4ed8; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">{{ l.module }}</span>
                  </td>
                  <td style="padding: 12px 16px;">{{ l.actor }}</td>
                  <td style="padding: 12px 16px; max-width: 320px;">
                    <div style="color: #0284c7; font-weight: 600; font-size: 12px;">{{ l.ref }}</div>
                    @if (l.detailsText !== '—') {
                      <div style="font-size: 11px; color: #64748b; word-break: break-word;">{{ l.detailsText }}</div>
                    }
                  </td>
                  <td style="padding: 12px 16px; color: #64748b; font-size: 12px;">{{ l.ipAddress }}</td>
                  <td style="padding: 12px 16px; color: #64748b;">{{ l.time }}</td>
                </tr>
              }
              @if (!filtered().length) {
                <tr><td colspan="6" style="padding: 28px; text-align: center; color: #64748b;">No audit log records found.</td></tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class AuditLogsComponent implements OnInit {
  searchQuery = signal('');
  moduleFilter = signal('ALL');
  loading = signal(true);
  errorMsg = signal('');
  logs = signal<AuditLogRow[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadLogs();
  }

  loadLogs() {
    this.loading.set(true);
    this.errorMsg.set('');
    this.api.getAuditLogs().subscribe({
      next: (rows: any[]) => {
        const mapped: AuditLogRow[] = (Array.isArray(rows) ? rows : []).map((log) => {
          const userName = log.user
            ? `${log.user.firstName || ''} ${log.user.lastName || ''}`.trim()
            : '';
          const actor = userName
            ? `${userName}${log.user?.role ? ` (${log.user.role})` : ''}`
            : log.user?.role || 'System';
          return {
            id: log.id,
            action: log.action || 'EVENT',
            module: log.entity || 'System',
            ref: log.entityId || '—',
            actor,
            detailsText: log.details
              ? typeof log.details === 'string'
                ? log.details
                : JSON.stringify(log.details)
              : '—',
            ipAddress: log.ipAddress || '—',
            time: log.createdAt ? new Date(log.createdAt).toLocaleString() : '—',
          };
        });
        this.logs.set(mapped);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load audit logs from backend.');
        this.logs.set([]);
        this.loading.set(false);
      },
    });
  }

  modules = computed(() => Array.from(new Set(this.logs().map((l) => l.module))).sort());

  filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const mod = this.moduleFilter();
    return this.logs().filter((l) => {
      if (mod !== 'ALL' && l.module !== mod) return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.module.toLowerCase().includes(q) ||
        l.ref.toLowerCase().includes(q) ||
        l.actor.toLowerCase().includes(q) ||
        l.detailsText.toLowerCase().includes(q)
      );
    });
  });

  exportCsv() {
    const rows = [
      ['ID', 'Action', 'Module', 'Actor', 'Reference', 'IP Address', 'Timestamp'],
      ...this.filtered().map((l) => [l.id, l.action, l.module, l.actor, l.ref, l.ipAddress, l.time]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'audit-logs.csv';
    a.click();
  }
}
