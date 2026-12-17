import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

export interface NotificationRow {
  id: string;
  title: string;
  message: string;
  recipient: string;
  type: string;
  isRead: boolean;
  time: string;
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #fef3c7; display: flex; align-items: center; justify-content: center; font-size: 22px;">🔔</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Notifications Center</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">PostgreSQL in-app dispatch, booking & stock alerts.</p>
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button (click)="loadNotifications()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh</button>
          <button (click)="markAllRead()" [disabled]="!unreadCount()" style="padding: 9px 16px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer;">✓ Mark All Read</button>
        </div>
      </div>

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="loadNotifications()" style="padding: 5px 12px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Retry</button>
        </div>
      }

      <!-- Clickable KPIs -->
      <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 18px;">
        <div (click)="filterStatus.set('ALL')" [style.border-color]="filterStatus() === 'ALL' ? '#0284c7' : '#e2e8f0'" style="background: #fff; padding: 16px; border-radius: 12px; border: 2px solid #e2e8f0; cursor: pointer;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b;">TOTAL NOTIFICATIONS</div>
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
        <input [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" placeholder="🔍 Search notifications by title, message, or recipient..." style="width: 100%; padding: 9px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; box-sizing: border-box;" />
      </div>

      <!-- Table -->
      <div class="table-responsive" style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden;">
        @if (loading()) {
          <div style="padding: 36px; text-align: center; color: #64748b; font-weight: 600;">Loading notifications from PostgreSQL...</div>
        } @else {
          <table class="enterprise-table" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569;">
                <th style="padding: 12px 16px;">Notification</th>
                <th style="padding: 12px 16px;">Recipient</th>
                <th style="padding: 12px 16px;">Type</th>
                <th style="padding: 12px 16px;">Time</th>
                <th style="padding: 12px 16px;">Status</th>
                <th style="padding: 12px 16px;">Action</th>
              </tr>
            </thead>
            <tbody>
              @for (a of filtered(); track a.id) {
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 12px 16px;">
                    <div style="font-weight: 700; color: #0f172a;">{{ a.title }}</div>
                    @if (a.message) {
                      <div style="font-size: 12px; color: #64748b; margin-top: 2px;">{{ a.message }}</div>
                    }
                  </td>
                  <td style="padding: 12px 16px; color: #0284c7; font-weight: 600;">{{ a.recipient }}</td>
                  <td style="padding: 12px 16px;"><span style="background: #f1f5f9; color: #334155; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 700;">{{ a.type }}</span></td>
                  <td style="padding: 12px 16px; color: #64748b;">{{ a.time }}</td>
                  <td style="padding: 12px 16px;">
                    <span [style.background]="a.isRead ? '#dcfce7' : '#fef3c7'" [style.color]="a.isRead ? '#15803d' : '#b45309'" style="padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">
                      {{ a.isRead ? 'READ' : 'UNREAD' }}
                    </span>
                  </td>
                  <td style="padding: 12px 16px;">
                    @if (!a.isRead) {
                      <button (click)="markRead(a)" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1; background: #fff; font-size: 12px; font-weight: 600; cursor: pointer;">✓ Mark Read</button>
                    } @else {
                      <span style="color: #94a3b8; font-size: 12px;">—</span>
                    }
                  </td>
                </tr>
              }
              @if (!filtered().length) {
                <tr><td colspan="6" style="padding: 28px; text-align: center; color: #64748b;">No notifications found.</td></tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class NotificationsComponent implements OnInit {
  searchQuery = signal('');
  filterStatus = signal<'ALL' | 'UNREAD' | 'READ'>('ALL');
  loading = signal(true);
  errorMsg = signal('');
  alerts = signal<NotificationRow[]>([]);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadNotifications();
  }

  loadNotifications() {
    this.loading.set(true);
    this.errorMsg.set('');
    this.api.getOperationsNotifications('ALL').subscribe({
      next: (res: any) => {
        const raw = Array.isArray(res) ? res : (res?.items || res?.list || []);
        const mapped: NotificationRow[] = raw.map((n: any) => ({
          id: n.id,
          title: n.title || 'Notification',
          message: n.message || '',
          recipient: n.recipient || 'SYSTEM',
          type: n.type || 'INFO',
          isRead: Boolean(n.isRead),
          time: n.createdAt ? new Date(n.createdAt).toLocaleString() : '—',
        }));
        this.alerts.set(mapped);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load notifications.');
        this.alerts.set([]);
        this.loading.set(false);
      },
    });
  }

  unreadCount = computed(() => this.alerts().filter((a) => !a.isRead).length);

  filtered = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const fs = this.filterStatus();
    return this.alerts().filter((a) => {
      if (fs === 'UNREAD' && a.isRead) return false;
      if (fs === 'READ' && !a.isRead) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.message.toLowerCase().includes(q) ||
        a.recipient.toLowerCase().includes(q)
      );
    });
  });

  markRead(a: NotificationRow) {
    this.api.markOperationsNotificationRead(a.id).subscribe({
      next: () => {
        this.alerts.update((list) => list.map((x) => (x.id === a.id ? { ...x, isRead: true } : x)));
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to mark notification as read.');
      },
    });
  }

  markAllRead() {
    this.api.markAllOperationsNotificationsRead('ALL').subscribe({
      next: () => {
        this.alerts.update((list) => list.map((x) => ({ ...x, isRead: true })));
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to mark all notifications as read.');
      },
    });
  }
}
