import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-smart-dispatch',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './smart-dispatch.component.html',
  styleUrls: ['./smart-dispatch.component.scss'],
})
export class SmartDispatchComponent implements OnInit {
  loadingQueue = signal(true);
  queueError = signal<string | null>(null);
  dispatchQueue = signal<any[]>([]);

  selectedJob = signal<any | null>(null);
  loadingCandidates = signal(false);
  candidatesError = signal<string | null>(null);
  dispatchData = signal<any | null>(null);
  candidates = signal<any[]>([]);

  // Candidate Filters
  searchQuery = '';
  maxDistanceKm: number | null = null;
  onlyAvailable = false;
  onlyVerified = false;
  skillFilter = '';
  areaFilter = '';

  // Admin Selection & Assignment
  selectedCandidate = signal<any | null>(null);
  agreedPayout = 500;
  assignInstructions = '';
  inventoryMaterials = signal<any[]>([]);
  selectedMatId = '';
  selectedMatQty = 1;
  issuedMaterials: Array<{ materialId: string; name: string; unit: string; quantity: number }> = [];
  assigning = signal(false);
  assignError = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadQueue();
    this.loadMaterials();
  }

  loadMaterials(): void {
    this.apiService.getInventoryMaterials().subscribe({
      next: (mats) => this.inventoryMaterials.set(mats || []),
    });
  }

  loadQueue(preserveSelectedId?: string): void {
    this.loadingQueue.set(true);
    this.queueError.set(null);

    this.apiService.getDispatchQueue().subscribe({
      next: (jobs) => {
        const list = jobs || [];
        this.dispatchQueue.set(list);
        this.loadingQueue.set(false);

        if (list.length === 0) {
          this.selectedJob.set(null);
          this.dispatchData.set(null);
          this.candidates.set([]);
          this.selectedCandidate.set(null);
          return;
        }

        const target =
          (preserveSelectedId ? list.find((j) => j.id === preserveSelectedId) : null) ||
          list[0];
        this.selectJob(target);
      },
      error: (err) => {
        this.loadingQueue.set(false);
        this.queueError.set(err?.error?.message || 'Failed to load unassigned dispatch queue.');
      },
    });
  }

  selectJob(job: any): void {
    this.selectedJob.set(job);
    this.selectedCandidate.set(null);
    this.assignError.set(null);
    this.issuedMaterials = [];
    this.assignInstructions = job?.booking?.enquiry?.description || job?.plumberNotes || '';
    this.agreedPayout = Math.max(200, Math.round(Number(job?.estimatedCost || 1000) * 0.7));
    this.loadCandidates();
  }

  loadCandidates(): void {
    const job = this.selectedJob();
    if (!job) return;
    this.loadingCandidates.set(true);
    this.candidatesError.set(null);

    this.apiService
      .getDispatchCandidates(job.id, {
        search: this.searchQuery.trim() || undefined,
        maxDistanceKm: this.maxDistanceKm && this.maxDistanceKm > 0 ? this.maxDistanceKm : null,
        onlyAvailable: this.onlyAvailable,
        onlyVerified: this.onlyVerified,
        skill: this.skillFilter.trim() || undefined,
        serviceArea: this.areaFilter.trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.dispatchData.set(res);
          this.candidates.set(res?.candidates || []);
          this.loadingCandidates.set(false);
        },
        error: (err) => {
          this.loadingCandidates.set(false);
          this.candidatesError.set(err?.error?.message || 'Failed to evaluate dispatch candidates.');
        },
      });
  }

  resetCandidateFilters(): void {
    this.searchQuery = '';
    this.maxDistanceKm = null;
    this.onlyAvailable = false;
    this.onlyVerified = false;
    this.skillFilter = '';
    this.areaFilter = '';
    this.loadCandidates();
  }

  chooseCandidate(cand: any): void {
    if (!cand?.isEligible) return;
    this.selectedCandidate.set(cand);
    this.assignError.set(null);
  }

  addMaterial(): void {
    if (!this.selectedMatId || this.selectedMatQty <= 0) return;
    const mat = this.inventoryMaterials().find((m) => m.id === this.selectedMatId);
    if (!mat) return;
    const existing = this.issuedMaterials.find((x) => x.materialId === mat.id);
    const total = (existing ? existing.quantity : 0) + Number(this.selectedMatQty);
    if (total > mat.physicalStock) {
      this.assignError.set(`Only ${mat.physicalStock} ${mat.unit} available for ${mat.name}.`);
      return;
    }
    this.assignError.set(null);
    if (existing) {
      existing.quantity = total;
    } else {
      this.issuedMaterials.push({
        materialId: mat.id,
        name: mat.name,
        unit: mat.unit || 'pcs',
        quantity: Number(this.selectedMatQty),
      });
    }
    this.selectedMatId = '';
    this.selectedMatQty = 1;
  }

  removeMaterial(idx: number): void {
    this.issuedMaterials.splice(idx, 1);
  }

  confirmDispatch(): void {
    const job = this.selectedJob();
    const cand = this.selectedCandidate();
    if (!job || !cand) return;
    if (!cand.isEligible) {
      this.assignError.set('Selected candidate is not eligible for dispatch.');
      return;
    }
    if (!this.agreedPayout || Number(this.agreedPayout) < 1) {
      this.assignError.set('Agreed payout must be at least ₹1.');
      return;
    }

    this.assigning.set(true);
    this.assignError.set(null);
    const mats = this.issuedMaterials.map((m) => ({
      materialId: m.materialId,
      quantity: m.quantity,
    }));

    this.apiService
      .assignJobPlumber(
        job.id,
        cand.id,
        this.assignInstructions,
        mats,
        Number(this.agreedPayout),
        'SMART_DISPATCH',
      )
      .subscribe({
        next: () => {
          this.assigning.set(false);
          this.successMessage.set(
            `Dispatched ${job.jobNumber} to ${cand.fullName} (${cand.plumberId})${cand.distanceKm !== null ? ` • ${cand.distanceKm} km away` : ''}.`,
          );
          this.selectedCandidate.set(null);
          this.loadMaterials();
          this.loadQueue();
          setTimeout(() => this.successMessage.set(null), 5000);
        },
        error: (err) => {
          this.assigning.set(false);
          this.assignError.set(err?.error?.message || 'Dispatch assignment failed.');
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
}
