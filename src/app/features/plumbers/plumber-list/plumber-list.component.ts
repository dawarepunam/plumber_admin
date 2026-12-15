import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-plumber-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './plumber-list.component.html',
  styleUrls: ['./plumber-list.component.scss'],
})
export class PlumberListComponent implements OnInit {
  isLoading = signal(true);
  loadError = signal<string | null>(null);

  // Search, Filters, Sorting & Pagination
  searchQuery = signal('');
  availabilityFilter = signal('ALL');
  verificationFilter = signal('ALL');
  accountStatusFilter = signal('ALL');
  sortBy = signal('createdAt');
  sortOrder = signal<'asc' | 'desc'>('desc');
  currentPage = signal(1);
  pageSize = signal(10);
  totalPlumbersCount = signal(0);
  totalPages = signal(1);

  // Real DB Overview Metrics
  todayOverview = signal({
    totalPlumbers: 0,
    available: 0,
    onJob: 0,
    offline: 0,
    verified: 0,
    pendingVerification: 0,
    suspendedOrBlacklisted: 0,
    totalCompletedJobs: 0,
    totalActiveJobs: 0,
  });

  // Central Hub Reference (read dynamically in Phase 4; defaults for distance display)
  readonly officeLocation = {
    name: 'AquaPro Central Hub, Viman Nagar, Pune',
    latitude: 18.5679,
    longitude: 73.9143,
  };

  todayPlumbers = signal<any[]>([]);

  // Live Assign / Reassign Job & Inventory Modal State
  showAssignModal = signal(false);
  selectedPlumberForAssign = signal<any | null>(null);
  liveJobs = signal<any[]>([]);
  inventoryMaterials = signal<any[]>([]);
  selectedJobId = signal('');
  assignInstructions = '';
  assignAgreedPayout = 500;
  assignMatId = '';
  assignMatQty = 1;
  assignMaterialsList: Array<{ materialId: string; name: string; unit: string; quantity: number }> = [];
  assigning = signal(false);
  assignError = signal('');
  private handledAssignQuery = false;

  showNewMatForm = signal<boolean>(false);
  newMatName = '';
  newMatCategory = 'Shower & Bath';
  newMatUnit = 'pcs';
  newMatStock = 25;
  creatingMat = signal<boolean>(false);

  toastMessage = signal<string | null>(null);

  constructor(
    private apiService: ApiService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.loadPlumberData(1);
  }

