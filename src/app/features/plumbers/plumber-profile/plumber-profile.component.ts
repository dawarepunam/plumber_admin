import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-plumber-profile',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './plumber-profile.component.html',
  styleUrls: ['./plumber-profile.component.scss'],
})
export class PlumberProfileComponent implements OnInit {
  isLoading = signal(true);
  loadError = signal<string | null>(null);
  plumber = signal<any | null>(null);
  sensitiveInfo = signal<{ documents: any[]; bankDetails: any } | null>(null);
  authorizedLocation = signal<any | null>(null);
  actionLoading = signal(false);

  // Admin Action Modals
  activeModal = signal<'NONE' | 'REJECT_KYC' | 'REQUEST_DOCS' | 'SUSPEND' | 'BLACKLIST'>('NONE');
  actionReason = '';
  requestedDocsInput = 'Government Photo ID (Aadhaar / Voter ID), Plumbing Trade Certificate';

  // Editable Admin Notes
  adminNotesInput = '';
  savingNotes = signal(false);

  // Work Queue Filter
  todayWork = signal({
    assigned: 0,
    completed: 0,
    inProgress: 0,
    pending: 0,
    cancelled: 0,
  });
  activeWorkFilter = signal<'ALL' | 'COMPLETED' | 'IN_PROGRESS' | 'PENDING'>('ALL');

  // Expandable Sections
  expandedSections = signal<{ [key: string]: boolean }>({
    personal: true,
    skills: true,
    documents: true,
    currentJobs: true,
    jobHistory: false,
    locationHistory: false,
    attendance: false,
    earnings: false,
    inventory: false,
    reviewsComplaints: false,
    adminNotes: true,
  });

  toastMessage = signal<string | null>(null);

