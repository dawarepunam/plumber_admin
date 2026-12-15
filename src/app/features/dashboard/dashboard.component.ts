import { Component, OnInit, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { DashboardSummary, Enquiry } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit, OnDestroy {
  summary = signal<DashboardSummary | null>(null);
  isLoading = signal(true);
  isRefreshing = signal(false);
  currentDateRange = signal<'today' | '7d' | '30d' | 'month' | 'custom'>('today');
  financialFilter = signal<'month' | 'quarter' | 'year'>('month');

  // Custom Calendar Date Filter
  showCalendarModal = signal(false);
  customStartDate = signal('');
  customEndDate = signal('');
  customDateError = signal('');
  private dashboardRequestId = 0;

  // Horizontal Scrolling States for Top Panels
  enquiryScrollPaused = signal(false);
  plumberScrollPaused = signal(false);
  enquiryScrollIndex = signal(0);
  plumberScrollIndex = signal(0);

  private enquiryTimer: any;
  private plumberTimer: any;

  // Selected Plumber in Live GPS Panel
  selectedTrackingPlumber = signal<any>(null);

  // Quick Action Modals / Toast State
  actionMessage = signal<string | null>(null);

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
    this.startCarousels();
  }

  ngOnDestroy(): void {
    this.stopCarousels();
  }

  loadDashboardData(): void {
    if (this.currentDateRange() === 'custom' && (!this.customStartDate() || !this.customEndDate())) {
      this.customDateError.set('Select both a start date and an end date.');
      return;
    }

    const requestId = ++this.dashboardRequestId;
    this.isLoading.set(true);
    this.actionMessage.set(null);
    const params: any = { range: this.currentDateRange() };
    if (this.customStartDate() && this.customEndDate()) {
      params.startDate = this.customStartDate();
      params.endDate = this.customEndDate();
    }

    this.apiService.getDashboardSummary(params).subscribe({
      next: (data: DashboardSummary) => {
        if (requestId !== this.dashboardRequestId) return;
        this.summary.set(data);
        if (data.liveTracking?.selectedPlumber) {
          this.selectedTrackingPlumber.set(data.liveTracking.selectedPlumber);
        }
        this.isLoading.set(false);
        this.isRefreshing.set(false);
      },
      error: (error) => {
        if (requestId !== this.dashboardRequestId) return;
        this.isLoading.set(false);
        this.isRefreshing.set(false);
        this.actionMessage.set(error?.error?.message || 'Unable to load dashboard data for this reporting period.');
      },
    });
  }

  refreshDashboard(): void {
    this.isRefreshing.set(true);
    this.loadDashboardData();
  }

  goToAssignPlumber(plumberId: string): void {
    this.router.navigate(['/plumbers'], { queryParams: { assignPlumberId: plumberId } });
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

  setDateRange(range: 'today' | '7d' | '30d' | 'month' | 'custom'): void {
    if (range === 'custom') {
      this.openCalendar();
      return;
    }
    this.currentDateRange.set(range);
    this.customStartDate.set('');
    this.customEndDate.set('');
    this.customDateError.set('');
    this.refreshDashboard();
  }

  onReportingPeriodChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as 'today' | '7d' | '30d' | 'month' | 'custom';
    this.setDateRange(value);
  }

  openCalendar(): void {
    this.customDateError.set('');
    this.showCalendarModal.set(true);
  }

  closeCalendar(): void {
    this.showCalendarModal.set(false);
  }

  applyCustomDateRange(): void {
    const start = this.customStartDate();
    const end = this.customEndDate();
    if (!start || !end) {
      this.customDateError.set('Select both a start date and an end date.');
      return;
    }
    if (end < start) {
      this.customDateError.set('End date cannot be earlier than start date.');
      return;
    }
    this.customDateError.set('');
    this.currentDateRange.set('custom');
    this.showCalendarModal.set(false);
    this.refreshDashboard();
  }

  getSelectedPeriodLabel(): string {
    return this.summary()?.periodPerformance?.dateRange?.label || 'Loading reporting period…';
  }

  getSelectedPeriodPresetLabel(): string {
    const labels: Record<string, string> = {
      today: 'Today',
      '7d': 'Last 7 Days',
      '30d': 'Last 30 Days',
      month: 'This Month',
      custom: 'Custom Range',
    };
    return labels[this.currentDateRange()] || 'Reporting Period';
  }

  getActivityPeriodLabel(): string {
    const label = this.getSelectedPeriodPresetLabel();
    return label === 'Today' ? "Today's" : label;
  }

  getTrendMax(points: { value: number }[] | undefined): number {
    return Math.max(...(points || []).map((point) => Number(point.value) || 0), 0);
  }

  getTrendBarHeight(value: number, points: { value: number }[] | undefined): number {
    const max = this.getTrendMax(points);
    if (!max || !value) return 0;
    return Math.max(8, Math.round((value / max) * 100));
  }

  formatTrendValue(value: number, type: 'currency' | 'count'): string {
    if (type === 'currency') return `₹${Math.round(value).toLocaleString('en-IN')}`;
    return String(value);
  }

  // Horizontal Carousel Controls
  startCarousels(): void {
    this.enquiryTimer = setInterval(() => {
      if (!this.enquiryScrollPaused() && this.summary()) {
        const total = this.summary()!.periodEnquiries?.length || 0;
        if (total > 2) {
          this.enquiryScrollIndex.update((i) => (i + 1) % (total - 1));
        }
      }
    }, 5000);

    this.plumberTimer = setInterval(() => {
      if (!this.plumberScrollPaused() && this.summary()) {
        const total = this.summary()!.periodPlumberRegistrations?.length || 0;
        if (total > 2) {
          this.plumberScrollIndex.update((i) => (i + 1) % (total - 1));
        }
      }
    }, 5500);
  }

  stopCarousels(): void {
    if (this.enquiryTimer) clearInterval(this.enquiryTimer);
    if (this.plumberTimer) clearInterval(this.plumberTimer);
  }

  scrollEnquiries(direction: 'next' | 'prev'): void {
    const total = this.summary()?.periodEnquiries?.length || 0;
    if (total <= 2) return;
    if (direction === 'next') {
      this.enquiryScrollIndex.update((i) => (i >= total - 2 ? 0 : i + 1));
    } else {
      this.enquiryScrollIndex.update((i) => (i === 0 ? total - 2 : i - 1));
    }
  }

  scrollPlumbers(direction: 'next' | 'prev'): void {
    const total = this.summary()?.periodPlumberRegistrations?.length || 0;
    if (total <= 2) return;
    if (direction === 'next') {
      this.plumberScrollIndex.update((i) => (i >= total - 2 ? 0 : i + 1));
    } else {
      this.plumberScrollIndex.update((i) => (i === 0 ? total - 2 : i - 1));
    }
  }

  // Plumber Actions
  approvePlumber(id: string, name: string): void {
    if (!confirm(`Are you sure you want to approve plumber ${name}?`)) return;
    this.apiService.updatePlumberVerification(id, 'VERIFIED').subscribe(() => {
      this.showToast(`Plumber ${name} approved successfully!`);
      this.refreshDashboard();
    });
  }

  rejectPlumber(id: string, name: string): void {
    if (!confirm(`Are you sure you want to reject plumber ${name}?`)) return;
    this.apiService.updatePlumberVerification(id, 'REJECTED').subscribe(() => {
      this.showToast(`Plumber ${name} application rejected.`);
      this.refreshDashboard();
    });
  }

  requestPlumberDocs(id: string, name: string): void {
    this.apiService.updatePlumberVerification(id, 'DOCUMENT_REQUESTED').subscribe(() => {
      this.showToast(`Document verification request sent to ${name}.`);
      this.refreshDashboard();
    });
  }

  callCustomer(phone: string): void {
    window.open(`tel:${phone}`, '_self');
  }

  whatsappCustomer(phone: string, name: string): void {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hello ${name}, this is AquaPro Plumbing Services regarding your service enquiry.`);
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
  }

  viewLocationMap(lat?: number, lng?: number, area?: string): void {
    const query = lat && lng ? `${lat},${lng}` : encodeURIComponent(area || 'Pune');
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
  }

  // Enquiry Actions
  convertEnquiry(enquiryId: string, enquiryNumber: string): void {
    if (!confirm(`Convert enquiry ${enquiryNumber} into a confirmed booking?`)) return;
    this.apiService.convertEnquiryToBooking(enquiryId).subscribe(() => {
      this.showToast(`Enquiry ${enquiryNumber} converted to active booking!`);
      this.refreshDashboard();
      this.router.navigate(['/bookings'], { queryParams: { filter: 'today' } });
    });
  }

  assignPlumber(enquiry: any): void {
    this.router.navigate(['/bookings'], { queryParams: { enquiryId: enquiry.id, new: 'true' } });
  }

  createQuotation(enquiry: any): void {
    this.router.navigate(['/quotations'], { queryParams: { enquiryId: enquiry.id, new: 'true' } });
  }

  followUpEnquiry(enquiry: any): void {
    this.showToast(`Follow-up scheduled for enquiry ${enquiry.enquiryNumber}`);
  }

  // Statistics Card Navigation
  navigateToModule(route: string): void {
    this.router.navigate([route], { queryParams: { filter: 'today' } });
  }

  showToast(msg: string): void {
    this.actionMessage.set(msg);
    setTimeout(() => this.actionMessage.set(null), 3500);
  }

  // Export Dashboard Report
  exportReport(format: 'pdf' | 'csv'): void {
    const data = this.summary();
    if (!data) return;

    if (format === 'csv') {
      const csvRows = [
        ['AquaPro Executive Report', `Generated: ${new Date().toLocaleString()}`],
        ['Metric', 'Today Value'],
        ['Today Bookings', data.todayBusinessStats?.todayBookings || 0],
        ['Today New Plumbers', data.todayBusinessStats?.todayNewPlumbers || 0],
        ['Today New Customers', data.todayBusinessStats?.todayNewCustomers || 0],
        ['Today Enquiries', data.todayBusinessStats?.todayEnquiries || 0],
        ['Today Completed Jobs', data.todayBusinessStats?.todayCompletedJobs || 0],
        ['Today Cancelled Bookings', data.todayBusinessStats?.todayCancelledBookings || 0],
        ['Total Revenue (INR)', data.financialKpis?.totalRevenue || 0],
        ['Today Revenue (INR)', data.financialKpis?.todayRevenue || 0],
        ['Pending Payments (INR)', data.financialKpis?.pendingPayments || 0],
        ['Outstanding Amount (INR)', data.financialKpis?.outstandingAmount || 0],
      ];
      const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map((e) => e.join(',')).join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `AquaPro_Executive_Dashboard_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      window.print();
    }
  }
}
