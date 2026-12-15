import { PaymentsManagementComponent } from './features/payments/payments-management.component';
import { SupervisorPayrollManagementComponent } from './features/payroll/supervisor-payroll-management.component';
import { MaterialRequestsManagementComponent } from './features/material-requests/material-requests-management.component';
import { SuppliersManagementComponent } from './features/suppliers/suppliers-management.component';
import { ServicesManagementComponent } from './features/services/services-management.component';
import { SupervisorsManagementComponent } from './features/supervisors/supervisors-management.component';
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { LoginComponent } from './features/auth/login/login.component';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { CustomerListComponent } from './features/customers/customer-list/customer-list.component';
import { CustomerProfileComponent } from './features/customers/customer-profile/customer-profile.component';
import { PlumberListComponent } from './features/plumbers/plumber-list/plumber-list.component';
import { PlumberProfileComponent } from './features/plumbers/plumber-profile/plumber-profile.component';
import { LocationTrackingComponent } from './features/location-tracking/location-tracking.component';
import { InventoryManagementComponent } from './features/inventory/inventory-management.component';
import { AdminProfileComponent } from './features/profile/admin-profile.component';
import { EnquiriesManagementComponent } from './features/enquiries/enquiries-management.component';
import { QuotationsManagementComponent } from './features/quotations/quotations-management.component';
import { BookingsManagementComponent } from './features/bookings/bookings-management.component';
import { JobsManagementComponent } from './features/jobs/jobs-management.component';
import { SmartDispatchComponent } from './features/dispatch/smart-dispatch.component';
import { ComplaintsManagementComponent } from './features/complaints/complaints-management.component';
import { WarrantyAmcComponent } from './features/warranty-amc/warranty-amc.component';
import { InvoicesComponent } from './features/invoices/invoices.component';
import { AttendanceComponent } from './features/attendance/attendance.component';
import { ExpensesComponent } from './features/expenses/expenses.component';
import { SettingsComponent } from './features/settings/settings.component';
import { AuditLogsComponent } from './features/audit-logs/audit-logs.component';
import { UserManagementComponent } from './features/user-management/user-management.component';
import { ReportsComponent } from './features/reports/reports.component';
import { NotificationsComponent } from './features/notifications/notifications.component';
import { GenericModuleComponent } from './shared/components/generic-module/generic-module.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'auth/login', component: LoginComponent },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      // 1. Overview
      { path: 'dashboard', component: DashboardComponent },
      { path: 'profile', component: AdminProfileComponent },

      // 2. Customer & Operations
      { path: 'customers', component: CustomerListComponent },
      { path: 'customers/:id', component: CustomerProfileComponent },
      { path: 'plumbers', component: PlumberListComponent },
      { path: 'plumbers/:id', component: PlumberProfileComponent },
      { path: 'supervisors', component: SupervisorsManagementComponent },
      { path: 'enquiries', component: EnquiriesManagementComponent },
      { path: 'services', component: ServicesManagementComponent },
      { path: 'quotations', component: QuotationsManagementComponent },
      { path: 'bookings', component: BookingsManagementComponent },
      { path: 'jobs', component: JobsManagementComponent },
      { path: 'dispatch', component: SmartDispatchComponent },
      { path: 'location-tracking', component: LocationTrackingComponent },

      // 3. Inventory & Supply
      { path: 'inventory', component: InventoryManagementComponent },
      { path: 'suppliers', component: SuppliersManagementComponent },
      { path: 'material-requests', component: MaterialRequestsManagementComponent },

      // 4. Finance
      { path: 'payments', component: PaymentsManagementComponent },
      { path: 'invoices', component: InvoicesComponent },
      { path: 'payouts', component: PaymentsManagementComponent },
      { path: 'payroll', component: SupervisorPayrollManagementComponent },
      { path: 'expenses', component: ExpensesComponent },

      // 5. Quality & Support
      { path: 'inspections', component: GenericModuleComponent, data: { title: 'Supervisor QA Inspections', icon: '🔍', type: 'inspections', description: 'Field quality audits, acoustic test results, and rework mandates.' } },
      { path: 'complaints', component: ComplaintsManagementComponent },
      { path: 'warranty-amc', component: WarrantyAmcComponent },
      { path: 'attendance', component: AttendanceComponent },

      // 6. System
      { path: 'notifications', component: NotificationsComponent },
      { path: 'reports', component: ReportsComponent },
      { path: 'user-management', component: UserManagementComponent },
      { path: 'audit-logs', component: AuditLogsComponent },
      { path: 'settings', component: SettingsComponent },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
