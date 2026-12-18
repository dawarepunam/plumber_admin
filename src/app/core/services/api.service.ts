import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Customer, Plumber, DashboardSummary, Enquiry, Material } from '../models';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  // Dashboard
  getDashboardSummary(params?: { range?: string; startDate?: string; endDate?: string }): Observable<DashboardSummary> {
    let httpParams = new HttpParams();
    if (params?.range) httpParams = httpParams.set('range', params.range);
    if (params?.startDate) httpParams = httpParams.set('startDate', params.startDate);
    if (params?.endDate) httpParams = httpParams.set('endDate', params.endDate);
    return this.http.get<DashboardSummary>(`${this.baseUrl}/dashboard/summary`, { params: httpParams });
  }

  // Global Search
  globalSearch(query: string): Observable<any> {
    const params = new HttpParams().set('q', query);
    return this.http.get<any>(`${this.baseUrl}/dashboard/search`, { params });
  }

  // Notifications
  getNotifications(): Observable<{ list: any[]; unreadCount: number }> {
    return this.http.get<{ list: any[]; unreadCount: number }>(`${this.baseUrl}/dashboard/notifications`);
  }

  markNotificationRead(id: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/dashboard/notifications/${id}/read`, {});
  }

  markAllNotificationsRead(): Observable<any> {
    return this.http.patch(`${this.baseUrl}/dashboard/notifications/mark-all-read`, {});
  }

  getOperationsNotifications(recipient: string = 'ALL'): Observable<{ items: any[]; unreadCount: number }> {
    const params = new HttpParams().set('recipient', recipient);
    return this.http.get<{ items: any[]; unreadCount: number }>(`${this.baseUrl}/operations/notifications`, { params });
  }

  markOperationsNotificationRead(id: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/operations/notifications/${id}/read`, {});
  }

  markAllOperationsNotificationsRead(recipient: string = 'ALL'): Observable<any> {
    return this.http.patch(`${this.baseUrl}/operations/notifications/read-all`, { recipient });
  }

  // Admin Profile
  getAdminProfile(email?: string): Observable<any> {
    let params = new HttpParams();
    if (email) params = params.set('email', email);
    return this.http.get<any>(`${this.baseUrl}/dashboard/profile`, { params });
  }

  updateAdminProfile(data: any): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/dashboard/profile`, data);
  }

  changeAdminPassword(data: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/dashboard/profile/change-password`, data);
  }

  // Customers
  getCustomers(params?: {
    search?: string;
    status?: string;
    city?: string;
    area?: string;
    dateFilter?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }): Observable<{ items: Customer[]; total: number; page: number; limit: number; totalPages: number }> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.city) httpParams = httpParams.set('city', params.city);
    if (params?.area) httpParams = httpParams.set('area', params.area);
    if (params?.dateFilter) httpParams = httpParams.set('dateFilter', params.dateFilter);
    if (params?.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (params?.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.limit) httpParams = httpParams.set('limit', params.limit.toString());
    return this.http.get<{ items: Customer[]; total: number; page: number; limit: number; totalPages: number }>(`${this.baseUrl}/customers`, { params: httpParams });
  }

  getCustomerSummaryStats(): Observable<{ totalCustomers: number; activeCustomers: number; newCustomersToday: number }> {
    return this.http.get<{ totalCustomers: number; activeCustomers: number; newCustomersToday: number }>(`${this.baseUrl}/customers/summary-stats`);
  }

  getCustomerById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/customers/${id}`);
  }

  createCustomer(data: any): Observable<Customer> {
    return this.http.post<Customer>(`${this.baseUrl}/customers`, data);
  }

  updateCustomer(id: string, data: any): Observable<Customer> {
    return this.http.put<Customer>(`${this.baseUrl}/customers/${id}`, data);
  }

  updateCustomerStatus(id: string, body: { status?: string; isBlacklisted?: boolean; isVip?: boolean }): Observable<any> {
    return this.http.patch(`${this.baseUrl}/customers/${id}/status`, body);
  }

  toggleCustomerBlacklist(id: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/customers/${id}/toggle-blacklist`, {});
  }

  updateCustomerNotes(id: string, notes: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/customers/${id}/notes`, { notes });
  }

  // Plumbers
  getPlumbers(params?: {
    search?: string;
    availability?: string;
    verificationStatus?: string;
    accountStatus?: string;
    serviceArea?: string;
    skill?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Observable<Plumber[]> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.availability && params.availability !== 'ALL') httpParams = httpParams.set('availability', params.availability);
    if (params?.verificationStatus && params.verificationStatus !== 'ALL') httpParams = httpParams.set('verificationStatus', params.verificationStatus);
    if (params?.accountStatus && params.accountStatus !== 'ALL') httpParams = httpParams.set('accountStatus', params.accountStatus);
    if (params?.serviceArea && params.serviceArea !== 'ALL') httpParams = httpParams.set('serviceArea', params.serviceArea);
    if (params?.skill && params.skill !== 'ALL') httpParams = httpParams.set('skill', params.skill);
    if (params?.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (params?.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);
    return this.http.get<Plumber[]>(`${this.baseUrl}/plumbers`, { params: httpParams });
  }

  getPlumbersPaginated(params?: {
    search?: string;
    availability?: string;
    verificationStatus?: string;
    accountStatus?: string;
    serviceArea?: string;
    skill?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }): Observable<any> {
    let httpParams = new HttpParams().set('paginated', 'true');
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.availability && params.availability !== 'ALL') httpParams = httpParams.set('availability', params.availability);
    if (params?.verificationStatus && params.verificationStatus !== 'ALL') httpParams = httpParams.set('verificationStatus', params.verificationStatus);
    if (params?.accountStatus && params.accountStatus !== 'ALL') httpParams = httpParams.set('accountStatus', params.accountStatus);
    if (params?.serviceArea && params.serviceArea !== 'ALL') httpParams = httpParams.set('serviceArea', params.serviceArea);
    if (params?.skill && params.skill !== 'ALL') httpParams = httpParams.set('skill', params.skill);
    if (params?.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
    if (params?.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.limit) httpParams = httpParams.set('limit', String(params.limit));
    return this.http.get<any>(`${this.baseUrl}/plumbers`, { params: httpParams });
  }

  getPlumberById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/plumbers/${id}`);
  }

  getPlumberPerformance(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/plumbers/${id}/performance`);
  }

  getPlumberDocuments(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/plumbers/${id}/documents`);
  }

  getPlumberSensitiveInfo(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/plumbers/${id}/sensitive-info`);
  }

  getPlumberAuthorizedLocation(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/plumbers/${id}/location`);
  }

  updatePlumberVerification(
    id: string,
    payload: string | { status: string; reason?: string; requestedDocuments?: string[] },
  ): Observable<any> {
    const body = typeof payload === 'string' ? { status: payload } : payload;
    return this.http.patch(`${this.baseUrl}/plumbers/${id}/verification`, body);
  }

  verifyPlumberDocument(plumberId: string, docId: string, verified: boolean, remarks?: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/plumbers/${plumberId}/documents/${docId}/verify`, { verified, remarks });
  }

  updatePlumberAccountStatus(id: string, status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE', reason?: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/plumbers/${id}/account-status`, { status, reason });
  }

  updatePlumberBlacklist(id: string, isBlacklisted: boolean, reason?: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/plumbers/${id}/blacklist`, { isBlacklisted, reason });
  }

  updatePlumberNotes(id: string, internalNotes: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/plumbers/${id}/notes`, { internalNotes });
  }

  processPlumberDailyPayout(id: string, bankAccountMask?: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/plumbers/${id}/payouts/process-daily`, { bankAccountMask });
  }

  // Enquiries
  getEnquiries(params?: { status?: string; priority?: string; search?: string }): Observable<any[]> {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.priority) httpParams = httpParams.set('priority', params.priority);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    return this.http.get<any[]>(`${this.baseUrl}/enquiries`, { params: httpParams });
  }

  getEnquiryById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/enquiries/${id}`);
  }

  createCustomerRequest(data: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/enquiries/request`, data);
  }

  updateEnquiryStatus(id: string, status: string, internalNote?: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/enquiries/${id}/status`, { status, internalNote });
  }

  convertEnquiryToBooking(id: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/enquiries/${id}/convert`, {});
  }

  // Quotations
  getQuotations(params?: { status?: string; search?: string }): Observable<any[]> {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    return this.http.get<any[]>(`${this.baseUrl}/quotations`, { params: httpParams });
  }

  getQuotationById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/quotations/${id}`);
  }

  createQuotation(data: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/quotations`, data);
  }

  sendQuotation(id: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/quotations/${id}/send`, {});
  }

  approveQuotation(id: string, customerId: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/quotations/${id}/approve`, { customerId });
  }

  requestQuotationChanges(id: string, notes: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/quotations/${id}/request-changes`, { notes });
  }

  reviseQuotation(id: string, data: any): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/quotations/${id}/revise`, data);
  }

  // Bookings
  getBookings(params?: { status?: string; search?: string; dateFilter?: string }): Observable<any[]> {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.dateFilter) httpParams = httpParams.set('dateFilter', params.dateFilter);
    return this.http.get<any[]>(`${this.baseUrl}/bookings`, { params: httpParams });
  }

  getBookingById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/bookings/${id}`);
  }

  createBooking(data: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/bookings`, data);
  }

  // Jobs & Work Orders
  getJobs(params?: { status?: string; plumberId?: string; search?: string }): Observable<any[]> {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.plumberId) httpParams = httpParams.set('plumberId', params.plumberId);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    return this.http.get<any[]>(`${this.baseUrl}/jobs`, { params: httpParams });
  }

  getJobById(id: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/jobs/${id}`);
  }

  getDispatchQueue(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/jobs/dispatch/queue`);
  }

  getDispatchCandidates(
    jobId: string,
    params?: {
      search?: string;
      maxDistanceKm?: number | null;
      onlyAvailable?: boolean;
      onlyVerified?: boolean;
      skill?: string;
      serviceArea?: string;
    },
  ): Observable<any> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.maxDistanceKm !== null && params?.maxDistanceKm !== undefined) {
      httpParams = httpParams.set('maxDistanceKm', String(params.maxDistanceKm));
    }
    if (params?.onlyAvailable) httpParams = httpParams.set('onlyAvailable', 'true');
    if (params?.onlyVerified) httpParams = httpParams.set('onlyVerified', 'true');
    if (params?.skill) httpParams = httpParams.set('skill', params.skill);
    if (params?.serviceArea) httpParams = httpParams.set('serviceArea', params.serviceArea);
    return this.http.get<any>(`${this.baseUrl}/jobs/${jobId}/dispatch-candidates`, { params: httpParams });
  }

  assignJobPlumber(
    id: string,
    plumberId: string,
    instructions?: string,
    materials?: Array<{ materialId: string; quantity: number }>,
    agreedAmount?: number,
    dispatchMode?: 'SMART_DISPATCH' | 'MANUAL',
  ): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${id}/assign`, {
      plumberId,
      instructions,
      materials,
      agreedAmount,
      ...(dispatchMode ? { dispatchMode } : {}),
    });
  }

  releasePlumberPayout(jobId: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/release-plumber-payout`, {});
  }

  respondToJob(id: string, plumberId: string, accepted: boolean, rejectionReason?: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${id}/plumber-response`, { plumberId, accepted, rejectionReason });
  }

  updateJobProgress(id: string, data: any): Observable<any> {
    return this.http.patch(`${this.baseUrl}/jobs/${id}/progress`, data);
  }

  recordPlumberGpsLocation(data: { plumberId: string; latitude: number; longitude: number; jobId?: string; speed?: number; heading?: number }): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/gps-location`, data);
  }

  requestJobMaterials(id: string, data: { plumberId: string; items: Array<{ materialId: string; quantity: number }>; reason?: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${id}/materials-request`, data);
  }

  requestSupervisorVisit(jobId: string, data: { supervisorName?: string; message?: string; proposedSlot?: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/supervisor-visit-request`, data);
  }

  submitJobInspection(jobId: string, data: { supervisorId: string; status: 'PASS' | 'FAIL' | 'REWORK_REQUIRED'; remarks?: string; scorePercent?: number }): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/inspect`, data);
  }

  // Inventory
  getInventoryMaterials(): Observable<Material[]> {
    return this.http.get<Material[]>(`${this.baseUrl}/inventory/materials`);
  }

  createInventoryMaterial(data: {
    name: string;
    category?: string;
    unit?: string;
    physicalStock?: number;
    purchasePrice?: number;
    sellingPrice?: number;
    minStockAlert?: number;
    locationBin?: string;
  }): Observable<Material> {
    return this.http.post<Material>(`${this.baseUrl}/inventory/materials`, data);
  }

  adjustInventoryStock(
    materialId: string,
    data: { type: 'PURCHASE_RECEIPT' | 'ADJUSTMENT' | 'WRITE_OFF'; quantityDelta: number; notes?: string },
  ): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/inventory/materials/${materialId}/adjust-stock`, data);
  }

  // Complaints & Grievances
  respondToComplaint(id: string, data: { status: 'OPEN' | 'UNDER_INVESTIGATION' | 'RESOLVED' | 'CLOSED'; resolutionNotes: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/operations/complaints/${id}/respond`, data);
  }

  reviewMaterialRequest(id: string, action: 'APPROVE' | 'REJECT', notes?: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/operations/material-requests/${id}/review`, { action, notes });
  }

  // --- Extended Workflow Services: Photos, Stock Return, Leaves, Inspection & Warranties ---
  uploadJobPhotos(jobId: string, data: { category: 'BEFORE' | 'DURING' | 'AFTER'; photoUrls: string[]; notes?: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/photos`, data);
  }

  acknowledgeMaterialReceipt(jobId: string, plumberId: string, materialRequestId: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/materials/acknowledge`, { plumberId, materialRequestId });
  }

  returnJobMaterials(jobId: string, plumberId: string, items: Array<{ materialId: string; quantity: number }>, reason?: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/materials/return`, { plumberId, items, reason });
  }

  getPlumberLeaves(plumberId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/plumbers/${plumberId}/leaves`);
  }

  reviewPlumberLeave(leaveId: string, status: 'APPROVED' | 'REJECTED', remarks?: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/plumbers/leaves/${leaveId}/review`, { status, remarks });
  }

  submitSupervisorInspection(jobId: string, data: { supervisorId: string; status: 'PASS' | 'FAIL' | 'REWORK_REQUIRED'; remarks?: string; scorePercent?: number; photos?: string[] }): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/inspect`, data);
  }

  customerConfirmJob(jobId: string, data: { customerId: string; signature?: string; rating?: number; feedback?: string }): Observable<any> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/customer-confirm`, data);
  }

  getCustomerWarranties(customerId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/customers/${customerId}/warranties`);
  }

  // ==========================================
  // ENTERPRISE OPERATIONS MODULE APIS
  // ==========================================
  getSupervisors(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/supervisors`);
  }

  createSupervisor(data: {
    firstName: string;
    lastName?: string;
    email: string;
    phone: string;
    password?: string;
    department?: string;
    assignedArea?: string;
    monthlySalary?: number;
  }): Observable<any> {
    return this.http.post(`${this.baseUrl}/operations/supervisors`, data);
  }

  assignPlumbersToSupervisor(supervisorId: string, plumberIds: string[]): Observable<any> {
    return this.http.patch(`${this.baseUrl}/operations/supervisors/${supervisorId}/assign-plumbers`, { plumberIds });
  }

  getServicesCatalog(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/services`);
  }

  getServiceCategories(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/categories`);
  }

  createServiceCategory(data: { name: string; description?: string; code?: string; icon?: string }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/categories`, data);
  }

  createService(data: {
    name: string;
    description: string;
    categoryId: string;
    basePrice: number;
    code?: string;
    estimatedMinutes?: number;
    imageUrl?: string;
    isActive?: boolean;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/services`, data);
  }

  updateService(id: string, data: any): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/operations/services/${id}`, data);
  }

  togglePublishService(id: string, isPublished: boolean): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/operations/services/${id}/publish`, { isPublished });
  }

  getSuppliers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/suppliers`);
  }

  createSupplier(data: {
    companyName: string;
    contactPerson: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    taxNumber?: string;
    paymentTerms?: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/suppliers`, data);
  }

  createPurchaseOrder(data: {
    supplierId: string;
    items: Array<{ materialId: string; quantityOrdered: number; unitPrice: number }>;
    notes?: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/purchase-orders`, data);
  }

  receivePurchaseOrder(
    poId: string,
    data: { items: Array<{ materialId: string; quantityReceived: number }>; remarks?: string },
  ): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/purchase-orders/${poId}/receive`, data);
  }

  getMaterialRequests(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/material-requests`);
  }

  getInvoices(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/invoices`);
  }

  getPayments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/payments`);
  }

  getRefunds(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/refunds`);
  }

  createRefund(paymentId: string, data: { amount: number; reason: string }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/payments/${paymentId}/refund`, data);
  }

  getExpenses(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/expenses`);
  }

  createExpense(data: { category: string; amount: number; description: string; expenseDate?: string; receiptUrl?: string }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/expenses`, data);
  }

  updateExpense(id: string, data: { category?: string; amount?: number; description?: string; expenseDate?: string; receiptUrl?: string }): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/operations/expenses/${id}`, data);
  }

  deleteExpense(id: string): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/operations/expenses/${id}`);
  }

  getInspections(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/inspections`);
  }

  getComplaints(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/complaints`);
  }

  getWarrantyContracts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/warranties`);
  }

  getAttendances(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/attendances`);
  }

  getAuditLogs(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/audit-logs`);
  }

  getSystemSettings(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/settings`);
  }

  updateSystemSettings(payload: Record<string, any>): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/operations/settings`, payload);
  }

  getSystemUsers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/users`);
  }

  createSystemUser(data: { firstName: string; lastName: string; email: string; phone?: string; password: string; role: string }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/users`, data);
  }

  updateSystemUserStatus(id: string, status: string): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/operations/users/${id}/status`, { status });
  }

  updateSystemUserRole(id: string, role: string): Observable<any> {
    return this.http.patch<any>(`${this.baseUrl}/operations/users/${id}/role`, { role });
  }

  getDailyPayouts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/payouts`);
  }

  // --- JOB EARNINGS, 50/50 MILESTONES & SUPERVISOR PAYROLL ---

  configureJobEarning(jobId: string, agreedAmount: number, firstPercent: number = 50, secondPercent: number = 50): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/jobs/${jobId}/earning-config`, { agreedAmount, firstPercent, secondPercent });
  }

  adjustJobEarning(jobId: string, payload: { adminUserId: string; adjustmentAmount: number; reason: string }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/jobs/${jobId}/earning-adjustment`, payload);
  }

  setSupervisorSalary(supervisorId: string, monthlySalary: number): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/supervisors/${supervisorId}/salary`, { monthlySalary });
  }

  calculateSupervisorMonthlyPayroll(supervisorId: string, payload: { payrollMonth: string; bonus?: number; deductions?: number; remarks?: string }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/supervisors/${supervisorId}/calculate-payroll`, payload);
  }

  approveSupervisorPayroll(payrollId: string, adminUserId?: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/payroll/${payrollId}/approve`, { adminUserId });
  }

  processSupervisorSalaryPayout(payrollId: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/operations/payroll/${payrollId}/process-payout`, {});
  }

  getSupervisorPayrolls(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/operations/payroll`);
  }

  getSupervisorPayslip(payrollId: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/operations/payroll/${payrollId}/payslip`);
  }

  getFinanceAndEarningsSummary(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/operations/finance/summary`);
  }

}
