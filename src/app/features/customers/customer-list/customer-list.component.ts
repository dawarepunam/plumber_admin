import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { Customer } from '../../../core/models';

@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customer-list.component.html',
  styleUrls: ['./customer-list.component.scss'],
})
export class CustomerListComponent implements OnInit {
  customers = signal<Customer[]>([]);
  total = signal(0);
  page = signal(1);
  pageSize = signal(10);
  totalPages = signal(1);
  isLoading = signal(true);

  // Compact Summary Statistics (Only 3 compact stats)
  summaryStats = signal({
    totalCustomers: 0,
    activeCustomers: 0,
    newCustomersToday: 0,
  });

  // Search & Filters
  searchQuery = signal('');
  selectedStatus = signal('ALL');
  selectedCity = signal('ALL');
  selectedDateFilter = signal('ALL');
  sortBy = signal('createdAt');
  sortOrder = signal<'asc' | 'desc'>('desc');

  // Quick Preview Drawer State
  previewCustomer = signal<Customer | null>(null);

  // Add / Edit Modal State
  showModal = signal(false);
  isEditMode = signal(false);
  modalCustomerId = signal('');
  customerForm = {
    fullName: '',
    phone: '',
    email: '',
    city: 'Pune',
    area: 'Central',
    addressLine: '',
    pinCode: '411001',
    status: 'ACTIVE',
  };

  // Feedback Toast
  toastMessage = signal<string | null>(null);

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadStats();
    this.loadCustomers();
  }

  loadStats(): void {
    this.apiService.getCustomerSummaryStats().subscribe({
      next: (stats: any) => this.summaryStats.set(stats),
      error: () => {},
    });
  }

  loadCustomers(): void {
    this.isLoading.set(true);
    this.apiService
      .getCustomers({
        search: this.searchQuery(),
        status: this.selectedStatus() !== 'ALL' ? this.selectedStatus() : undefined,
        city: this.selectedCity() !== 'ALL' ? this.selectedCity() : undefined,
        dateFilter: this.selectedDateFilter() !== 'ALL' ? this.selectedDateFilter() : undefined,
        sortBy: this.sortBy(),
        sortOrder: this.sortOrder(),
        page: this.page(),
        limit: this.pageSize(),
      })
      .subscribe({
        next: (res: any) => {
          this.customers.set(res.items);
          this.total.set(res.total);
          this.totalPages.set(res.totalPages || 1);
          this.isLoading.set(false);
        },
        error: () => this.isLoading.set(false),
      });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadCustomers();
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.selectedStatus.set('ALL');
    this.selectedCity.set('ALL');
    this.selectedDateFilter.set('ALL');
    this.page.set(1);
    this.loadCustomers();
  }

  toggleSort(field: string): void {
    if (this.sortBy() === field) {
      this.sortOrder.update((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortBy.set(field);
      this.sortOrder.set('desc');
    }
    this.loadCustomers();
  }

  changePageSize(newSize: number): void {
    this.pageSize.set(newSize);
    this.page.set(1);
    this.loadCustomers();
  }

  goToPage(p: number): void {
    if (p >= 1 && p <= this.totalPages()) {
      this.page.set(p);
      this.loadCustomers();
    }
  }

  // Quick Preview
  openPreview(c: Customer, event: Event): void {
    event.stopPropagation();
    this.previewCustomer.set(c);
  }

  closePreview(): void {
    this.previewCustomer.set(null);
  }

  // View Profile
  viewProfile(customer: Customer): void {
    this.router.navigate(['/customers', customer.id]);
  }

  // Add / Edit Customer Modal
  openAddModal(): void {
    this.isEditMode.set(false);
    this.modalCustomerId.set('');
    this.customerForm = {
      fullName: '',
      phone: '',
      email: '',
      city: 'Pune',
      area: 'Central',
      addressLine: '',
      pinCode: '411001',
      status: 'ACTIVE',
    };
    this.showModal.set(true);
  }

  openEditModal(c: Customer, event: Event): void {
    event.stopPropagation();
    this.isEditMode.set(true);
    this.modalCustomerId.set(c.id);
    this.customerForm = {
      fullName: c.fullName,
      phone: c.phone,
      email: c.email,
      city: c.city,
      area: c.area,
      addressLine: c.addresses?.[0]?.addressLine || '',
      pinCode: c.addresses?.[0]?.pinCode || '411001',
      status: c.status,
    };
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  saveCustomer(): void {
    if (!this.customerForm.fullName || !this.customerForm.phone) {
      alert('Please provide customer name and phone number');
      return;
    }

    if (this.isEditMode()) {
      this.apiService.updateCustomer(this.modalCustomerId(), this.customerForm).subscribe({
        next: () => {
          this.showToast('Customer details updated successfully');
          this.closeModal();
          this.loadCustomers();
        },
      });
    } else {
      this.apiService.createCustomer(this.customerForm).subscribe({
        next: () => {
          this.showToast('New customer added to directory');
          this.closeModal();
          this.loadStats();
          this.loadCustomers();
        },
      });
    }
  }

  // Quick Status Actions
  toggleStatus(c: Customer, event: Event): void {
    event.stopPropagation();
    const newStatus = c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.apiService.updateCustomerStatus(c.id, { status: newStatus }).subscribe({
      next: () => {
        c.status = newStatus;
        this.showToast(`Customer ${c.fullName} marked as ${newStatus}`);
      },
    });
  }

  toggleBlacklist(c: Customer, event: Event): void {
    event.stopPropagation();
    const action = c.isBlacklisted ? 'remove blacklist from' : 'blacklist';
    if (!confirm(`Are you sure you want to ${action} ${c.fullName}?`)) return;

    this.apiService.toggleCustomerBlacklist(c.id).subscribe({
      next: () => {
        c.isBlacklisted = !c.isBlacklisted;
        this.showToast(`Customer ${c.fullName} blacklist status updated`);
      },
    });
  }

  // Export Filtered Records to CSV
  exportCustomers(): void {
    const list = this.customers();
    if (!list.length) return;

    const csvRows = [
      ['Customer ID', 'Full Name', 'Phone', 'Email', 'City', 'Area', 'Total Bookings', 'Status', 'Registered Date'],
      ...list.map((c) => [
        c.customerId,
        `"${c.fullName}"`,
        c.phone,
        c.email,
        c.city,
        c.area,
        c._count?.bookings || 0,
        c.status,
        c.createdAt || '',
      ]),
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `AquaPro_Customers_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    this.showToast('Customer export CSV downloaded successfully');
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }
}