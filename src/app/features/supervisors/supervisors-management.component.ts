import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-supervisors-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="supervisors-page">
      <!-- Page Header -->
      <div class="header-card">
        <div class="header-left">
          <div class="icon-box">👷</div>
          <div>
            <h1>Supervisor & Field QA Management</h1>
            <p>Assign geographic zones, monitor technician audits, and enforce workmanship standards.</p>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn btn-outline" (click)="loadSupervisors()">🔄 Refresh</button>
          <button class="btn btn-primary" (click)="openAddModal()">+ Add New Supervisor</button>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="label">TOTAL SUPERVISORS</span>
          <span class="val">{{ supervisors().length }}</span>
          <span class="sub">Active Field Officers</span>
        </div>
        <div class="kpi-card">
          <span class="label">MONITORED TECHNICIANS</span>
          <span class="val text-primary">{{ getTotalPlumbersMonitored() }}</span>
          <span class="sub">Under Direct Supervision</span>
        </div>
        <div class="kpi-card">
          <span class="label">ACTIVE INSPECTION AUDITS</span>
          <span class="val text-success">{{ getTotalAuditsCount() }}</span>
          <span class="sub">QA Pass Rate: {{ getOverallPassRate() }}%</span>
        </div>
        <div class="kpi-card">
          <span class="label">ASSIGNED SERVICE HUBS</span>
          <span class="val text-warning">{{ getUniqueHubsCount() }}</span>
          <span class="sub">Active Field QA Zones</span>
        </div>
      </div>

      <!-- Filter & Search -->
      <div *ngIf="bannerMsg()" [style.background]="bannerError() ? '#fef2f2' : '#dcfce7'" [style.borderColor]="bannerError() ? '#fca5a5' : '#16a34a'" [style.color]="bannerError() ? '#991b1b' : '#166534'" style="border:1.5px solid; padding:12px 16px; border-radius:10px; font-weight:700; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center;">
        <span>{{ bannerMsg() }}</span>
        <button type="button" (click)="bannerMsg.set('')" style="border:none; background:none; font-weight:900; font-size:16px; cursor:pointer; color:inherit;">×</button>
      </div>

      <div class="filter-card">
        <div class="search-box">
          <span>🔍</span>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            (ngModelChange)="applyFilter()"
            placeholder="Search supervisors by name, ID, mobile or assigned area..."
          />
        </div>
        <div class="filter-box">
          <select [(ngModel)]="areaFilter" (ngModelChange)="applyFilter()">
            <option value="ALL">All Service Hubs</option>
            <option value="Pune Central">Pune Central</option>
            <option value="Kalyani Nagar">Kalyani Nagar</option>
            <option value="Viman Nagar">Viman Nagar</option>
          </select>
        </div>
      </div>

      <!-- Table Section -->
      <div class="table-card">
        @if (isLoading()) {
          <div class="loading-box">
            <div class="spinner"></div>
            <p>Loading supervisors from database...</p>
          </div>
        } @else if (filteredSupervisors().length === 0) {
          <div class="empty-box">
            <p>No supervisors found matching criteria.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>SUPERVISOR ID</th>
                  <th>NAME & PROFILE</th>
                  <th>CONTACT INFO</th>
                  <th>DEPARTMENT / ROLE</th>
                  <th>ASSIGNED SERVICE HUB</th>
                  <th>MONITORED PLUMBERS</th>
                  <th>SITES VISITED & QA</th>
                  <th>STATUS</th>
                  <th style="text-align: right;">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                @for (sup of filteredSupervisors(); track sup.id) {
                  <tr>
                    <td><code>{{ sup.supervisorId }}</code></td>
                    <td>
                      <strong>{{ sup.user?.firstName }} {{ sup.user?.lastName }}</strong>
                    </td>
                    <td>
                      <div>{{ sup.phone || sup.user?.phone }}</div>
                      <small class="text-muted">{{ sup.user?.email }}</small>
                    </td>
                    <td>{{ sup.department || 'Quality Assurance' }}</td>
                    <td><span class="area-pill">{{ sup.assignedArea || 'Pune Central' }}</span></td>
                    <td>
                      <span class="badge-plumber">{{ sup.plumbers?.length || 0 }} Plumbers</span>
                    </td>
                    <td>
                      <span class="badge-plumber" style="background:#dcfce7; color:#166534;">
                        {{ sup.inspections?.length || 0 }} Sites Audited
                      </span>
                    </td>
                    <td>
                      <span class="status-pill status-active">ACTIVE</span>
                    </td>
                    <td style="text-align: right;">
                      <button class="action-btn" (click)="openAssignModal(sup)">Assign Plumbers</button>
                      <button class="action-btn action-view" (click)="openDetail(sup)">Sites & Ratings</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- ALL SUPERVISOR VISITED SITES & PLUMBER RATINGS LOG -->
      <div class="table-card" style="margin-top: 24px;">
        <div style="padding: 16px 20px; border-bottom: 1px solid #E2E8F0; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <h3 style="margin:0; font-size:15px; font-weight:800; color:#0F172A;">🛡️ Visited Sites & Plumber QA Ratings Log ({{ getAllInspections().length }})</h3>
            <small style="color:#64748B;">Complete history of every site visited by supervisors, QA score, star rating given to plumber, and remarks</small>
          </div>
        </div>
        <div class="table-responsive">
          <table>
            <thead>
              <tr>
                <th>SUPERVISOR</th>
                <th>JOB ID</th>
                <th>CUSTOMER & VISITED SITE</th>
                <th>SERVICE</th>
                <th>PLUMBER & RATING GIVEN</th>
                <th>QA RESULT & SCORE</th>
                <th>REMARKS</th>
                <th>DATE</th>
              </tr>
            </thead>
            <tbody>
              @for (ins of getAllInspections(); track ins.id) {
                <tr>
                  <td>
                    <strong>{{ ins.supervisorName }}</strong><br />
                    <small class="text-muted">{{ ins.supervisorCode }}</small>
                  </td>
                  <td><code>{{ ins.job?.jobNumber || ins.inspectionNumber }}</code></td>
                  <td>
                    <strong>{{ ins.job?.booking?.customer?.fullName || 'Customer' }}</strong><br />
                    <small class="text-muted">📍 {{ getSiteAddress(ins) }}</small>
                  </td>
                  <td>{{ ins.job?.booking?.service?.name || 'Plumbing Service' }}</td>
                  <td>
                    <strong>{{ ins.job?.plumber?.fullName || 'Plumber' }}</strong><br />
                    <span style="background:#fef3c7; color:#b45309; padding:2px 7px; border-radius:999px; font-size:11px; font-weight:800;">
                      ⭐ {{ ins.givenStarRating || 5 }} / 5
                    </span>
                    @if (ins.qaBonusAmount > 0) {
                      <span style="background:#dcfce7; color:#166534; padding:2px 6px; border-radius:999px; font-size:10px; font-weight:800; margin-left:4px;">
                        +₹{{ ins.qaBonusAmount }} Bonus
                      </span>
                    }
                  </td>
                  <td>
                    <span
                      style="padding:3px 9px; border-radius:999px; font-size:11px; font-weight:800;"
                      [style.background]="ins.status === 'PASSED' ? '#dcfce7' : '#fee2e2'"
                      [style.color]="ins.status === 'PASSED' ? '#166534' : '#991b1b'"
                    >
                      {{ ins.status }} ({{ ins.scorePercent ?? 100 }}%)
                    </span>
                  </td>
                  <td style="max-width:220px;"><small>{{ ins.findings || 'Verified OK' }}</small></td>
                  <td><small class="text-muted">{{ ins.createdAt | date:'short' }}</small></td>
                </tr>
              }
              @if (!getAllInspections().length) {
                <tr>
                  <td colspan="8" style="text-align:center; padding:24px; color:#64748B;">No site visits or QA inspections logged yet.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- ADD SUPERVISOR MODAL -->
      @if (showAddModal()) {
        <div class="modal-backdrop">
          <div class="modal-box">
            <div class="modal-header">
              <h3>Register New Field Supervisor</h3>
              <button class="close-btn" (click)="showAddModal.set(false)">✕</button>
            </div>
            <div class="modal-body">
              <label>FIRST NAME</label>
              <input type="text" [(ngModel)]="newFirstName" placeholder="e.g. Ramesh" />

              <label>LAST NAME</label>
              <input type="text" [(ngModel)]="newLastName" placeholder="e.g. Jadhav" />

              <label>EMAIL</label>
              <input type="email" [(ngModel)]="newEmail" placeholder="ramesh.sup@plumbing.com" />

              <label>MOBILE NUMBER</label>
              <input type="tel" [(ngModel)]="newPhone" placeholder="+91 98220 12345" />

              <label>ASSIGNED SERVICE AREA</label>
              <input type="text" [(ngModel)]="newArea" placeholder="e.g. Pune Central (Viman Nagar, Baner)" />

              <label>DEPARTMENT</label>
              <input type="text" [(ngModel)]="newDept" placeholder="Field Quality Assurance & Audit" />

              <label>LOGIN PASSWORD</label>
              <input type="text" [(ngModel)]="newPassword" placeholder="Supervisor@123" />

              <label>MONTHLY SALARY (₹)</label>
              <input type="number" [(ngModel)]="newSalary" placeholder="28000" />
            </div>
            <div *ngIf="modalError()" style="margin:10px 24px 0; background:#fef2f2; border:1px solid #fca5a5; color:#991b1b; padding:10px 12px; border-radius:8px; font-size:12px; font-weight:700;">
              ⚠️ {{ modalError() }}
            </div>
            <div class="modal-footer">
              <button class="btn btn-outline" (click)="showAddModal.set(false)">Cancel</button>
              <button class="btn btn-primary" [disabled]="saving()" (click)="saveSupervisor()">
                {{ saving() ? 'Saving...' : 'Save & Activate Supervisor' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Assign Plumbers Modal -->
      @if (showAssignModal()) {
        <div class="modal-backdrop">
          <div class="modal-box">
            <div class="modal-header">
              <h3>Assign Plumbers to {{ activeSupervisor()?.user?.firstName }} ({{ activeSupervisor()?.supervisorId }})</h3>
              <button class="close-btn" (click)="showAssignModal.set(false)">✕</button>
            </div>
            <div class="modal-body" style="max-height:320px; overflow-y:auto;">
              <p style="font-size:12px; color:#64748b; margin-top:0;">Select field technicians supervised by this officer:</p>
              @for (p of allPlumbers(); track p.id) {
                <label style="display:flex; align-items:center; gap:10px; padding:8px 10px; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:6px; cursor:pointer;">
                  <input type="checkbox" style="width:auto; margin:0;" [checked]="selectedPlumberIds().includes(p.id)" (change)="togglePlumberSelection(p.id)" />
                  <span style="font-size:13px; font-weight:700; color:#0f172a;">{{ p.fullName }} ({{ p.plumberId }})</span>
                  <span style="font-size:11px; color:#64748b; margin-left:auto;">{{ (p.serviceAreas || ['Pune'])[0] }}</span>
                </label>
              }
            </div>
            <div class="modal-footer">
              <button class="btn btn-outline" (click)="showAssignModal.set(false)">Cancel</button>
              <button class="btn btn-primary" [disabled]="saving()" (click)="confirmAssignPlumbers()">
                {{ saving() ? 'Assigning...' : 'Save Assigned Team' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Supervisor Details Modal (With Visited Sites & Plumber Ratings) -->
      @if (selectedDetail()) {
        <div class="modal-backdrop">
          <div class="modal-box" style="max-width: 720px; width: 95%;">
            <div class="modal-header">
              <h3>👷 {{ selectedDetail()?.user?.firstName }} {{ selectedDetail()?.user?.lastName }} ({{ selectedDetail()?.supervisorId }})</h3>
              <button class="close-btn" (click)="selectedDetail.set(null)">✕</button>
            </div>
            <div class="modal-body" style="max-height: 75vh; overflow-y: auto;">
              <p style="font-size:13px; margin:4px 0;"><strong>Phone:</strong> {{ selectedDetail()?.phone }}</p>
              <p style="font-size:13px; margin:4px 0;"><strong>Email:</strong> {{ selectedDetail()?.user?.email }}</p>
              <p style="font-size:13px; margin:4px 0;"><strong>Assigned Hub:</strong> {{ selectedDetail()?.assignedArea }}</p>
              <p style="font-size:13px; margin:4px 0;"><strong>Department:</strong> {{ selectedDetail()?.department }}</p>
              <p style="font-size:13px; margin:10px 0 4px;"><strong>Monitored Plumbers ({{ selectedDetail()?.plumbers?.length || 0 }}):</strong></p>
              <div style="background:#f8fafc; padding:10px; border-radius:8px; border:1px solid #e2e8f0; font-size:12px;">
                @if (selectedDetail()?.plumbers?.length) {
                  @for (mp of selectedDetail().plumbers; track mp.id) {
                    <div>• {{ mp.fullName }} ({{ mp.plumberId }}) — {{ mp.availability }} • ⭐ {{ mp.rating || '5.0' }}</div>
                  }
                } @else {
                  <span style="color:#64748b;">No plumbers assigned yet. Click "Assign Plumbers" to add.</span>
                }
              </div>

              <p style="font-size:13px; margin:14px 0 6px;"><strong>🛡️ Visited Sites & QA Ratings Given ({{ selectedDetail()?.inspections?.length || 0 }}):</strong></p>
              <div style="background:#f8fafc; padding:10px; border-radius:8px; border:1px solid #e2e8f0; font-size:12px; display:flex; flex-direction:column; gap:8px;">
                @if (selectedDetail()?.inspections?.length) {
                  @for (ins of selectedDetail().inspections; track ins.id) {
                    <div style="background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:10px;">
                      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                        <strong>{{ ins.job?.jobNumber || ins.inspectionNumber }} • {{ ins.job?.booking?.service?.name || 'Plumbing Service' }}</strong>
                        <span style="font-weight:800;" [style.color]="ins.status === 'PASSED' ? '#166534' : '#b91c1c'">
                          {{ ins.status }} ({{ ins.scorePercent ?? 100 }}%) • ⭐ {{ ins.givenStarRating || 5 }}/5
                        </span>
                      </div>
                      <div style="color:#334155; margin-top:4px;">
                        👤 Customer: <strong>{{ ins.job?.booking?.customer?.fullName || 'Customer' }}</strong> • 📍 {{ getSiteAddress(ins) }}
                      </div>
                      <div style="color:#1d4ed8; margin-top:2px;">
                        👷 Plumber Rated: <strong>{{ ins.job?.plumber?.fullName || 'Plumber' }}</strong>
                        @if (ins.qaBonusAmount > 0) {
                          <span style="color:#166534; font-weight:800;"> (+₹{{ ins.qaBonusAmount }} QA Bonus)</span>
                        }
                      </div>
                      <div style="color:#475569; margin-top:4px;">💬 Remarks: {{ ins.findings || 'Verified OK' }}</div>
                      <div style="color:#94a3b8; font-size:11px; margin-top:2px;">🕒 {{ ins.createdAt | date:'medium' }}</div>
                    </div>
                  }
                } @else {
                  <span style="color:#64748b;">No site visits or QA inspections submitted by this supervisor yet.</span>
                }
              </div>

              <div style="background:#eff6ff; border:1px solid #bfdbfe; padding:10px; border-radius:8px; margin-top:12px; font-size:12px; color:#1e40af;">
                <strong>Supervisor App Login (Port 8083):</strong> Use Email <code>{{ selectedDetail()?.user?.email }}</code> or Phone <code>{{ selectedDetail()?.phone }}</code>.
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-primary" (click)="selectedDetail.set(null)">Close</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .supervisors-page { padding: 24px; }
    .header-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 20px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .icon-box {
      width: 48px;
      height: 48px;
      background: #EFF6FF;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }
    .header-left h1 { font-size: 20px; font-weight: 800; color: #0F172A; margin: 0; }
    .header-left p { font-size: 13px; color: #64748B; margin: 4px 0 0 0; }
    .header-actions { display: flex; gap: 10px; }
    .btn {
      padding: 9px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.2s;
    }
    .btn-primary { background: #0284C7; color: #FFFFFF; }
    .btn-primary:hover { background: #0369A1; }
    .btn-outline { background: #FFFFFF; border-color: #CBD5E1; color: #334155; }
    .btn-outline:hover { background: #F8FAFC; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
    .kpi-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
    }
    .kpi-card .label { font-size: 11px; font-weight: 800; color: #64748B; letter-spacing: 0.05em; }
    .kpi-card .val { font-size: 24px; font-weight: 900; color: #0F172A; margin: 6px 0; }
    .kpi-card .sub { font-size: 11px; color: #94A3B8; }
    .text-primary { color: #0284C7; }
    .text-success { color: #10B981; }
    .text-warning { color: #F59E0B; }
    .filter-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 12px 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    .search-box { display: flex; align-items: center; gap: 8px; flex: 1; max-width: 450px; }
    .search-box input {
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 13px;
      width: 100%;
      outline: none;
    }
    .filter-box select {
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 13px;
      outline: none;
      background: #FFFFFF;
    }
    .table-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      overflow: hidden;
    }
    .table-responsive { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th {
      background: #F8FAFC;
      padding: 14px 18px;
      font-size: 11px;
      font-weight: 800;
      color: #475569;
      border-bottom: 1px solid #E2E8F0;
    }
    td {
      padding: 14px 18px;
      font-size: 13px;
      color: #334155;
      border-bottom: 1px solid #F1F5F9;
    }
    code { background: #F1F5F9; padding: 2px 6px; border-radius: 4px; font-size: 11px; color: #0369A1; font-weight: bold; }
    .text-muted { color: #94A3B8; font-size: 11px; }
    .area-pill { background: #F0FDF4; color: #166534; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .badge-plumber { background: #EFF6FF; color: #1E40AF; padding: 3px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .status-pill { display: inline-block; padding: 3px 8px; border-radius: 20px; font-size: 11px; font-weight: 700; }
    .status-active { background: #DCFCE7; color: #166534; }
    .action-btn {
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      margin-left: 6px;
    }
    .action-btn:hover { background: #E2E8F0; }
    .action-view { color: #0284C7; }
    .loading-box, .empty-box { padding: 50px; text-align: center; color: #64748B; }
    .spinner {
      width: 28px;
      height: 28px;
      border: 3px solid #E2E8F0;
      border-top-color: #0284C7;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto 12px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .modal-backdrop {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    .modal-box {
      background: #FFFFFF;
      border-radius: 14px;
      width: 100%;
      max-width: 480px;
      padding: 24px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.15);
    }
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .modal-header h3 { margin: 0; font-size: 16px; font-weight: 800; color: #0F172A; }
    .close-btn { background: none; border: none; font-size: 16px; cursor: pointer; color: #64748B; }
    .modal-body label { display: block; font-size: 11px; font-weight: 800; color: #475569; margin: 10px 0 4px; }
    .modal-body input {
      width: 100%;
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 13px;
      box-sizing: border-box;
    }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }
  `]
})
export class SupervisorsManagementComponent implements OnInit {
  supervisors = signal<any[]>([]);
  filteredSupervisors = signal<any[]>([]);
  isLoading = signal(false);

  searchQuery = '';
  areaFilter = 'ALL';

  showAddModal = signal(false);
  showAssignModal = signal(false);
  selectedDetail = signal<any | null>(null);
  activeSupervisor = signal<any | null>(null);
  allPlumbers = signal<any[]>([]);
  selectedPlumberIds = signal<string[]>([]);
  saving = signal(false);
  modalError = signal('');
  bannerMsg = signal('');
  bannerError = signal(false);

  newFirstName = '';
  newLastName = '';
  newEmail = '';
  newPhone = '';
  newArea = 'Pune Central';
  newDept = 'Quality Assurance & Audit';
  newPassword = 'Supervisor@123';
  newSalary = 28000;

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadSupervisors();
  }

  loadSupervisors(): void {
    this.isLoading.set(true);
    this.apiService.getSupervisors().subscribe({
      next: (data) => {
        this.supervisors.set(data || []);
        this.applyFilter();
        this.isLoading.set(false);
      },
      error: () => {
        this.supervisors.set([]);
        this.filteredSupervisors.set([]);
        this.isLoading.set(false);
      }
    });
  }

  applyFilter(): void {
    let list = this.supervisors();
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter((s) =>
        JSON.stringify(s).toLowerCase().includes(q)
      );
    }
    if (this.areaFilter !== 'ALL') {
      list = list.filter((s) => (s.assignedArea || '').includes(this.areaFilter));
    }
    this.filteredSupervisors.set(list);
  }

  getTotalPlumbersMonitored(): number {
    return this.supervisors().reduce((acc, s) => acc + (s.plumbers?.length || 0), 0);
  }

  openAddModal(): void {
    this.newFirstName = '';
    this.newLastName = '';
    this.newEmail = '';
    this.newPhone = '';
    this.newPassword = 'Supervisor@123';
    this.newSalary = 28000;
    this.modalError.set('');
    this.showAddModal.set(true);
  }

  saveSupervisor(): void {
    this.modalError.set('');
    if (!this.newFirstName.trim() || !this.newPhone.trim() || !this.newEmail.trim()) {
      this.modalError.set('Please enter First Name, Email, and Mobile Number.');
      return;
    }
    this.saving.set(true);
    this.apiService.createSupervisor({
      firstName: this.newFirstName.trim(),
      lastName: this.newLastName.trim(),
      email: this.newEmail.trim(),
      phone: this.newPhone.trim(),
      password: this.newPassword.trim() || 'Supervisor@123',
      assignedArea: this.newArea.trim() || 'Pune Central',
      department: this.newDept.trim() || 'Quality Assurance & Audit',
      monthlySalary: Number(this.newSalary) || 28000,
    }).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.showAddModal.set(false);
        this.bannerError.set(false);
        this.bannerMsg.set(`✅ ${res?.message || 'Supervisor created!'} (Login Password: ${this.newPassword})`);
        this.loadSupervisors();
      },
      error: (err) => {
        this.saving.set(false);
        const msg = err?.status === 404
          ? 'Backend needs restart (npm run start:dev) to load Supervisor endpoints.'
          : (err?.error?.message || 'Failed to create supervisor.');
        this.modalError.set(msg);
      },
    });
  }

  openAssignModal(sup: any): void {
    this.activeSupervisor.set(sup);
    this.selectedPlumberIds.set((sup.plumbers || []).map((p: any) => p.id));
    this.showAssignModal.set(true);
    this.apiService.getPlumbers().subscribe({
      next: (list) => this.allPlumbers.set(list || []),
      error: () => this.allPlumbers.set([]),
    });
  }

  togglePlumberSelection(id: string): void {
    const curr = this.selectedPlumberIds();
    if (curr.includes(id)) {
      this.selectedPlumberIds.set(curr.filter((x) => x !== id));
    } else {
      this.selectedPlumberIds.set([...curr, id]);
    }
  }

  confirmAssignPlumbers(): void {
    const sup = this.activeSupervisor();
    if (!sup) return;
    this.saving.set(true);
    this.apiService.assignPlumbersToSupervisor(sup.id, this.selectedPlumberIds()).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.showAssignModal.set(false);
        this.bannerError.set(false);
        this.bannerMsg.set(`✅ ${res?.message || 'Plumbers assigned to supervisor!'}`);
        this.loadSupervisors();
      },
      error: (err) => {
        this.saving.set(false);
        this.bannerError.set(true);
        this.bannerMsg.set(`⚠️ ${err?.error?.message || 'Failed to assign plumbers.'}`);
      },
    });
  }

  openDetail(sup: any): void {
    this.selectedDetail.set(sup);
  }

  getTotalAuditsCount(): number {
    return this.supervisors().reduce((sum, s) => sum + (s.inspections?.length || 0), 0);
  }

  getOverallPassRate(): number {
    const all = this.getAllInspections();
    if (!all.length) return 100;
    const passed = all.filter((x) => x.status === 'PASSED').length;
    return Math.round((passed / all.length) * 100);
  }

  getUniqueHubsCount(): number {
    const hubs = new Set(this.supervisors().map((s) => (s.assignedArea || 'Pune Central').trim()));
    return hubs.size || 1;
  }

  getAllInspections(): any[] {
    const list: any[] = [];
    for (const sup of this.supervisors()) {
      const sName = `${sup.user?.firstName || ''} ${sup.user?.lastName || ''}`.trim() || sup.supervisorId;
      for (const ins of sup.inspections || []) {
        list.push({
          ...ins,
          supervisorName: sName,
          supervisorCode: sup.supervisorId,
        });
      }
    }
    return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }

  getSiteAddress(ins: any): string {
    const c = ins?.job?.booking?.customer;
    const addr = c?.addresses?.[0];
    if (addr) {
      return [addr.addressLine, addr.area || c?.area, addr.city || c?.city].filter(Boolean).join(', ');
    }
    return [c?.area || 'Pune', c?.city || 'Pune'].filter(Boolean).join(', ');
  }
}
