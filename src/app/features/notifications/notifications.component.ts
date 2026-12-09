import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #fef3c7; display: flex; align-items: center; justify-content: center; font-size: 22px;">🔔</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Notification Broadcast Center</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">Live dispatch alerts & broadcast messages to plumbers and customers.</p>
          </div>
        </div>
        <button (click)="showModal.set(true)" style="padding: 9px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">+ Send Broadcast</button>
      </div>

      <!-- Clickable KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 18px;">
        <div (click)="filterStatus.set('ALL')" [style.border-color]="filterStatus() === 'ALL' ? '#0284c7' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL ALERTS</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px;">{{ alerts().length }}</div>
        </div>
        <div (click)="filterStatus.set('UNREAD')" [style.border-color]="filterStatus() === 'UNREAD' ? '#d97706' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">UNREAD</div>
          <div style="font-size: 24px; font-weight: 800; color: #d97706; margin-top: 4px;">{{ unreadCount() }}</div>
        </div>
        <div (click)="filterStatus.set('READ')" [style.border-color]="filterStatus() === 'READ' ? '#16a34a' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">READ</div>
          <div style="font-size: 24px; font-weight: 800; color: #16a34a; margin-top: 4px;">{{ alerts().length - unreadCount() }}</div>
        </div>
      </div>

      <!-- Search -->
      <div style="background: #fff; padding: 14px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search notifications..." style="width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
              <th style="padding: 12px 16px;">Title</th>
              <th style="padding: 12px 16px;">Target</th>
              <th style="padding: 12px 16px;">Time</th>
              <th style="padding: 12px 16px;">Status</th>
              <th style="padding: 12px 16px;">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (a of filtered(); track a.id) {
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 12px 16px; font-weight: 700; color: #0f172a;">{{ a.title }}</td>
                <td style="padding: 12px 16px; color: #0284c7; font-weight: 600;">{{ a.target }}</td>
                <td style="padding: 12px 16px; color: #64748b;">{{ a.time }}</td>
                <td style="padding: 12px 16px;">
                  <span [style.background]="a.read ? '#dcfce7' : '#fef3c7'" [style.color]="a.read ? '#15803d' : '#b45309'" style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">
                    {{ a.read ? 'READ' : 'UNREAD' }}
                  </span>
                </td>
                <td style="padding: 12px 16px;">
                  <button (click)="toggleRead(a)" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; font-size: 12px; font-weight: 600; cursor: pointer;">
                    {{ a.read ? 'Mark Unread' : '✓ Mark Read' }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Broadcast Modal -->
      @if (showModal()) {
        <div (click)="showModal.set(false)" style="position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;">
          <div (click)="$event.stopPropagation()" style="background: #fff; padding: 24px; border-radius: 16px; width: 400px; max-width: 92vw;">
            <h3 style="margin: 0 0 14px; font-size: 18px;">📢 Send Broadcast</h3>
            <select [(ngModel)]="newTarget" style="width: 100%; padding: 9px; margin-bottom: 10px; border: 1px solid #cbd5e1; border-radius: 8px;">
              <option value="All Plumbers">All Plumbers</option>
              <option value="All Customers">All Customers</option>
            </select>
            <input [(ngModel)]="newTitle" placeholder="Message / Alert Title..." style="width: 100%; padding: 9px; margin-bottom: 16px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button (click)="showModal.set(false)" style="padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer;">Cancel</button>
              <button (click)="sendBroadcast()" style="padding: 8px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">Send</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class NotificationsComponent implements OnInit {
  searchQuery = signal('');
  filterStatus = signal<'ALL' | 'UNREAD' | 'READ'>('ALL');
  showModal = signal(false);
  newTarget = 'All Plumbers';
  newTitle = '';
  alerts = signal<any[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getJobs().subscribe({
      next: (jobs: any[]) => {
        const mapped = (jobs || []).map((j, i) => ({
          id: j.id || String(i),
          title: `Job ${j.jobNumber}: ${j.status}`,
          target: j.plumber?.fullName || 'Fleet',
          time: new Date(j.updatedAt || j.createdAt || Date.now()).toLocaleString(),
          read: j.status === 'COMPLETED',
        }));
        this.alerts.set(mapped);
      },
    });
  }

  unreadCount = computed(() => this.alerts().filter((a) => !a.read).length);

  filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const fs = this.filterStatus();
    return this.alerts().filter((a) => {
      if (fs === 'UNREAD' && a.read) return false;
      if (fs === 'READ' && !a.read) return false;
      if (!q) return true;
      return a.title.toLowerCase().includes(q) || a.target.toLowerCase().includes(q);
    });
  });

  toggleRead(a: any) {
    this.alerts.update((list) => list.map((x) => (x.id === a.id ? { ...x, read: !x.read } : x)));
  }

  sendBroadcast() {
    if (!this.newTitle.trim()) return;
    this.alerts.update((list) => [
      { id: String(Date.now()), title: this.newTitle.trim(), target: this.newTarget, time: 'Just now', read: false },
      ...list,
    ]);
    this.newTitle = '';
    this.showModal.set(false);
  }
}
