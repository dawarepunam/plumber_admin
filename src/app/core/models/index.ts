export interface User {
  id: string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  role: string;
  avatarUrl?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface Customer {
  id: string;
  customerId: string;
  fullName: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  avatarUrl?: string;
  city: string;
  area: string;
  status: string;
  isBlacklisted: boolean;
  internalNotes?: string;
  createdAt?: string;
  updatedAt?: string;
  addresses?: CustomerAddress[];
  _count?: {
    bookings: number;
    enquiries: number;
    complaints: number;
  };
  enquiries?: any[];
  bookings?: any[];
  quotations?: any[];
  invoices?: any[];
  payments?: any[];
  complaints?: any[];
  warranties?: any[];
}

export interface CustomerAddress {
  id: string;
  title: string;
  addressLine: string;
  area: string;
  city: string;
  pinCode: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
  isDefault: boolean;
}

export interface Plumber {
  id: string;
  plumberId: string;
  fullName: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  avatarUrl?: string;
  skills: string[];
  serviceAreas: string[];
  experienceYears: number;
  availability: 'AVAILABLE' | 'ON_JOB' | 'ON_LEAVE' | 'OFFLINE';
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'DOCUMENT_REQUESTED';
  isBlacklisted?: boolean;
  hourlyRate: number;
  rating: number;
  internalNotes?: string;
  currentLatitude?: number;
  currentLongitude?: number;
  locationUpdatedAt?: string;
  documents?: any[];
  jobs?: any[];
  attendances?: any[];
  materialRequests?: any[];
  complaints?: any[];
  earnings?: any;
  ratings?: any[];
  _count?: {
    jobs: number;
    complaints: number;
  };
}

export interface Enquiry {
  id: string;
  enquiryNumber: string;
  customerName: string;
  customerPhoto?: string;
  phone: string;
  serviceName: string;
  locationArea: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'EMERGENCY';
  status: string;
  timeString?: string;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
}

export interface Material {
  id: string;
  itemCode: string;
  name?: string;
  material?: string;
  category?: string;
  unit?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  physicalStock?: number;
  stock?: number;
  reservedStock?: number;
  availableStock?: number;
  minStockAlert?: number;
  minLevel?: number;
  status?: string;
  locationBin?: string;
}

export interface DashboardSummary {
  systemStatus: {
    online: boolean;
    dbConnected: boolean;
    apiResponseMs: number;
    activeTime: string;
    serverDate?: string;
  };
  todayBusinessStats: {
    todayBookings: number;
    todayNewPlumbers: number;
    todayNewCustomers: number;
    todayEnquiries: number;
    todayCompletedJobs: number;
    todayCancelledBookings: number;
  };
  liveOperations: {
    activeJobs: number;
  };
  periodPerformance: {
    dateRange: {
      preset: string;
      startDate: string;
      endDate: string;
      label: string;
    };
    kpis: {
      totalBookings: number;
      revenue: number;
      completedJobs: number;
      conversionRate: number;
      enquiries: number;
      newCustomers: number;
      newPlumbers: number;
    };
    comparison: {
      totalBookings: string;
      revenue: string;
      completedJobs: string;
      conversionRate: string;
    };
    trends: {
      revenue: { label: string; value: number }[];
      bookings: { label: string; value: number }[];
      completedJobs: { label: string; value: number }[];
    };
  };
  financialKpis: {
    totalRevenue: number;
    totalRevenueGrowth: string;
    todayRevenue: number;
    todayRevenueGrowth: string;
    monthlyRevenue: number;
    pendingPayments: number;
    totalExpenses: number;
    totalRefunds: number;
    outstandingAmount: number;
  };
  todayEnquiries: Enquiry[];
  todayPlumberRegistrations: any[];
  periodEnquiries: Enquiry[];
  periodPlumberRegistrations: any[];
  liveTracking: {
    activeCount: number;
    selectedPlumber: {
      id: string;
      jobNumber: string;
      name: string;
      status: string;
      locationText: string;
      updatedAgo: string;
      photo?: string;
    } | null;
    plumberPins: any[];
  };
  inventoryAlerts: any[];
  pendingActions: {
    plumberApprovals: number;
    pendingQuotations: number;
    materialRequests: number;
    complaints: number;
    inspections: number;
  };
  recentActivities: { id: string; title: string; time: string; type: string }[];
  notifications: { id: string; title: string; message?: string; time: string; type: string; isRead?: boolean; linkUrl?: string }[];
  unreadNotificationsCount?: number;
}
