import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { timeout, finalize } from 'rxjs/operators';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-complaints-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1.25rem;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div>
          <div style="display:inline-block; padding:0.2rem 0.65rem; background:#fef2f2; color:#dc2626; border-radius:999px; font-size:0.75rem; font-weight:700; margin-bottom:0.4rem;">
            Customer Grievances & Support
          </div>
          <h1 style="font-size:1.6rem; font-weight:800; color:#0f172a; margin:0;">Customer Complaints & Resolution Center</h1>
          <p style="color:#64748b; font-size:0.88rem; margin:0.25rem 0 0;">
            Review customer complaints, send real-time Admin response messages, and confirm service resolution.
          </p>
        </div>
        <button class="btn btn-secondary" (click)="loadComplaints()" style="padding:0.55rem 1rem; border-radius:8px; border:1px solid #cbd5e1; background:#fff; cursor:pointer; font-weight:600;">
          🔄 Refresh Complaints
        </button>
      </div>

      <div *ngIf="successMsg()" style="background:#dcfce7; border:1.5px solid #16a34a; color:#166534; padding:12px 16px; border-radius:10px; font-weight:700; display:flex; justify-content:space-between; align-items:center;">
        <span>{{ successMsg() }}</span>
        <button type="button" (click)="successMsg.set('')" style="border:none; background:none; color:#166534; font-weight:900; font-size:16px; cursor:pointer;">×</button>
      </div>

      <!-- Summary Pills -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:1rem;">
        <div style="background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:1rem;">
          <div style="font-size:0.75rem; font-weight:700; color:#64748b;">TOTAL TICKETS</div>
          <div style="font-size:1.5rem; font-weight:800; color:#0f172a; margin-top:4px;">{{ complaints().length }}</div>
        </div>
        <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:12px; padding:1rem;">
          <div style="font-size:0.75rem; font-weight:700; color:#991b1b;">OPEN (ACTION NEEDED)</div>
          <div style="font-size:1.5rem; font-weight:800; color:#dc2626; margin-top:4px;">{{ countByStatus('OPEN') }}</div>
        </div>
        <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:12px; padding:1rem;">
          <div style="font-size:0.75rem; font-weight:700; color:#92400e;">UNDER INVESTIGATION</div>
          <div style="font-size:1.5rem; font-weight:800; color:#d97706; margin-top:4px;">{{ countByStatus('UNDER_INVESTIGATION') }}</div>
        </div>
        <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px; padding:1rem;">
          <div style="font-size:0.75rem; font-weight:700; color:#166534;">RESOLVED</div>
          <div style="font-size:1.5rem; font-weight:800; color:#16a34a; margin-top:4px;">{{ countByStatus('RESOLVED') }}</div>
        </div>
      </div>

      <!-- Complaints List -->
      <div *ngIf="loading()" style="padding:2rem; text-align:center; color:#64748b;">Loading customer complaints...</div>

      <div *ngIf="!loading() && complaints().length === 0" style="background:#fff; padding:2rem; border-radius:12px; border:1px solid #e2e8f0; text-align:center; color:#64748b;">
        No customer complaints logged yet.
      </div>

      <div style="display:flex; flex-direction:column; gap:1rem;">
        <div *ngFor="let c of complaints()" style="background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:1.25rem; display:flex; flex-direction:column; gap:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <strong style="color:#dc2626; font-size:0.95rem;">{{ c.complaintNumber }}</strong>
              <span style="padding:3px 10px; border-radius:999px; font-size:0.72rem; font-weight:800;"
                [style.background]="c.status === 'RESOLVED' ? '#dcfce7' : c.status === 'UNDER_INVESTIGATION' ? '#fef3c7' : '#fee2e2'"
                [style.color]="c.status === 'RESOLVED' ? '#166534' : c.status === 'UNDER_INVESTIGATION' ? '#92400e' : '#991b1b'">
                {{ c.status }}
              </span>
              <span style="font-size:0.78rem; color:#64748b;">{{ c.createdAt | date:'medium' }}</span>
            </div>
            <button (click)="openRespondModal(c)" style="padding:0.5rem 1rem; border-radius:8px; border:none; background:#1d4ed8; color:#fff; font-weight:700; font-size:0.8rem; cursor:pointer;">
              💬 Respond & Resolve
            </button>
          </div>

          <div style="background:#f8fafc; padding:10px 14px; border-radius:10px; border:1px solid #e2e8f0;">
            <div style="font-size:0.85rem; font-weight:700; color:#0f172a;">
              👤 {{ c.customer?.fullName || 'Customer' }} • 📞 {{ c.customer?.phone || 'N/A' }} • 📍 {{ c.customer?.area || 'Pune' }}, {{ c.customer?.city || 'Pune' }}
            </div>
            <div style="font-size:0.95rem; font-weight:800; color:#1e293b; margin-top:6px;">{{ c.subject }}</div>
            <div style="font-size:0.85rem; color:#475569; margin-top:4px;">{{ c.description }}</div>
          </div>

          <div *ngIf="c.resolutionNotes" style="background:#f0fdf4; border:1px solid #bbf7d0; padding:10px 14px; border-radius:10px;">
            <div style="font-size:0.72rem; font-weight:800; color:#166534;">💬 ADMIN RESPONSE SENT TO CUSTOMER:</div>
            <div style="font-size:0.85rem; color:#14532d; margin-top:3px;">{{ c.resolutionNotes }}</div>
          </div>
        </div>
      </div>

      <!-- Respond & Resolve Modal -->
      <div *ngIf="selectedComplaint()" style="position:fixed; inset:0; background:rgba(15,23,42,0.55); display:flex; align-items:center; justify-content:center; z-index:999; padding:1rem;">
        <div style="background:#fff; border-radius:16px; width:100%; max-width:540px; padding:1.5rem; box-shadow:0 20px 50px rgba(0,0,0,0.2);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h3 style="margin:0; font-size:1.15rem; font-weight:800; color:#0f172a;">
              Respond to {{ selectedComplaint()?.complaintNumber }}
            </h3>
            <button type="button" (click)="selectedComplaint.set(null)" style="border:none; background:none; font-size:1.4rem; cursor:pointer; color:#64748b;">×</button>
          </div>

          <div style="background:#f8fafc; padding:10px 12px; border-radius:8px; border:1px solid #e2e8f0; margin-bottom:12px; font-size:0.82rem;">
            <div><strong>Customer:</strong> {{ selectedComplaint()?.customer?.fullName }} ({{ selectedComplaint()?.customer?.phone }})</div>
            <div style="margin-top:3px;"><strong>Issue:</strong> {{ selectedComplaint()?.subject }} — {{ selectedComplaint()?.description }}</div>
          </div>

          <div style="margin-bottom:10px;">
            <div style="font-size:0.72rem; font-weight:800; color:#475569; margin-bottom:6px;">QUICK RESPONSE TEMPLATES:</div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              <button type="button" (click)="responseMessage = 'Plumber has been dispatched immediately and is on the way to your location.'"
                style="font-size:0.75rem; padding:4px 8px; border-radius:6px; border:1px solid #cbd5e1; background:#eff6ff; color:#1d4ed8; cursor:pointer;">
                Plumber Dispatched
              </button>
              <button type="button" (click)="responseMessage = 'Your issue has been completely resolved! You can now use the service normally.'"
                style="font-size:0.75rem; padding:4px 8px; border-radius:6px; border:1px solid #cbd5e1; background:#f0fdf4; color:#15803d; cursor:pointer;">
                Work Done — Service Ready
              </button>
            </div>
          </div>

          <label style="display:block; font-size:0.78rem; font-weight:700; color:#334155; margin-bottom:4px;">ADMIN RESPONSE MESSAGE TO CUSTOMER *</label>
          <textarea [(ngModel)]="responseMessage" rows="3" placeholder="Write clear update for customer (e.g. Plumber sent / Work completed, you can now use the service)..."
            style="width:100%; padding:0.65rem; border:1px solid #cbd5e1; border-radius:8px; font-size:0.85rem; margin-bottom:14px;"></textarea>

          <div *ngIf="errorMsg()" style="color:#dc2626; font-size:0.82rem; font-weight:700; margin-bottom:10px; background:#fef2f2; padding:8px 10px; border-radius:6px; border:1px solid #fecaca;">
            ⚠️ {{ errorMsg() }}
          </div>

          <div style="display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap;">
            <button type="button" (click)="selectedComplaint.set(null)" style="padding:0.55rem 1rem; border-radius:8px; border:1px solid #cbd5e1; background:#fff; cursor:pointer;">Cancel</button>
            <button type="button" (click)="submitResponse('UNDER_INVESTIGATION')" [disabled]="saving() || !responseMessage.trim()"
              style="padding:0.55rem 1rem; border-radius:8px; border:none; background:#d97706; color:#fff; font-weight:700; cursor:pointer;">
              {{ saving() ? 'Sending...' : '🔍 Mark In Progress & Reply' }}
            </button>
            <button type="button" (click)="submitResponse('RESOLVED')" [disabled]="saving() || !responseMessage.trim()"
              style="padding:0.55rem 1rem; border-radius:8px; border:none; background:#16a34a; color:#fff; font-weight:700; cursor:pointer;">
              {{ saving() ? 'Sending...' : '✅ Resolve & Notify Customer' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ComplaintsManagementComponent implements OnInit {
  complaints = signal<any[]>([]);
  loading = signal<boolean>(false);
  selectedComplaint = signal<any>(null);
  responseMessage = '';
  saving = signal<boolean>(false);
  errorMsg = signal<string>('');
  successMsg = signal<string>('');

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadComplaints();
  }

  loadComplaints(): void {
    this.loading.set(true);
    this.api.getComplaints().subscribe({
      next: (res) => {
        this.complaints.set(res || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  countByStatus(status: string): number {
    return this.complaints().filter((c) => c.status === status).length;
  }

  openRespondModal(c: any): void {
    this.selectedComplaint.set(c);
    this.responseMessage = c.resolutionNotes || '';
    this.errorMsg.set('');
  }

  submitResponse(status: 'UNDER_INVESTIGATION' | 'RESOLVED'): void {
    const current = this.selectedComplaint();
    if (!current || !this.responseMessage.trim()) return;
    this.saving.set(true);
    this.errorMsg.set('');
    this.api.respondToComplaint(current.id, {
      status,
      resolutionNotes: this.responseMessage.trim(),
    }).pipe(
      timeout(8000),
      finalize(() => this.saving.set(false))
    ).subscribe({
      next: () => {
        const cmpNo = current.complaintNumber || 'Ticket';
        const custName = current.customer?.fullName || 'Customer';
        this.selectedComplaint.set(null);
        this.responseMessage = '';
        this.successMsg.set(`✅ Response sent to ${custName} for ${cmpNo} (${status})!`);
        this.loadComplaints();
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || err?.message || 'Backend error! Please restart Backend (KILL_AND_RESTART_BACKEND.bat) and try again.');
      },
    });
  }
}
