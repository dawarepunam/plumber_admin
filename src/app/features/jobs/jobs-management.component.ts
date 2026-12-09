import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-jobs-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="jobs-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="badge-tag">Field Work Orders</div>
          <h1>Active Jobs & Execution Lifecycle</h1>
          <p>Real-time field plumber progress tracking, GPS arrival checks, milestone updates, and material requisition.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" (click)="loadJobs()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
            Refresh Jobs
          </button>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div *ngIf="assignSuccessMsg" style="background:#dcfce7; border:1.5px solid #16a34a; color:#166534; padding:12px 16px; border-radius:10px; font-weight:700; display:flex; justify-content:space-between; align-items:center;">
        <span>{{ assignSuccessMsg }}</span>
        <button type="button" (click)="assignSuccessMsg = ''" style="border:none; background:none; color:#166534; font-weight:900; font-size:16px; cursor:pointer;">×</button>
      </div>
      <div class="metrics-strip">
        <div class="metric-pill">
          <div class="metric-icon blue">⚡</div>
          <div class="metric-info">
            <span class="label">Total Work Orders</span>
            <strong class="value">{{ jobs().length }}</strong>
          </div>
        </div>
        <div class="metric-pill">
          <div class="metric-icon yellow">🚗</div>
          <div class="metric-info">
            <span class="label">En Route / Travel</span>
            <strong class="value">{{ getStatusCount('EN_ROUTE') }}</strong>
          </div>
        </div>
        <div class="metric-pill">
          <div class="metric-icon green">🔧</div>
          <div class="metric-info">
            <span class="label">In Progress</span>
            <strong class="value">{{ getStatusCount('IN_PROGRESS') }}</strong>
          </div>
        </div>
        <div class="metric-pill">
          <div class="metric-icon purple">✅</div>
          <div class="metric-info">
            <span class="label">Completed Today</span>
            <strong class="value">{{ getStatusCount('COMPLETED') }}</strong>
          </div>
        </div>
      </div>

      <!-- Toolbar -->
      <div class="toolbar-card">
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" placeholder="Search by Job #, plumber, customer..." [(ngModel)]="searchTerm" (input)="filterJobs()" />
        </div>
        <div class="filter-group">
          <select [(ngModel)]="statusFilter" (change)="loadJobs()">
            <option value="">All Statuses</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="ACCEPTED">Accepted by Plumber</option>
            <option value="EN_ROUTE">En Route (Travel)</option>
            <option value="ARRIVED">Arrived on Site</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="PAUSED">Paused</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      </div>

      <!-- Main Layout: Jobs List & Live Execution Detail Pane -->
      <div class="jobs-layout">
        <!-- Left: Jobs List -->
        <div class="jobs-list-panel">
          <div *ngIf="loading()" class="loading-state">
            <div class="spinner"></div>
            <span>Fetching work orders...</span>
          </div>

          <div *ngIf="!loading() && filteredJobs().length === 0" class="empty-state">
            <span>No jobs matching criteria</span>
          </div>

          <div 
            *ngFor="let job of filteredJobs()" 
            class="job-card" 
            [class.active]="selectedJob?.id === job.id"
            (click)="selectJob(job)"
          >
            <div class="job-card-top">
              <strong class="job-num">{{ job.jobNumber }}</strong>
              <span class="status-badge" [ngClass]="job.status.toLowerCase()">{{ job.status }}</span>
            </div>
            
            <div class="job-cust">
              <span class="cust-name">👤 {{ job.booking?.customer?.fullName || job.booking?.customer?.name || 'Customer' }}</span>
              <span class="cust-loc">📍 {{ getCustomerAddress(job) }}</span>
            </div>

            <div class="job-plumber">
              <span class="plumber-name">👷 {{ job.plumber ? (job.plumber.fullName || job.plumber.name) : 'Unassigned Plumber' }}</span>
              <span class="time-stamp">{{ job.createdAt | date:'shortTime' }}</span>
            </div>
            <div *ngIf="job.inspections?.length" style="margin-top:6px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span
                style="font-size:10px; font-weight:800; padding:2px 8px; border-radius:999px;"
                [style.background]="job.inspections[0].status === 'PASSED' ? '#dcfce7' : '#fee2e2'"
                [style.color]="job.inspections[0].status === 'PASSED' ? '#166534' : '#991b1b'"
              >
                {{ job.inspections[0].status === 'PASSED' ? '🛡️ QA PASSED' : '⚠️ QA FAILED' }} ({{ job.inspections[0].scorePercent || 100 }}%)
              </span>
              <span *ngIf="job.plumber?.rating" style="font-size:10px; font-weight:800; color:#b45309; background:#fef3c7; padding:2px 7px; border-radius:999px;">
                ⭐ {{ job.plumber.rating }}
              </span>
            </div>
          </div>
        </div>

        <!-- Right: Real-time Execution Lifecycle & Progress Console -->
        <div class="job-detail-panel" *ngIf="selectedJob">
          <div class="detail-header">
            <div>
              <h2>Work Order #{{ selectedJob.jobNumber }}</h2>
              <span class="booking-link">Linked to Booking: {{ selectedJob.booking?.bookingNumber }}</span>
            </div>
            <div class="header-badges" style="display:flex; gap:8px; align-items:center;">
              <button class="btn btn-primary" (click)="openAssignModal()">
                👷 {{ selectedJob.plumberId ? 'Reassign / Issue Inventory' : 'Assign Plumber & Inventory' }}
              </button>
              <span class="status-badge large" [ngClass]="selectedJob.status.toLowerCase()">
                {{ selectedJob.status }}
              </span>
            </div>
          </div>

          <!-- Service Closure & 3-Party Verification Banner (Plumber + Supervisor QA + Customer Payment) -->
          <div
            style="border-radius:10px; padding:12px 16px; margin-bottom:12px; border:1px solid;"
            [style.background]="selectedJob.status === 'COMPLETED' && selectedJob.inspections?.[0]?.status === 'PASSED' && getJobPaidAmount(selectedJob) >= (selectedJob.booking?.estimatedCost || 1) - 1 ? '#dcfce7' : '#f8fafc'"
            [style.border-color]="selectedJob.status === 'COMPLETED' && selectedJob.inspections?.[0]?.status === 'PASSED' && getJobPaidAmount(selectedJob) >= (selectedJob.booking?.estimatedCost || 1) - 1 ? '#86efac' : '#e2e8f0'"
          >
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <strong style="font-size:13px;"
                [style.color]="selectedJob.status === 'COMPLETED' && selectedJob.inspections?.[0]?.status === 'PASSED' && getJobPaidAmount(selectedJob) >= (selectedJob.booking?.estimatedCost || 1) - 1 ? '#166534' : '#0f172a'">
                {{
                  selectedJob.status === 'COMPLETED' && selectedJob.inspections?.[0]?.status === 'PASSED' && getJobPaidAmount(selectedJob) >= (selectedJob.booking?.estimatedCost || 1) - 1
                    ? '🎉 SERVICE FULLY COMPLETED & 100% SETTLED'
                    : (selectedJob.inspections?.[0]?.status === 'PASSED'
                        ? '🛡️ Supervisor QA PASSED — Awaiting Remaining Customer Payment'
                        : (selectedJob.status === 'COMPLETED'
                            ? '✅ Plumber Work Completed — Ready for Supervisor QA'
                            : '⏳ Service In Progress (' + selectedJob.status + ')'))
                }}
              </strong>
              <div style="display:flex; gap:10px; font-size:11px; font-weight:700; color:#334155;">
                <span>👷 Work: {{ selectedJob.status === 'COMPLETED' ? 'Done ✓' : selectedJob.status }}</span>
                <span>🛡️ QA: {{ selectedJob.inspections?.[0]?.status || 'Pending' }}</span>
                <span>💳 Paid: ₹{{ getJobPaidAmount(selectedJob) }} / ₹{{ selectedJob.booking?.estimatedCost || 0 }}</span>
              </div>
            </div>
          </div>

          <!-- Customer, Work & Payment Context Banner -->
          <div class="site-info-banner">
            <div class="info-block">
              <label>Customer Details</label>
              <strong>{{ selectedJob.booking?.customer?.fullName || selectedJob.booking?.customer?.name || 'Customer' }}</strong>
              <span>📞 {{ selectedJob.booking?.customer?.phone || 'N/A' }}</span>
            </div>
            <div class="info-block">
              <label>Service Site Location</label>
              <strong>{{ getCustomerAddress(selectedJob) }}</strong>
              <span>{{ selectedJob.booking?.customer?.city || 'Pune' }}</span>
            </div>
            <div class="info-block">
              <label>Assigned Plumber</label>
              <strong>{{ selectedJob.plumber?.fullName || selectedJob.plumber?.name || 'Unassigned' }}</strong>
              <span>{{ selectedJob.plumber?.phone || 'Tap Assign Plumber above' }}</span>
            </div>
            <div class="info-block">
              <label>Payment & Estimate</label>
              <strong>Paid: ₹{{ getJobPaidAmount(selectedJob) }} / ₹{{ selectedJob.booking?.estimatedCost || 0 }}</strong>
              <span>{{ selectedJob.booking?.payments?.length || 0 }} receipt(s)</span>
            </div>
          </div>

          <!-- Work To Be Performed & Customer Notes -->
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px 16px;">
            <div style="font-size:11px; font-weight:800; color:#475569; text-transform:uppercase;">Work To Do & Customer Problem</div>
            <div style="font-size:14px; font-weight:700; color:#0f172a; margin-top:4px;">
              🔧 {{ selectedJob.booking?.service?.name || 'Plumbing Service' }}
            </div>
            <div *ngIf="selectedJob.booking?.enquiry?.description" style="font-size:12px; color:#334155; margin-top:4px; white-space:pre-line;">
              {{ selectedJob.booking.enquiry.description }}
            </div>
            <div *ngIf="selectedJob.plumberNotes" style="font-size:12px; color:#1d4ed8; margin-top:6px; font-weight:600;">
              📋 Admin Instructions to Plumber: {{ selectedJob.plumberNotes }}
            </div>
          </div>

          <!-- Field Action Simulation Panel (Mobile App Workflows) -->
          <div class="action-control-card">
            <div class="control-card-header">
              <h3>Field Technician Simulation Actions</h3>
              <span class="hint">Emulates real-world mobile app events sent by plumber</span>
            </div>
            <div class="action-buttons-flow">
              <button class="flow-btn" [disabled]="selectedJob.status !== 'ASSIGNED'" (click)="simulatePlumberResponse(true)">
                <span class="icon">👍</span> Accept Job
              </button>
              <button class="flow-btn warning" [disabled]="selectedJob.status !== 'ASSIGNED'" (click)="simulatePlumberResponse(false)">
                <span class="icon">👎</span> Reject Job
              </button>
              <button class="flow-btn" [disabled]="selectedJob.status !== 'ACCEPTED'" (click)="updateProgress('EN_ROUTE', 'Plumber started bike travel from Viman Nagar')">
                <span class="icon">🛵</span> Start Travel (En Route)
              </button>
              <button class="flow-btn" [disabled]="selectedJob.status !== 'EN_ROUTE'" (click)="updateProgress('ARRIVED', 'Plumber arrived at customer doorstep', 18.5679, 73.9143)">
                <span class="icon">📍</span> Arrived (GPS Check)
              </button>
              <button class="flow-btn" [disabled]="selectedJob.status !== 'ARRIVED' && selectedJob.status !== 'PAUSED'" (click)="updateProgress('IN_PROGRESS', 'Work started, customer valve isolated')">
                <span class="icon">🔧</span> Start Work
              </button>
              <button class="flow-btn alert" [disabled]="selectedJob.status !== 'IN_PROGRESS'" (click)="updateProgress('PAUSED', 'Paused due to additional spare parts required')">
                <span class="icon">⏸️</span> Pause Work
              </button>
              <button class="flow-btn success" [disabled]="selectedJob.status !== 'IN_PROGRESS'" (click)="updateProgress('COMPLETED', 'All leakages fixed, pressure tested OK')">
                <span class="icon">✅</span> Mark Completed
              </button>
            </div>
          </div>

          <!-- Supervisor Visit Request -> Customer Confirm -> QA Inspection Report -->
          <div class="action-control-card" style="background:#f0f9ff; border-color:#bae6fd;">
            <div class="control-card-header">
              <h3>🛡️ Supervisor QA Visit & Inspection Report</h3>
              <span class="hint">1) Request Customer Visit → 2) Customer Confirms → 3) Submit QA Report to Admin & Unlock Final 30%</span>
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:10px;">
              <input
                type="text"
                [(ngModel)]="supervisorVisitMsg"
                placeholder="Message to Customer: Can Supervisor visit now to inspect work?"
                style="flex:2; min-width:220px; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; font-size:12px;"
              />
              <button class="btn btn-primary" (click)="sendSupervisorVisitRequest()" [disabled]="sendingVisitReq">
                {{ sendingVisitReq ? 'Sending...' : '📩 Send Visit Request to Customer' }}
              </button>
            </div>

            <div *ngIf="selectedJob.supervisorVisitRequest" style="padding:8px 12px; border-radius:8px; margin-bottom:10px; font-size:12px; font-weight:700;"
              [style.background]="selectedJob.supervisorVisitRequest.status === 'CONFIRMED' || selectedJob.supervisorVisitRequest.status === 'COMPLETED' ? '#dcfce7' : '#fef3c7'"
              [style.color]="selectedJob.supervisorVisitRequest.status === 'CONFIRMED' || selectedJob.supervisorVisitRequest.status === 'COMPLETED' ? '#166534' : '#92400e'">
              {{ selectedJob.supervisorVisitRequest.status === 'COMPLETED'
                ? '🛡️ Supervisor Site Visit & QA Inspection Completed!'
                : (selectedJob.supervisorVisitRequest.status === 'CONFIRMED'
                  ? '✅ Customer Confirmed Visit! Supervisor can inspect & submit report below.'
                  : '⏳ Visit Request Sent — Waiting for Customer Confirmation...') }}
            </div>

            <div *ngIf="selectedJob.inspections?.length" style="background:#ffffff; border:1px solid #bae6fd; border-radius:10px; padding:10px 12px; margin-bottom:10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                <strong style="font-size:12px;" [style.color]="selectedJob.inspections[0].status === 'PASSED' ? '#166534' : '#b91c1c'">
                  {{ selectedJob.inspections[0].status === 'PASSED' ? '✅ Supervisor QA PASSED' : '❌ Supervisor QA FAILED' }} • Score: {{ selectedJob.inspections[0].scorePercent || 100 }}%
                </strong>
                <span style="font-size:11px; color:#475569;">
                  {{ selectedJob.inspections[0].supervisor?.user ? (selectedJob.inspections[0].supervisor.user.firstName + ' ' + selectedJob.inspections[0].supervisor.user.lastName) : 'Supervisor' }}
                  • Plumber Score: ⭐ {{ selectedJob.plumber?.rating || '5.0' }}
                </span>
              </div>
              <div style="font-size:12px; color:#334155; margin-top:4px;">{{ selectedJob.inspections[0].findings }}</div>
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
              <input
                type="text"
                [(ngModel)]="inspectionRemarks"
                placeholder="QA Findings / Remarks for Admin (e.g. All joints pressure-tested OK, zero leakage)"
                style="flex:2; min-width:220px; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; font-size:12px;"
              />
              <input
                type="number"
                min="0"
                max="100"
                [(ngModel)]="inspectionScore"
                style="width:75px; padding:8px; border:1px solid #cbd5e1; border-radius:8px; font-size:12px;"
                title="QA Score %"
              />
              <button class="btn" style="background:#16a34a; color:#fff;" (click)="submitQaInspection('PASS')" [disabled]="submittingInspection">
                ✅ Pass QA & Notify Admin
              </button>
              <button class="btn" style="background:#dc2626; color:#fff;" (click)="submitQaInspection('FAIL')" [disabled]="submittingInspection">
                ❌ Fail / Rework
              </button>
            </div>
          </div>

          <!-- Plumber Completed Work Photos & Instant Payout Release -->
          <div *ngIf="selectedJob.status === 'COMPLETED' || selectedJob.afterPhotos?.length" class="action-control-card" style="background:#f0fdf4; border-color:#86efac;">
            <div class="control-card-header">
              <h3>✅ Plumber Work Completed & Proof</h3>
              <span class="hint">
                {{ selectedJob.completionTime ? ('Completed: ' + (selectedJob.completionTime | date:'short')) : '' }}
                • Payout: ₹{{ selectedJob.earning?.netAmount || selectedJob.earning?.agreedAmount || (selectedJob.booking?.estimatedCost * 0.7 | number:'1.0-0') }}
              </span>
            </div>
            <div *ngIf="selectedJob.plumberNotes" style="background:#ffffff; border:1px solid #bbf7d0; border-radius:8px; padding:10px; margin-bottom:10px; font-size:12px; color:#0f172a;">
              <strong>🔧 Plumber Work Summary:</strong> {{ selectedJob.plumberNotes }}
            </div>
            <div *ngIf="selectedJob.afterPhotos?.length" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
              <img *ngFor="let pUrl of selectedJob.afterPhotos" [src]="pUrl" style="width:82px; height:82px; object-fit:cover; border-radius:8px; border:1px solid #86efac;" />
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div style="font-size:13px; font-weight:700; color:#166534;">
                Payout Status: {{ selectedJob.earning?.status === 'PAID' ? '✅ PAID TO PLUMBER' : '⏳ READY TO PAY' }}
              </div>
              <button
                *ngIf="selectedJob.earning?.status !== 'PAID'"
                class="btn"
                style="background:#16a34a; color:#fff; font-weight:700;"
                [disabled]="releasingPayout"
                (click)="releasePayoutNow()"
              >
                {{ releasingPayout ? 'Releasing...' : '💸 Pay Plumber Now (₹' + (selectedJob.earning?.netAmount || (selectedJob.booking?.estimatedCost * 0.7 | number:'1.0-0')) + ')' }}
              </button>
            </div>
          </div>

          <!-- Chronological Job Progress Milestone Timeline -->
          <div class="timeline-card">
            <h3>Execution Milestone History</h3>
            <div class="timeline-container">
              <div *ngIf="!selectedJob.statusHistory || selectedJob.statusHistory.length === 0" class="no-history">
                No milestone records logged yet.
              </div>
              <div *ngFor="let h of selectedJob.statusHistory" class="timeline-item">
                <div class="timeline-marker"></div>
                <div class="timeline-content">
                  <div class="timeline-time">{{ (h.updatedAt || h.createdAt) | date:'short' }}</div>
                  <strong class="timeline-status">{{ h.status }}</strong>
                  <p class="timeline-notes">{{ h.notes || 'Status updated' }}</p>
                  <div *ngIf="h.latitude && h.longitude" class="gps-tag">
                    📡 GPS Verified: {{ h.latitude | number:'1.4-4' }}, {{ h.longitude | number:'1.4-4' }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- On-Site Material Requests -->
          <div class="materials-card">
            <div class="card-title-row">
              <h3>On-Site Materials & Spares Requisition</h3>
              <button class="btn btn-xs btn-primary" (click)="openMaterialModal()">+ Request Part</button>
            </div>
            <div *ngIf="!selectedJob.materialRequests || selectedJob.materialRequests.length === 0" class="no-materials">
              No parts requisitioned on this job.
            </div>
            <table *ngIf="selectedJob.materialRequests?.length > 0" class="sub-table">
              <thead>
                <tr>
                  <th>Request No</th>
                  <th>Materials Requested</th>
                  <th>Status</th>
                  <th>Reason / Notes</th>
                  <th>Requested At</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let req of selectedJob.materialRequests">
                  <td><strong>{{ req.requestNumber }}</strong></td>
                  <td>
                    <span *ngFor="let it of req.items; let last = last">
                      {{ it.material?.name || 'Item' }} × {{ it.quantity }}{{ !last ? ', ' : '' }}
                    </span>
                  </td>
                  <td><span class="badge" [ngClass]="req.status?.toLowerCase()">{{ req.status }}</span></td>
                  <td>{{ req.remarks || req.reason || 'On-site spares' }}</td>
                  <td>{{ req.createdAt | date:'short' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="no-selection-panel" *ngIf="!selectedJob && filteredJobs().length > 0">
          <span class="icon">📋</span>
          <h3>Select a Work Order</h3>
          <p>Click on any job from the left panel to inspect the field execution timeline, GPS telemetry, and plumber actions.</p>
        </div>
      </div>

      <!-- Assign Plumber & Issue Inventory Modal -->
      <div class="modal-backdrop" *ngIf="showAssignModal">
        <div class="modal-card" style="max-width:560px;">
          <div class="modal-header">
            <h3>👷 Assign Plumber & Issue Inventory</h3>
            <button class="btn-close" (click)="showAssignModal = false">×</button>
          </div>
          <div class="modal-body">
            <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; padding:10px 12px; margin-bottom:12px; font-size:12px;">
              <div><strong>Customer:</strong> {{ selectedJob?.booking?.customer?.fullName }} ({{ selectedJob?.booking?.customer?.phone }})</div>
              <div><strong>Location:</strong> {{ getCustomerAddress(selectedJob) }}</div>
              <div><strong>Work:</strong> {{ selectedJob?.booking?.service?.name || 'Plumbing Service' }}</div>
            </div>

            <div class="form-group">
              <label>Select Plumber *</label>
              <select [(ngModel)]="assignPlumberId">
                <option value="">-- Choose Plumber --</option>
                <option *ngFor="let p of plumbers()" [value]="p.id">
                  {{ p.fullName }} ({{ p.availability }} • {{ p.area || 'Pune' }})
                </option>
              </select>
            </div>

            <div class="form-group">
              <label>Work Instructions for Plumber</label>
              <textarea [(ngModel)]="assignInstructions" rows="2" placeholder="Describe work details, customer notes, and parts to carry..."></textarea>
            </div>

            <div class="form-group" style="border-top:1px solid #e2e8f0; padding-top:10px;">
              <label>Issue Inventory Materials (Auto-Deducts from Central Stock)</label>
              <div style="display:flex; gap:8px; margin-bottom:8px;">
                <select [(ngModel)]="assignMatId" style="flex:2;">
                  <option value="">-- Select Material / Part --</option>
                  <option *ngFor="let m of inventoryMaterials()" [value]="m.id" [disabled]="m.physicalStock <= 0">
                    {{ m.name }} (Stock: {{ m.physicalStock }} {{ m.unit }})
                  </option>
                </select>
                <input type="number" min="1" [(ngModel)]="assignMatQty" style="width:80px;" />
                <button class="btn btn-secondary" type="button" (click)="addAssignMaterial()">+ Add</button>
              </div>
              <div *ngIf="assignMaterialsList.length > 0" style="display:flex; flex-direction:column; gap:6px;">
                <div *ngFor="let item of assignMaterialsList; let idx = index" style="display:flex; justify-content:space-between; align-items:center; background:#f8fafc; padding:6px 10px; border-radius:6px; border:1px solid #cbd5e1; font-size:12px;">
                  <span>📦 <strong>{{ item.name }}</strong> × {{ item.quantity }} {{ item.unit }}</span>
                  <button type="button" style="border:none; background:none; color:#dc2626; font-weight:bold; cursor:pointer;" (click)="removeAssignMaterial(idx)">Remove</button>
                </div>
              </div>
            </div>

            <div *ngIf="assignError" style="color:#dc2626; font-size:12px; font-weight:600; margin-top:6px;">
              ⚠️ {{ assignError }}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showAssignModal = false">Cancel</button>
            <button class="btn btn-primary" [disabled]="!assignPlumberId || assigning" (click)="submitAssignPlumber()">
              {{ assigning ? 'Assigning & Updating Stock...' : 'Confirm Assign & Issue Stock ✓' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Material Request Modal -->
      <div class="modal-backdrop" *ngIf="showMaterialModal">
        <div class="modal-card">
          <div class="modal-header">
            <h3>Technician Material Requisition</h3>
            <button class="btn-close" (click)="showMaterialModal = false">×</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Select Plumbing Material / Part *</label>
              <select [(ngModel)]="selectedMaterialId">
                <option value="">-- Choose Part --</option>
                <option *ngFor="let m of inventoryMaterials()" [value]="m.id">
                  {{ m.itemCode }} - {{ m.name }} (Available: {{ m.physicalStock }} {{ m.unit }})
                </option>
              </select>
            </div>
            <div class="form-group">
              <label>Quantity *</label>
              <input type="number" min="1" [(ngModel)]="materialQty" />
            </div>
            <div class="form-group">
              <label>Reason / Defect Description</label>
              <textarea [(ngModel)]="materialReason" rows="2" placeholder="e.g. Broken CPVC elbow requires replacement on main pipe line"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" (click)="showMaterialModal = false">Cancel</button>
            <button class="btn btn-primary" [disabled]="!selectedMaterialId || materialQty <= 0" (click)="submitMaterialRequest()">
              Submit Part Request
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .jobs-page {
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      .badge-tag {
        display: inline-block;
        padding: 0.2rem 0.6rem;
        background: #f0fdf4;
        color: #16a34a;
        border-radius: 999px;
        font-size: 0.75rem;
        font-weight: 700;
        margin-bottom: 0.4rem;
      }
      h1 { font-size: 1.6rem; font-weight: 800; color: #0f172a; margin: 0; }
      p { color: #64748b; font-size: 0.88rem; margin: 0.25rem 0 0; }
    }
    .metrics-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }
    .metric-pill {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1rem 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      .metric-icon {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.3rem;
        &.blue { background: #eff6ff; }
        &.yellow { background: #fefce8; }
        &.green { background: #f0fdf4; }
        &.purple { background: #faf5ff; }
      }
      .metric-info {
        display: flex;
        flex-direction: column;
        .label { font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; }
        .value { font-size: 1.35rem; color: #0f172a; font-weight: 800; }
      }
    }
    .toolbar-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 0.85rem 1.25rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
    }
    .search-box {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 0.5rem 0.85rem;
      flex: 1;
      max-width: 400px;
      input { border: none; background: transparent; outline: none; font-size: 0.88rem; width: 100%; color: #0f172a; }
    }
    .filter-group select {
      padding: 0.5rem 0.85rem;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      font-size: 0.85rem;
      color: #334155;
    }
    .jobs-layout {
      display: grid;
      grid-template-columns: 360px 1fr;
      gap: 1.25rem;
      min-height: 600px;
    }
    .jobs-list-panel {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      max-height: 750px;
      overflow-y: auto;
    }
    .job-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 0.85rem;
      cursor: pointer;
      transition: all 0.2s;
      &:hover { border-color: #0284c7; background: #f0f9ff; }
      &.active {
        border-color: #0284c7;
        background: #f0f9ff;
        box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.15);
      }
    }
    .job-card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
      .job-num { font-size: 0.88rem; color: #0284c7; font-weight: 700; }
    }
    .job-cust {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      margin-bottom: 0.5rem;
      .cust-name { font-size: 0.82rem; font-weight: 600; color: #1e293b; }
      .cust-loc { font-size: 0.75rem; color: #64748b; }
    }
    .job-plumber {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.75rem;
      color: #475569;
      border-top: 1px dashed #e2e8f0;
      padding-top: 0.4rem;
    }
    .job-detail-panel {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      max-height: 750px;
      overflow-y: auto;
    }
    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 1rem;
      h2 { font-size: 1.35rem; font-weight: 800; color: #0f172a; margin: 0; }
      .booking-link { font-size: 0.82rem; color: #64748b; }
    }
    .site-info-banner {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1rem;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 1rem;
    }
    .info-block {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      label { font-size: 0.72rem; text-transform: uppercase; color: #64748b; font-weight: 700; }
      strong { font-size: 0.85rem; color: #0f172a; }
      span { font-size: 0.78rem; color: #64748b; }
    }
    .action-control-card {
      background: #f0f9ff;
      border: 1px solid #bae6fd;
      border-radius: 10px;
      padding: 1.1rem;
      .control-card-header {
        margin-bottom: 0.85rem;
        h3 { font-size: 0.95rem; font-weight: 700; color: #0369a1; margin: 0; }
        .hint { font-size: 0.75rem; color: #0284c7; }
      }
    }
    .action-buttons-flow {
      display: flex;
      flex-wrap: wrap;
      gap: 0.6rem;
    }
    .flow-btn {
      padding: 0.45rem 0.85rem;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      font-size: 0.8rem;
      font-weight: 600;
      color: #334155;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      transition: all 0.2s;
      &:hover:not(:disabled) { background: #0284c7; color: #ffffff; border-color: #0284c7; }
      &.warning:hover:not(:disabled) { background: #ef4444; color: #ffffff; border-color: #ef4444; }
      &.alert:hover:not(:disabled) { background: #f59e0b; color: #ffffff; border-color: #f59e0b; }
      &.success:hover:not(:disabled) { background: #10b981; color: #ffffff; border-color: #10b981; }
      &:disabled { opacity: 0.45; cursor: not-allowed; }
    }
    .timeline-card, .materials-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 1.1rem;
      h3 { font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 1rem; }
    }
    .timeline-container {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding-left: 0.5rem;
    }
    .timeline-item {
      display: flex;
      gap: 1rem;
      position: relative;
      &::before {
        content: '';
        position: absolute;
        left: 5px;
        top: 14px;
        bottom: -16px;
        width: 2px;
        background: #e2e8f0;
      }
      &:last-child::before { display: none; }
    }
    .timeline-marker {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #0284c7;
      margin-top: 4px;
      flex-shrink: 0;
      z-index: 1;
    }
    .timeline-content {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
      .timeline-time { font-size: 0.72rem; color: #94a3b8; }
      .timeline-status { font-size: 0.85rem; color: #0f172a; }
      .timeline-notes { font-size: 0.8rem; color: #475569; margin: 0; }
      .gps-tag { font-size: 0.72rem; color: #0284c7; font-weight: 600; background: #e0f2fe; padding: 0.15rem 0.4rem; border-radius: 4px; width: fit-content; margin-top: 0.2rem; }
    }
    .card-title-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.85rem;
      h3 { margin: 0; }
    }
    .sub-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.82rem;
      th { background: #f8fafc; padding: 0.5rem 0.75rem; text-align: left; color: #64748b; }
      td { padding: 0.6rem 0.75rem; border-bottom: 1px solid #f1f5f9; }
    }
    .status-badge {
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
      &.assigned { background: #eff6ff; color: #2563eb; }
      &.accepted { background: #f0fdf4; color: #16a34a; }
      &.en_route { background: #fefce8; color: #ca8a04; }
      &.arrived { background: #e0f2fe; color: #0284c7; }
      &.in_progress { background: #fef3c7; color: #d97706; }
      &.paused { background: #fee2e2; color: #dc2626; }
      &.completed { background: #dcfce7; color: #15803d; }
      &.large { font-size: 0.85rem; padding: 0.35rem 0.85rem; }
    }
    .no-selection-panel {
      background: #ffffff;
      border: 1px dashed #cbd5e1;
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem;
      text-align: center;
      color: #64748b;
      .icon { font-size: 3rem; margin-bottom: 0.5rem; }
      h3 { margin: 0 0 0.25rem; color: #0f172a; }
    }
    .btn {
      padding: 0.55rem 1rem;
      border-radius: 8px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      border: none;
      &.btn-primary { background: #0284c7; color: #ffffff; }
      &.btn-secondary { background: #ffffff; color: #334155; border: 1px solid #cbd5e1; }
      &.btn-xs { padding: 0.3rem 0.6rem; font-size: 0.75rem; }
    }
    .loading-state, .empty-state, .no-history, .no-materials {
      text-align: center;
      padding: 2rem;
      color: #64748b;
      font-size: 0.85rem;
    }
    .spinner {
      width: 24px;
      height: 24px;
      border: 3px solid #e2e8f0;
      border-top-color: #0284c7;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto 0.5rem;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    .modal-card {
      background: #ffffff;
      border-radius: 14px;
      width: 90%;
      max-width: 480px;
      overflow: hidden;
    }
    .modal-header {
      padding: 1.25rem 1.5rem;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      h3 { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin: 0; }
      .btn-close { background: transparent; border: none; font-size: 1.5rem; cursor: pointer; }
    }
    .modal-body { padding: 1.5rem; }
    .modal-footer {
      padding: 1rem 1.5rem;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
    }
    .form-group {
      margin-bottom: 1rem;
      label { display: block; font-size: 0.82rem; font-weight: 700; color: #334155; margin-bottom: 0.4rem; }
      input, select, textarea {
        width: 100%;
        padding: 0.6rem 0.85rem;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-size: 0.85rem;
      }
    }
  `]
})
export class JobsManagementComponent implements OnInit {
  jobs = signal<any[]>([]);
  filteredJobs = signal<any[]>([]);
  inventoryMaterials = signal<any[]>([]);
  plumbers = signal<any[]>([]);
  loading = signal<boolean>(false);

  searchTerm = '';
  statusFilter = '';
  selectedJob: any = null;

  showMaterialModal = false;
  selectedMaterialId = '';
  materialQty = 1;
  materialReason = '';

  showAssignModal = false;
  assignPlumberId = '';
  assignInstructions = '';
  assignMatId = '';
  assignMatQty = 1;
  assignMaterialsList: Array<{ materialId: string; name: string; unit: string; quantity: number }> = [];
  assigning = false;
  assignError = '';
  assignSuccessMsg = '';

  supervisorVisitMsg = 'Hello! AquaPro QA Supervisor would like to visit now to inspect the completed plumbing work. Please confirm.';
  sendingVisitReq = false;
  inspectionRemarks = 'Pressure tested & verified: All plumbing joints and fittings pass quality standards.';
  inspectionScore = 98;
  submittingInspection = false;
  releasingPayout = false;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadJobs();
    this.loadInventory();
    this.loadPlumbers();
  }

  loadPlumbers(): void {
    this.api.getPlumbers().subscribe({
      next: (res) => this.plumbers.set(res || [])
    });
  }

  getCustomerAddress(job: any): string {
    if (!job?.booking?.customer) return 'Pune';
    const c = job.booking.customer;
    const addr = Array.isArray(c.addresses) && c.addresses.length > 0 ? c.addresses[0] : null;
    if (addr) {
      return `${addr.addressLine || ''}, ${addr.area || c.area || ''}, ${addr.city || c.city || 'Pune'}${addr.pinCode ? ' - ' + addr.pinCode : ''}`.replace(/^,\s*/, '');
    }
    return `${c.area || 'Pune'}, ${c.city || 'Pune'}`;
  }

  getJobPaidAmount(job: any): number {
    const payments = job?.booking?.payments || [];
    return payments.reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
  }

  openAssignModal(): void {
    if (!this.selectedJob) return;
    this.assignPlumberId = this.selectedJob.plumberId || '';
    this.assignInstructions = this.selectedJob.plumberNotes || this.selectedJob.booking?.enquiry?.description || '';
    this.assignMatId = '';
    this.assignMatQty = 1;
    this.assignMaterialsList = [];
    this.assignError = '';
    this.loadInventory();
    this.loadPlumbers();
    this.showAssignModal = true;
  }

  addAssignMaterial(): void {
    if (!this.assignMatId || this.assignMatQty <= 0) return;
    const mat = this.inventoryMaterials().find(m => m.id === this.assignMatId);
    if (!mat) return;
    const existing = this.assignMaterialsList.find(x => x.materialId === mat.id);
    const totalQty = (existing ? existing.quantity : 0) + Number(this.assignMatQty);
    if (totalQty > mat.physicalStock) {
      this.assignError = `Only ${mat.physicalStock} ${mat.unit} available for ${mat.name}.`;
      return;
    }
    this.assignError = '';
    if (existing) {
      existing.quantity = totalQty;
    } else {
      this.assignMaterialsList.push({
        materialId: mat.id,
        name: mat.name,
        unit: mat.unit || 'pcs',
        quantity: Number(this.assignMatQty),
      });
    }
    this.assignMatId = '';
    this.assignMatQty = 1;
  }

  removeAssignMaterial(idx: number): void {
    this.assignMaterialsList.splice(idx, 1);
  }

  submitAssignPlumber(): void {
    if (!this.selectedJob || !this.assignPlumberId) return;
    this.assigning = true;
    this.assignError = '';
    const mats = this.assignMaterialsList.map(m => ({ materialId: m.materialId, quantity: m.quantity }));
    this.api.assignJobPlumber(this.selectedJob.id, this.assignPlumberId, this.assignInstructions, mats).subscribe({
      next: () => {
        const assignedPlumber = this.plumbers().find(p => p.id === this.assignPlumberId);
        this.assigning = false;
        this.showAssignModal = false;
        this.assignSuccessMsg = `✅ Job ${this.selectedJob?.jobNumber} assigned to ${assignedPlumber?.fullName || 'Plumber'}${mats.length > 0 ? ` & ${mats.length} inventory item(s) deducted from stock!` : '!'}`;
        this.loadInventory();
        this.loadPlumbers();
        this.refreshSelectedJob();
      },
      error: (err) => {
        this.assigning = false;
        this.assignError = err?.error?.message || 'Could not assign plumber / deduct inventory.';
      }
    });
  }

  loadJobs(): void {
    this.loading.set(true);
    this.api.getJobs({ status: this.statusFilter, search: this.searchTerm }).subscribe({
      next: (res) => {
        this.jobs.set(res || []);
        this.filterJobs();
        if (this.selectedJob) {
          const fresh = this.jobs().find(j => j.id === this.selectedJob.id);
          if (fresh) this.selectedJob = fresh;
        } else if (this.jobs().length > 0) {
          this.selectJob(this.jobs()[0]);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  loadInventory(): void {
    this.api.getInventoryMaterials().subscribe({
      next: (res) => this.inventoryMaterials.set(res || [])
    });
  }

  filterJobs(): void {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) {
      this.filteredJobs.set(this.jobs());
      return;
    }
    this.filteredJobs.set(
      this.jobs().filter(j =>
        j.jobNumber?.toLowerCase().includes(term) ||
        j.plumber?.name?.toLowerCase().includes(term) ||
        j.booking?.customer?.name?.toLowerCase().includes(term) ||
        j.booking?.address?.toLowerCase().includes(term)
      )
    );
  }

  selectJob(job: any): void {
    this.api.getJobById(job.id).subscribe({
      next: (detailed) => {
        this.selectedJob = detailed;
      },
      error: () => {
        this.selectedJob = job;
      }
    });
  }

  getStatusCount(status: string): number {
    return this.jobs().filter(j => j.status === status).length;
  }

  simulatePlumberResponse(accepted: boolean): void {
    if (!this.selectedJob || !this.selectedJob.plumberId) return;
    this.api.respondToJob(this.selectedJob.id, this.selectedJob.plumberId, accepted, accepted ? undefined : 'Technician unavailable in current sector').subscribe({
      next: () => this.refreshSelectedJob()
    });
  }

  updateProgress(status: string, notes: string, lat?: number, lng?: number): void {
    if (!this.selectedJob) return;
    this.api.updateJobProgress(this.selectedJob.id, {
      status,
      notes,
      latitude: lat || 18.5679,
      longitude: lng || 73.9143
    }).subscribe({
      next: () => this.refreshSelectedJob()
    });
  }

  refreshSelectedJob(): void {
    if (!this.selectedJob) return;
    this.api.getJobById(this.selectedJob.id).subscribe({
      next: (fresh) => {
        this.selectedJob = fresh;
        this.loadJobs();
      }
    });
  }

  openMaterialModal(): void {
    this.selectedMaterialId = '';
    this.materialQty = 1;
    this.materialReason = '';
    this.showMaterialModal = true;
  }

  submitMaterialRequest(): void {
    if (!this.selectedJob || !this.selectedMaterialId || this.materialQty <= 0) return;
    this.api.requestJobMaterials(this.selectedJob.id, {
      plumberId: this.selectedJob.plumberId || 'PLUMBER_SIM',
      items: [{ materialId: this.selectedMaterialId, quantity: this.materialQty }],
      reason: this.materialReason
    }).subscribe({
      next: () => {
        this.showMaterialModal = false;
        this.refreshSelectedJob();
      }
    });
  }

  sendSupervisorVisitRequest(): void {
    if (!this.selectedJob) return;
    this.sendingVisitReq = true;
    this.api.requestSupervisorVisit(this.selectedJob.id, {
      supervisorName: 'AquaPro QA Supervisor',
      message: this.supervisorVisitMsg,
      proposedSlot: 'Within 30 mins',
    }).subscribe({
      next: () => {
        this.sendingVisitReq = false;
        this.refreshSelectedJob();
      },
      error: () => { this.sendingVisitReq = false; }
    });
  }

  submitQaInspection(status: 'PASS' | 'FAIL'): void {
    if (!this.selectedJob) return;
    this.submittingInspection = true;
    this.api.submitJobInspection(this.selectedJob.id, {
      supervisorId: 'DEFAULT',
      status,
      remarks: this.inspectionRemarks,
      scorePercent: Number(this.inspectionScore) || (status === 'PASS' ? 98 : 40),
    }).subscribe({
      next: () => {
        this.submittingInspection = false;
        this.refreshSelectedJob();
      },
      error: () => { this.submittingInspection = false; }
    });
  }

  releasePayoutNow(): void {
    if (!this.selectedJob) return;
    this.releasingPayout = true;
    this.api.releasePlumberPayout(this.selectedJob.id).subscribe({
      next: (res) => {
        this.releasingPayout = false;
        this.assignSuccessMsg = `💸 ${res?.message || 'Plumber payout released successfully!'}`;
        this.refreshSelectedJob();
      },
      error: () => { this.releasingPayout = false; }
    });
  }
}