  readonly officeLocation = {
    name: 'AquaPro Central Hub, Viman Nagar, Pune',
    latitude: 18.5679,
    longitude: 73.9143,
  };

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.sensitiveInfo.set(null);
        this.authorizedLocation.set(null);
        this.loadProfile(id);
      }
    });
  }

  loadProfile(id: string): void {
    this.isLoading.set(true);
    this.loadError.set(null);

    this.apiService.getPlumberById(id).subscribe({
      next: (data: any) => {
        const enriched = this.enrichPlumberProfile(data);
        this.plumber.set(enriched);
        this.adminNotesInput = data?.internalNotes || '';
        this.isLoading.set(false);
      },
      error: (err) => {
        this.plumber.set(null);
        this.loadError.set(err?.error?.message || 'Failed to load plumber profile from PostgreSQL.');
        this.isLoading.set(false);
      },
    });
  }

  toggleSection(sectionKey: string): void {
    this.expandedSections.update((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  }

  callPlumber(phone?: string): void {
    if (phone && phone !== 'N/A') window.open(`tel:${phone}`, '_self');
  }

  whatsappPlumber(phone?: string, name?: string): void {
    if (!phone || phone === 'N/A') return;
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hello ${name || 'Technician'}, message from AquaPro Admin Hub.`);
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
  }

  assignJob(): void {
    const p = this.plumber();
    if (!p) return;
    if (p.currentJob || (p.performance?.activeJobs || 0) > 0) {
      this.showToast('Plumber already has an active assigned job.');
      return;
    }
    if (p.isBlacklisted || p.accountStatus === 'SUSPENDED' || p.accountStatus === 'BLOCKED') {
      this.showToast('Cannot assign jobs while plumber is suspended or blacklisted.');
      return;
    }
    this.router.navigate(['/plumbers'], { queryParams: { assignPlumberId: p.id } });
  }

  // --- Verification & Lifecycle Admin Actions ---
  approveVerification(): void {
    const p = this.plumber();
    if (!p) return;
    this.actionLoading.set(true);
    this.apiService
      .updatePlumberVerification(p.id, { status: 'VERIFIED', reason: 'KYC approved by Admin' })
      .subscribe({
        next: () => {
          this.actionLoading.set(false);
          this.showToast('Plumber verification approved.');
          this.loadProfile(p.id);
        },
        error: (err) => {
          this.actionLoading.set(false);
          this.showToast(err?.error?.message || 'Failed to approve verification.');
        },
      });
  }

  openActionModal(modal: 'REJECT_KYC' | 'REQUEST_DOCS' | 'SUSPEND' | 'BLACKLIST'): void {
    this.actionReason = '';
    this.activeModal.set(modal);
  }

  closeActionModal(): void {
    this.activeModal.set('NONE');
  }

  submitActionModal(): void {
    const p = this.plumber();
    if (!p) return;
    const modal = this.activeModal();
    this.actionLoading.set(true);

    if (modal === 'REJECT_KYC') {
      this.apiService
        .updatePlumberVerification(p.id, {
          status: 'REJECTED',
          reason: this.actionReason.trim() || 'Verification rejected by Admin',
        })
        .subscribe({
          next: () => {
            this.actionLoading.set(false);
            this.closeActionModal();
            this.showToast('Verification marked REJECTED.');
            this.loadProfile(p.id);
          },
          error: (err) => {
            this.actionLoading.set(false);
            this.showToast(err?.error?.message || 'Action failed.');
          },
        });
    } else if (modal === 'REQUEST_DOCS') {
      const docs = this.requestedDocsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      this.apiService
        .updatePlumberVerification(p.id, {
          status: 'DOCUMENT_REQUESTED',
          reason: this.actionReason.trim() || 'Additional KYC documents requested',
          requestedDocuments: docs,
        })
        .subscribe({
          next: () => {
            this.actionLoading.set(false);
            this.closeActionModal();
            this.showToast('Missing document request sent to plumber.');
            this.loadProfile(p.id);
          },
          error: (err) => {
            this.actionLoading.set(false);
            this.showToast(err?.error?.message || 'Failed to request documents.');
          },
        });
    } else if (modal === 'SUSPEND') {
      const isCurrentlySuspended = p.accountStatus === 'SUSPENDED' || p.accountStatus === 'INACTIVE';
      const nextStatus = isCurrentlySuspended ? 'ACTIVE' : 'SUSPENDED';
      this.apiService
        .updatePlumberAccountStatus(p.id, nextStatus, this.actionReason.trim() || undefined)
        .subscribe({
          next: () => {
            this.actionLoading.set(false);
            this.closeActionModal();
            this.showToast(`Plumber account updated to ${nextStatus}.`);
            this.loadProfile(p.id);
          },
          error: (err) => {
            this.actionLoading.set(false);
            this.showToast(err?.error?.message || 'Failed to update account status.');
          },
        });
    } else if (modal === 'BLACKLIST') {
      const nextBlacklist = !p.isBlacklisted;
      this.apiService
        .updatePlumberBlacklist(p.id, nextBlacklist, this.actionReason.trim() || undefined)
        .subscribe({
          next: () => {
            this.actionLoading.set(false);
            this.closeActionModal();
            this.showToast(nextBlacklist ? 'Plumber blacklisted.' : 'Plumber removed from blacklist.');
            this.loadProfile(p.id);
          },
          error: (err) => {
            this.actionLoading.set(false);
            this.showToast(err?.error?.message || 'Failed to update blacklist status.');
          },
        });
    }
  }

  toggleDocumentVerified(doc: any): void {
    const p = this.plumber();
    if (!p || !doc?.id) return;
    this.apiService.verifyPlumberDocument(p.id, doc.id, !doc.verified).subscribe({
      next: () => {
        this.showToast(`Document "${doc.docType}" marked ${!doc.verified ? 'VERIFIED' : 'UNVERIFIED'}.`);
        this.loadProfile(p.id);
      },
      error: (err) => this.showToast(err?.error?.message || 'Could not update document status.'),
    });
  }

  revealSensitiveDocs(): void {
    const p = this.plumber();
    if (!p) return;
    this.actionLoading.set(true);
    this.apiService.getPlumberSensitiveInfo(p.id).subscribe({
      next: (res) => {
        this.actionLoading.set(false);
        this.sensitiveInfo.set(res);
        this.showToast('Sensitive KYC & bank details unlocked (access audited).');
      },
      error: (err) => {
        this.actionLoading.set(false);
        this.showToast(err?.error?.message || 'Not authorized to view sensitive identity/bank info.');
      },
    });
  }

  viewAuthorizedLocation(): void {
    const p = this.plumber();
    if (!p) return;
    this.actionLoading.set(true);
    this.apiService.getPlumberAuthorizedLocation(p.id).subscribe({
      next: (res) => {
        this.actionLoading.set(false);
        this.authorizedLocation.set(res);
        this.expandedSections.update((prev) => ({ ...prev, locationHistory: true }));
        this.showToast('Authorized live GPS location loaded (access audited).');
      },
      error: (err) => {
        this.actionLoading.set(false);
        this.showToast(err?.error?.message || 'Not authorized to access GPS telemetry.');
      },
    });
  }

  openExternalMap(lat?: number, lng?: number): void {
    if (lat == null || lng == null) return;
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
  }

  reviewLeave(leaveId: string, status: 'APPROVED' | 'REJECTED'): void {
    const p = this.plumber();
    if (!p) return;
    this.apiService.reviewPlumberLeave(leaveId, status).subscribe({
      next: () => {
        this.showToast(`Leave marked ${status}.`);
        this.loadProfile(p.id);
      },
      error: (err) => this.showToast(err?.error?.message || 'Failed to review leave.'),
    });
  }

  processPayout(): void {
    const p = this.plumber();
    if (!p) return;
    this.actionLoading.set(true);
    this.apiService.processPlumberDailyPayout(p.id, p.bankDetails?.maskedAccountNumber || undefined).subscribe({
      next: (res) => {
        this.actionLoading.set(false);
        this.showToast(res?.message || 'Payout processed.');
        this.loadProfile(p.id);
      },
      error: (err) => {
        this.actionLoading.set(false);
        this.showToast(err?.error?.message || 'Payout failed.');
      },
    });
  }

  saveAdminNotes(): void {
    const p = this.plumber();
    if (!p) return;
    this.savingNotes.set(true);
    this.apiService.updatePlumberNotes(p.id, this.adminNotesInput).subscribe({
      next: () => {
        this.savingNotes.set(false);
        this.showToast('Admin notes saved to PostgreSQL.');
        this.loadProfile(p.id);
      },
      error: (err) => {
        this.savingNotes.set(false);
        this.showToast(err?.error?.message || 'Failed to save admin notes.');
      },
    });
  }

  selectWorkFilter(filter: 'ALL' | 'COMPLETED' | 'IN_PROGRESS' | 'PENDING'): void {
    this.activeWorkFilter.set(filter);
    this.expandedSections.update((prev) => ({
      ...prev,
      currentJobs: filter !== 'COMPLETED',
      jobHistory: filter === 'ALL' || filter === 'COMPLETED',
    }));
  }

  getActiveAndPendingJobs(): any[] {
    const jobs: any[] = this.plumber()?.realJobs || [];
    const f = this.activeWorkFilter();
    if (f === 'IN_PROGRESS') {
      return jobs.filter((j) => ['EN_ROUTE', 'ARRIVED', 'IN_PROGRESS'].includes(j.status));
    }
    if (f === 'PENDING') {
      return jobs.filter((j) => ['ASSIGNED', 'ACCEPTED', 'PAUSED', 'WAITING_FOR_MATERIALS'].includes(j.status));
    }
    return jobs.filter((j) => !['COMPLETED', 'INSPECTED', 'CANCELLED'].includes(j.status));
  }

  getCompletedOrCancelledJobs(): any[] {
    const jobs: any[] = this.plumber()?.realJobs || [];
    return jobs.filter((j) => ['COMPLETED', 'INSPECTED', 'CANCELLED'].includes(j.status));
  }

  getInitials(name: string): string {
    return (name || 'TP')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }

  private enrichPlumberProfile(data: any): any {
    const hasCoords =
      data.currentLatitude !== null &&
      data.currentLatitude !== undefined &&
      data.currentLongitude !== null &&
      data.currentLongitude !== undefined;
    const distanceKm = hasCoords
      ? this.calculateDistanceKm(
          this.officeLocation.latitude,
          this.officeLocation.longitude,
          Number(data.currentLatitude),
          Number(data.currentLongitude),
        )
      : null;

    const rawJobs: any[] = [...(data.jobs || [])].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
    );
    const completedJobs = rawJobs.filter((j) => j.status === 'COMPLETED' || j.status === 'INSPECTED');
    const inProgressJobs = rawJobs.filter((j) => ['EN_ROUTE', 'ARRIVED', 'IN_PROGRESS'].includes(j.status));
    const pendingJobs = rawJobs.filter((j) => ['ASSIGNED', 'PAUSED', 'WAITING_FOR_MATERIALS'].includes(j.status));
    const cancelledJobs = rawJobs.filter((j) => j.status === 'CANCELLED');

    this.todayWork.set({
      assigned: rawJobs.length,
      completed: completedJobs.length,
      inProgress: inProgressJobs.length,
      pending: pendingJobs.length,
      cancelled: cancelledJobs.length,
    });

    const mappedJobs = rawJobs.map((j) => {
      const c = j.booking?.customer;
      const addr = c?.addresses?.[0];
      const fullAddr = addr
        ? [addr.addressLine, addr.area || c?.area, addr.city || c?.city].filter(Boolean).join(', ')
        : [c?.area, c?.city].filter(Boolean).join(', ') || 'Address not specified';
      return {
        id: j.id,
        jobNumber: j.jobNumber || j.id,
        service: j.booking?.service?.name || 'Plumbing Service',
        customerName: c?.fullName || 'Customer',
        customerPhone: c?.phone || 'N/A',
        address: fullAddr,
        status: j.status,
        scheduledSlot: j.booking?.scheduledSlot || 'Standard',
        scheduledDate: j.booking?.scheduledDate || null,
        createdAt: j.createdAt,
        startTime: j.startTime,
        completionTime: j.completionTime,
        amount: Number(j.earning?.netAmount || j.earning?.agreedAmount || j.booking?.estimatedCost || 0),
        earningStatus: j.earning?.status || '—',
      };
    });

    const primaryJob =
      mappedJobs.find((j) => !['COMPLETED', 'INSPECTED', 'CANCELLED'].includes(j.status)) || null;

    const realMaterials = (data.materialRequests || []).flatMap((mr: any) =>
      (mr.items || []).map((it: any) => ({
        requestNumber: mr.requestNumber,
        jobNumber: mr.job?.jobNumber || '—',
        itemCode: it.material?.itemCode || 'MAT',
        name: it.material?.name || 'Plumbing Material',
        quantity: it.quantity || 1,
        unit: it.material?.unit || 'pcs',
        status: mr.status || 'PENDING',
        remarks: mr.remarks || '',
        createdAt: mr.createdAt,
      })),
    );

    return {
      ...data,
      name: data.fullName || 'Technician',
      initials: this.getInitials(data.fullName || 'TP'),
      plumberId: data.plumberId || data.id,
      phone: data.phone || 'N/A',
      alternatePhone: data.alternatePhone || null,
      email: data.email || 'N/A',
      avatarUrl: data.avatarUrl || '',
      skills: Array.isArray(data.skills) ? data.skills : [],
      serviceAreas: Array.isArray(data.serviceAreas) ? data.serviceAreas : [],
      availability: data.availability || 'OFFLINE',
      verificationStatus: data.verificationStatus || 'PENDING',
      accountStatus: data.accountStatus || (data.isBlacklisted ? 'BLACKLISTED' : data.user?.status || 'ACTIVE'),
      isBlacklisted: Boolean(data.isBlacklisted),
      rating: Number(data.rating || 0),
      hourlyRate: Number(data.hourlyRate || 0),
      experienceYears: Number(data.experienceYears || 0),
      hasCoordinates: hasCoords,
      distanceFromOffice:
        distanceKm !== null ? `${distanceKm.toFixed(1)} km from Hub` : 'GPS not recorded yet',
      realJobs: mappedJobs,
      realMaterials,
      currentJob: primaryJob,
      documents: Array.isArray(data.documents) ? data.documents : [],
      attendances: Array.isArray(data.attendances) ? data.attendances : [],
      locationHistory: Array.isArray(data.locationHistory) ? data.locationHistory : [],
      earningsList: Array.isArray(data.earnings) ? data.earnings : [],
      payoutBatches: Array.isArray(data.payoutBatches) ? data.payoutBatches : [],
      withdrawals: Array.isArray(data.withdrawals) ? data.withdrawals : [],
      complaints: Array.isArray(data.complaints) ? data.complaints : [],
      reviews: Array.isArray(data.reviews) ? data.reviews : [],
      verificationHistory: Array.isArray(data.verificationHistory) ? data.verificationHistory : [],
      performance: data.performance || {
        totalAssignedJobs: rawJobs.length,
        completedJobs: completedJobs.length,
        cancelledJobs: cancelledJobs.length,
        rejectedJobs: 0,
        completionPercentage: null,
        onTimeArrivalPercentage: null,
        onTimeArrivalsCount: 0,
        onTimeMeasuredJobs: 0,
        averageRating: Number(data.rating || 0),
        reviewCount: 0,
        totalEarnings: 0,
        complaintCount: Array.isArray(data.complaints) ? data.complaints.length : 0,
        attendanceSummary: {
          presentDays: 0,
          leaveDays: 0,
          approvedLeaveDays: 0,
          rejectedLeaveDays: 0,
          halfDays: 0,
          absentDays: 0,
          totalLoggedDays: 0,
        },
      },
    };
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
}