  loadPlumberData(targetPage?: number): void {
    if (targetPage !== undefined) {
      this.currentPage.set(Math.max(1, targetPage));
    }
    this.isLoading.set(true);
    this.loadError.set(null);

    this.apiService
      .getPlumbersPaginated({
        search: this.searchQuery().trim() || undefined,
        availability: this.availabilityFilter(),
        verificationStatus: this.verificationFilter(),
        accountStatus: this.accountStatusFilter(),
        sortBy: this.sortBy(),
        sortOrder: this.sortOrder(),
        page: this.currentPage(),
        limit: this.pageSize(),
      })
      .subscribe({
        next: (res: any) => {
          const rows = Array.isArray(res) ? res : res?.items || [];
          if (!Array.isArray(res) && res) {
            this.totalPlumbersCount.set(Number(res.total || rows.length));
            this.totalPages.set(Math.max(1, Number(res.totalPages || 1)));
            if (res.overview) {
              this.todayOverview.set(res.overview);
            }
          } else {
            this.totalPlumbersCount.set(rows.length);
            this.totalPages.set(1);
          }

          const mapped = rows.map((p: any) => {
            const hasCoords =
              p.currentLatitude !== null &&
              p.currentLatitude !== undefined &&
              p.currentLongitude !== null &&
              p.currentLongitude !== undefined;
            const distanceKm = hasCoords
              ? this.calculateDistanceKm(
                  this.officeLocation.latitude,
                  this.officeLocation.longitude,
                  Number(p.currentLatitude),
                  Number(p.currentLongitude),
                )
              : null;

            const realJobs = Array.isArray(p.jobs) ? p.jobs : [];
            const activeJob =
              p.activeJob ||
              realJobs.find((j: any) =>
                ['ASSIGNED', 'EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'PAUSED', 'WAITING_FOR_MATERIALS'].includes(j.status),
              );
            const activeJobsCount = Number(p.activeJobsCount || 0);
            const hasActiveJob = Boolean(p.hasActiveJob || activeJobsCount > 0 || activeJob);
            const lastDoneJob = realJobs.find(
              (j: any) => j.status === 'COMPLETED' || j.status === 'INSPECTED',
            );

            const att = p.todayAttendance;
            const checkInDisplay = att?.checkIn
              ? new Date(att.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : att?.status || 'Not checked in';

            return {
              id: p.id,
              name: p.fullName || 'Unnamed Technician',
              plumberId: p.plumberId || p.id,
              phone: p.phone || '—',
              email: p.email || '—',
              avatarUrl: p.avatarUrl || '',
              initials: this.getInitials(p.fullName || 'TP'),
              skills: Array.isArray(p.skills) ? p.skills : [],
              serviceAreas: Array.isArray(p.serviceAreas) ? p.serviceAreas : [],
              experienceYears: Number(p.experienceYears || 0),
              rating: Number(p.rating || 0),
              availability: p.availability || 'OFFLINE',
              verificationStatus: p.verificationStatus || 'PENDING',
              accountStatus: p.accountStatus || (p.isBlacklisted ? 'BLACKLISTED' : p.user?.status || 'ACTIVE'),
              isBlacklisted: Boolean(p.isBlacklisted),
              completedJobsCount: Number(p.completedJobsCount || 0),
              activeJobsCount,
              hasActiveJob,
              totalJobsCount: Number(p.totalJobsCount || p._count?.jobs || 0),
              complaintsCount: Number(p._count?.complaints || 0),
              checkInDisplay,
              attendanceStatus: att?.status || null,
              lastLocationSync: p.locationUpdatedAt
                ? new Date(p.locationUpdatedAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
                : 'No GPS ping',
              currentLocation:
                Array.isArray(p.serviceAreas) && p.serviceAreas.length > 0
                  ? p.serviceAreas.join(', ')
                  : 'No area set',
              distanceFromOffice:
                distanceKm !== null ? `${distanceKm.toFixed(1)} km from Hub` : 'GPS unavailable',
              hasCoordinates: hasCoords,
              currentJob: activeJob
                ? {
                    id: activeJob.jobNumber || activeJob.id,
                    service: `${activeJob.booking?.service?.name || 'Plumbing'} (${activeJob.status})`,
                  }
                : null,
              lastCompletedJob: lastDoneJob
                ? {
                    id: lastDoneJob.jobNumber || lastDoneJob.id,
                    service: lastDoneJob.booking?.service?.name || 'Plumbing',
                  }
                : null,
            };
          });

          this.todayPlumbers.set(mapped);
          this.isLoading.set(false);

          const assignId = this.route.snapshot.queryParamMap.get('assignPlumberId');
          if (assignId && !this.handledAssignQuery) {
            this.handledAssignQuery = true;
            const target = mapped.find((x: any) => x.id === assignId || x.plumberId === assignId);
            if (target) {
              setTimeout(() => this.openAssignModal(target, new Event('click')), 150);
            }
            this.router.navigate([], {
              relativeTo: this.route,
              queryParams: { assignPlumberId: null },
              queryParamsHandling: 'merge',
              replaceUrl: true,
            });
          }
        },
        error: (err) => {
          this.todayPlumbers.set([]);
          this.loadError.set(err?.error?.message || 'Failed to load plumbers from backend.');
          this.isLoading.set(false);
        },
      });
  }

  getInitials(name: string): string {
    return (name || 'TP')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
  }

  private calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  onFilterChange(): void {
    this.loadPlumberData(1);
  }

  toggleSortOrder(): void {
    this.sortOrder.update((o) => (o === 'desc' ? 'asc' : 'desc'));
    this.loadPlumberData(1);
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.availabilityFilter.set('ALL');
    this.verificationFilter.set('ALL');
    this.accountStatusFilter.set('ALL');
    this.sortBy.set('createdAt');
    this.sortOrder.set('desc');
    this.loadPlumberData(1);
  }

  prevPage(): void {
    if (this.currentPage() > 1) {
      this.loadPlumberData(this.currentPage() - 1);
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.loadPlumberData(this.currentPage() + 1);
    }
  }

  callPlumber(phone: string, event: Event): void {
    event.stopPropagation();
    if (phone && phone !== '—') {
      window.open(`tel:${phone}`, '_self');
    }
  }

  whatsappPlumber(phone: string, name: string, event: Event): void {
    event.stopPropagation();
    if (!phone || phone === '—') return;
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hello ${name}, dispatch update from AquaPro Admin.`);
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
  }

  openAssignModal(plumber: any, event: Event): void {
    event.stopPropagation();
    if (plumber.hasActiveJob || plumber.currentJob) {
      this.showToast(`${plumber.name} already has an active assigned job (${plumber.currentJob?.id || 'Active'}).`);
      return;
    }
    if (plumber.isBlacklisted || plumber.accountStatus === 'SUSPENDED' || plumber.accountStatus === 'BLOCKED') {
      this.showToast('Cannot assign jobs to a suspended or blacklisted plumber.');
      return;
    }
    this.selectedPlumberForAssign.set(plumber);
    this.selectedJobId.set('');
    this.assignInstructions = '';
    this.assignMatId = '';
    this.assignMatQty = 1;
    this.assignMaterialsList = [];
    this.assignError.set('');
    this.showAssignModal.set(true);

    this.apiService.getJobs().subscribe({
      next: (jobs) => {
        const list = (jobs || []).filter(
          (j: any) => !j.plumberId && !['COMPLETED', 'INSPECTED', 'CANCELLED'].includes(j.status),
        );
        this.liveJobs.set(list);
        if (list.length > 0) {
          this.selectedJobId.set(list[0].id);
          this.assignInstructions = list[0].booking?.enquiry?.description || '';
          this.assignAgreedPayout = Math.max(
            200,
            Math.round(Number(list[0].booking?.estimatedCost || 1000) * 0.7),
          );
        }
      },
    });
    this.apiService.getInventoryMaterials().subscribe({
      next: (mats) => this.inventoryMaterials.set(mats || []),
    });
  }

  getSelectedJobObj(): any {
    const id = this.selectedJobId();
    return this.liveJobs().find((j) => j.id === id) || null;
  }

  getJobAddress(job: any): string {
    if (!job?.booking?.customer) return 'Address not provided';
    const c = job.booking.customer;
    const addr = Array.isArray(c.addresses) && c.addresses.length > 0 ? c.addresses[0] : null;
    if (addr) {
      return [addr.addressLine, addr.area || c.area, addr.city || c.city, addr.pinCode]
        .filter(Boolean)
        .join(', ');
    }
    return [c.area, c.city].filter(Boolean).join(', ') || 'Address not provided';
  }

  onJobSelectChange(jobId: string): void {
    this.selectedJobId.set(jobId);
    const job = this.liveJobs().find((j) => j.id === jobId);
    if (job) {
      this.assignInstructions = job.plumberNotes || job.booking?.enquiry?.description || '';
      this.assignAgreedPayout = Math.max(
        200,
        Math.round(Number(job.booking?.estimatedCost || 1000) * 0.7),
      );
    }
  }

  addAssignMaterial(): void {
    if (!this.assignMatId || this.assignMatQty <= 0) return;
    const mat = this.inventoryMaterials().find((m) => m.id === this.assignMatId);
    if (!mat) return;
    const existing = this.assignMaterialsList.find((x) => x.materialId === mat.id);
    const totalQty = (existing ? existing.quantity : 0) + Number(this.assignMatQty);
    if (totalQty > mat.physicalStock) {
      this.assignError.set(`Only ${mat.physicalStock} ${mat.unit} available for ${mat.name}.`);
      return;
    }
    this.assignError.set('');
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

  createNewInventoryMaterial(): void {
    const clean = (this.newMatName || '').trim();
    if (!clean) {
      this.assignError.set('Please enter a Material / Part name.');
      return;
    }
    this.creatingMat.set(true);
    this.assignError.set('');
    this.apiService
      .createInventoryMaterial({
        name: clean,
        category: this.newMatCategory,
        unit: this.newMatUnit || 'pcs',
        physicalStock: Number(this.newMatStock) || 25,
      })
      .subscribe({
        next: (created: any) => {
          this.creatingMat.set(false);
          this.inventoryMaterials.update((arr) => [...arr, created]);
          this.assignMaterialsList.push({
            materialId: created.id,
            name: created.name,
            unit: created.unit || 'pcs',
            quantity: 1,
          });
          this.newMatName = '';
          this.showNewMatForm.set(false);
        },
        error: (err) => {
          this.creatingMat.set(false);
          this.assignError.set(err?.error?.message || 'Could not add new material to inventory.');
        },
      });
  }

  closeAssignModal(): void {
    this.showAssignModal.set(false);
    this.handledAssignQuery = true;
    if (this.route.snapshot.queryParamMap.get('assignPlumberId')) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { assignPlumberId: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }
  }

  confirmAssign(): void {
    const plumber = this.selectedPlumberForAssign();
    const jobId = this.selectedJobId();
    if (!plumber || !jobId) {
      this.assignError.set('Please select a Customer Work Order.');
      return;
    }
    if (this.assignMatId && Number(this.assignMatQty) > 0) {
      this.addAssignMaterial();
      if (this.assignError()) return;
    }
    const payoutNum = Number(this.assignAgreedPayout);
    if (!payoutNum || payoutNum < 1) {
      this.assignError.set('Please enter a valid Agreed Plumber Payout (₹1 or more).');
      return;
    }
    this.assigning.set(true);
    this.assignError.set('');
    const mats = this.assignMaterialsList.map((m) => ({
      materialId: m.materialId,
      quantity: m.quantity,
    }));
    this.apiService
      .assignJobPlumber(jobId, plumber.id, this.assignInstructions, mats, payoutNum)
      .subscribe({
        next: () => {
          this.assigning.set(false);
          this.showToast(
            `Job assigned to ${plumber.name}${mats.length > 0 ? ` (${mats.length} material item(s) issued)` : ''}.`,
          );
          this.closeAssignModal();
          this.loadPlumberData();
        },
        error: (err) => {
          this.assigning.set(false);
          this.assignError.set(err?.error?.message || 'Failed to assign job.');
        },
      });
  }

  viewProfile(id: string): void {
    this.router.navigate(['/plumbers', id]);
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
