import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss'],
})
export class AdminLayoutComponent implements OnInit {
  isSidebarCollapsed = signal(false);
  isMobileSidebarOpen = signal(false);

  // Global Search State
  searchQuery = signal('');
  isSearching = signal(false);
  searchResults = signal<any | null>(null);
  showSearchDropdown = signal(false);
  private searchSubject = new Subject<string>();

  // Notification State
  showNotificationDropdown = signal(false);
  notifications = signal<any[]>([]);
  unreadNotificationCount = signal(3);

  // Admin Profile Menu State
  showProfileMenu = signal(false);
  showCreateMenu = signal(false);

  sidebarSections = [
    {
      title: 'OVERVIEW',
      items: [
        { label: 'Dashboard', icon: '📊', route: '/dashboard' },
      ],
    },
    {
      title: 'CUSTOMER & OPERATIONS',
      items: [
        { label: 'Customers', icon: '👥', route: '/customers' },
        { label: 'Plumbers', icon: '🔧', route: '/plumbers' },
        { label: 'Enquiries', icon: '📩', route: '/enquiries' },
        { label: 'Services', icon: '🛠️', route: '/services' },
        { label: 'Quotations', icon: '📑', route: '/quotations' },
        { label: 'Bookings', icon: '📅', route: '/bookings' },
        { label: 'Jobs', icon: '⚡', route: '/jobs' },
        { label: 'Smart Dispatch', icon: '🎯', route: '/dispatch' },
        { label: 'Location Tracking', icon: '📍', route: '/location-tracking' },
      ],
    },
    {
      title: 'INVENTORY & SUPPLY',
      items: [
        { label: 'Inventory', icon: '📦', route: '/inventory' },
        { label: 'Suppliers', icon: '🏭', route: '/suppliers' },
        { label: 'Material Requests', icon: '📋', route: '/material-requests' },
      ],
    },
    {
      title: 'FINANCE',
      items: [
        { label: 'Payments', icon: '💳', route: '/payments' },
        { label: 'Invoices', icon: '🧾', route: '/invoices' },
        { label: 'Plumber Payouts', icon: '💰', route: '/payouts' },
        { label: 'Expenses', icon: '📉', route: '/expenses' },
      ],
    },
    {
      title: 'QUALITY & SUPPORT',
      items: [
        { label: 'Inspections', icon: '🔍', route: '/inspections' },
        { label: 'Complaints', icon: '⚠️', route: '/complaints' },
        { label: 'Warranty & AMC', icon: '🛡️', route: '/warranty-amc' },
        { label: 'Attendance', icon: '🕒', route: '/attendance' },
      ],
    },
    {
      title: 'SYSTEM',
      items: [
        { label: 'Notifications', icon: '🔔', route: '/notifications' },
        { label: 'Reports', icon: '📈', route: '/reports' },
        { label: 'User Management', icon: '👤', route: '/user-management' },
        { label: 'Audit Logs', icon: '📜', route: '/audit-logs' },
        { label: 'Settings', icon: '⚙️', route: '/settings' },
      ],
    },
  ];

  constructor(
    public authService: AuthService,
    private apiService: ApiService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.setupSearch();
    this.loadNotifications();
  }

  setupSearch(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe((query) => {
      if (!query || query.trim().length < 2) {
        this.searchResults.set(null);
        this.isSearching.set(false);
        return;
      }
      this.isSearching.set(true);
      this.apiService.globalSearch(query).subscribe({
        next: (data) => {
          this.searchResults.set(data);
          this.isSearching.set(false);
          this.showSearchDropdown.set(true);
        },
        error: () => {
          this.isSearching.set(false);
        }
      });
    });
  }

  onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.searchSubject.next(val);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set(null);
    this.showSearchDropdown.set(false);
  }

  navigateFromSearch(route: string): void {
    this.clearSearch();
    this.router.navigateByUrl(route);
  }

  loadNotifications(): void {
    this.apiService.getNotifications().subscribe({
      next: (data) => {
        this.notifications.set(data.list || []);
        this.unreadNotificationCount.set(data.unreadCount || 0);
      },
      error: () => {}
    });
  }

  toggleNotifications(): void {
    this.showNotificationDropdown.update(v => !v);
    this.showProfileMenu.set(false);
  }

  markAsRead(item: any): void {
    if (item.isRead) return;
    this.apiService.markNotificationRead(item.id).subscribe({
      next: () => {
        item.isRead = true;
        this.unreadNotificationCount.update(c => Math.max(0, c - 1));
      }
    });
  }

  markAllAsRead(): void {
    this.apiService.markAllNotificationsRead().subscribe({
      next: () => {
        const list = this.notifications().map(n => ({ ...n, isRead: true }));
        this.notifications.set(list);
        this.unreadNotificationCount.set(0);
      }
    });
  }

  toggleProfileMenu(): void {
    this.showProfileMenu.update(v => !v);
    this.showNotificationDropdown.set(false);
  }

  goToProfile(): void {
    this.showProfileMenu.set(false);
    this.router.navigate(['/profile']);
  }

  toggleSidebar(): void {
    this.isSidebarCollapsed.update((val) => !val);
  }

  toggleMobileSidebar(): void {
    this.isMobileSidebarOpen.update((val) => !val);
  }

  openQuickCreate(): void {
    this.router.navigate(['/bookings'], { queryParams: { new: 'true' } });
  }

  logout(): void {
    this.authService.logout();
  }
}
