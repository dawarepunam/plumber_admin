import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-customer-profile',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './customer-profile.component.html',
  styleUrls: ['./customer-profile.component.scss'],
})
export class CustomerProfileComponent implements OnInit {
  customer = signal<any | null>(null);
  isLoading = signal(true);
  customerId = signal<string>('');

  // Internal Notes State
  internalNotes = signal('');
  isSavingNotes = signal(false);

  // Edit Personal Information Modal State
  showEditModal = signal(false);
  editForm = {
    fullName: '',
    phone: '',
    email: '',
    alternatePhone: '',
    city: '',
    area: '',
    status: 'ACTIVE',
  };

  // Card-based filter & sort
  activeCardFilter = signal<'ALL' | 'BOOKINGS' | 'COMPLETED' | 'ACTIVE' | 'PAYMENTS'>('ALL');

  // Toast Feedback State
  toastMessage = signal<string | null>(null);

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService,
    private router: Router
  ) { }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.customerId.set(id);
      this.loadCustomerProfile(id);
    }
  }

  getInitials(name?: string): string {
    const parts = (name || 'Customer').trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0] || 'C').slice(0, 2).toUpperCase();
  }

  getAvatarColor(name?: string): string {
    const palette = ['#2563eb', '#0d9488', '#7c3aed', '#db2777', '#ea580c', '#059669'];
    let hash = 0;
    for (const ch of (name || 'C')) hash = (hash * 31 + ch.charCodeAt(0)) % palette.length;
    return palette[Math.abs(hash) % palette.length];
  }

  setCardFilter(filter: 'ALL' | 'BOOKINGS' | 'COMPLETED' | 'ACTIVE' | 'PAYMENTS'): void {
    this.activeCardFilter.set(this.activeCardFilter() === filter ? 'ALL' : filter);
  }

  getFilteredJobs(): any[] {
    const list = [...(this.customer()?.jobs || [])].sort(
      (a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    const f = this.activeCardFilter();
    if (f === 'COMPLETED') return list.filter((j: any) => j.status === 'COMPLETED' || j.status === 'INSPECTED');
    if (f === 'ACTIVE') return list.filter((j: any) => !['COMPLETED', 'INSPECTED', 'CANCELLED'].includes(j.status));
    return list;
  }

  loadCustomerProfile(id: string): void {
    this.isLoading.set(true);
    this.apiService.getCustomerById(id).subscribe({
      next: (data: any) => {
        const sortDesc = (arr: any[]) =>
          [...(arr || [])].sort((a, b) => new Date(b.createdAt || b.paymentDate || 0).getTime() - new Date(a.createdAt || a.paymentDate || 0).getTime());
        const sortedData = {
          ...data,
          bookings: sortDesc(data.bookings),
          enquiries: sortDesc(data.enquiries),
          jobs: sortDesc(data.jobs),
          payments: sortDesc(data.payments),
        };
        this.customer.set(sortedData);
        this.internalNotes.set(data.internalNotes || '');
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  // Quick Header Actions
  callCustomer(phone?: string): void {
    if (phone) window.open(`tel:${phone}`, '_self');
  }

  whatsappCustomer(phone?: string, name?: string): void {
    if (!phone) return;
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hello ${name || 'Customer'}, this is AquaPro Plumbing Services regarding your account.`);
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
  }

  createBooking(): void {
    const c = this.customer();
    this.router.navigate(['/bookings'], { queryParams: { customerId: c?.id, new: 'true' } });
  }

  createEnquiry(): void {
    const c = this.customer();
    this.router.navigate(['/enquiries'], { queryParams: { customerId: c?.id, new: 'true' } });
  }

  // Edit Personal Information Modal
  openEditModal(): void {
    const c = this.customer();
    if (!c) return;
    this.editForm = {
      fullName: c.fullName || '',
      phone: c.phone || '',
      email: c.email || '',
      alternatePhone: c.alternatePhone || '',
      city: c.city || '',
      area: c.area || '',
      status: c.status || 'ACTIVE',
    };
    this.showEditModal.set(true);
  }

  closeEditModal(): void {
    this.showEditModal.set(false);
  }

  saveCustomerEdit(): void {
    this.apiService.updateCustomer(this.customerId(), this.editForm).subscribe({
      next: (updated: any) => {
        this.customer.update((current) => ({ ...current, ...updated }));
        this.showToast('Customer personal information updated successfully');
        this.closeEditModal();
      },
    });
  }

  // Save Internal Notes
  saveNotes(): void {
    this.isSavingNotes.set(true);
    this.apiService.updateCustomerNotes(this.customerId(), this.internalNotes()).subscribe({
      next: () => {
        this.isSavingNotes.set(false);
        this.showToast('Internal CRM notes updated successfully');
      },
      error: () => this.isSavingNotes.set(false),
    });
  }

  // Toggle Blacklist / Status
  toggleBlacklist(): void {
    const c = this.customer();
    if (!c) return;
    const action = c.isBlacklisted ? 'remove blacklist from' : 'blacklist';
    if (!confirm(`Are you sure you want to ${action} ${c.fullName}?`)) return;

    this.apiService.toggleCustomerBlacklist(c.id).subscribe({
      next: () => {
        this.customer.update((curr) => ({ ...curr, isBlacklisted: !curr.isBlacklisted }));
        this.showToast('Customer account status updated');
      },
    });
  }

  // Download Invoice PDF Mock Handler
  downloadInvoice(invNumber: string): void {
    this.showToast(`Downloading invoice ${invNumber}.pdf...`);
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }
}