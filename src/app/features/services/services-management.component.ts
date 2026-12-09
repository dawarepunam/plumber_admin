import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-services-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="services-page">
      <div class="header-card">
        <div class="header-left">
          <div class="icon-box">🛠️</div>
          <div>
            <h1>Services Catalog & Rate Cards</h1>
            <p>Manage plumbing repair services, standardized hourly rates, and categories synced live with Customer App.</p>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn btn-outline" (click)="loadCategoriesAndServices()">🔄 Refresh</button>
          <button class="btn btn-secondary" (click)="openCategoryModal()">📁 Manage Categories</button>
          <button class="btn btn-primary" (click)="openAddModal()">+ Add New Service</button>
        </div>
      </div>

      <!-- KPI Grid -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="label">TOTAL SERVICES</span>
          <span class="val">{{ services().length }}</span>
          <span class="sub">Active in PostgreSQL</span>
        </div>
        <div class="kpi-card">
          <span class="label">PRIMARY CATEGORIES</span>
          <span class="val text-primary">{{ categories().length }}</span>
          <span class="sub">Basic, Repair, Installation, etc.</span>
        </div>
        <div class="kpi-card">
          <span class="label">AVG. REPAIR DURATION</span>
          <span class="val text-success">45 Mins</span>
          <span class="sub">Standard SLA Time</span>
        </div>
        <div class="kpi-card">
          <span class="label">STARTING BASE RATE</span>
          <span class="val text-warning">₹{{ getMinRate() }}</span>
          <span class="sub">Lowest Visit Charge</span>
        </div>
      </div>

      <!-- Category Filter Tabs -->
      <div class="category-tabs-row">
        <button
          class="cat-tab-btn"
          [class.active]="selectedCategoryFilter === 'ALL'"
          (click)="setCategoryFilter('ALL')"
        >
          All Services ({{ services().length }})
        </button>
        @for (cat of categories(); track cat.id) {
          <button
            class="cat-tab-btn"
            [class.active]="selectedCategoryFilter === cat.id"
            (click)="setCategoryFilter(cat.id)"
          >
            {{ cat.icon || '📁' }} {{ cat.name }} ({{ getServiceCountForCategory(cat.id) }})
          </button>
        }
      </div>

      <!-- Search & Filter Card -->
      <div class="filter-card">
        <div class="search-box">
          <span>🔍</span>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            (ngModelChange)="applyFilter()"
            placeholder="Search services by code, title, description or category..."
          />
        </div>
      </div>

      <!-- Data Table -->
      <div class="table-card">
        @if (isLoading()) {
          <div class="loading-box">
            <div class="spinner"></div>
            <p>Loading live services from PostgreSQL...</p>
          </div>
        } @else if (filteredServices().length === 0) {
          <div class="empty-box">
            <p>No services found matching current filter or search criteria.</p>
            <button class="btn btn-primary" style="margin-top: 12px;" (click)="openAddModal()">+ Add Your First Service</button>
          </div>
        } @else {
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>IMAGE</th>
                  <th>SERVICE CODE</th>
                  <th>SERVICE NAME & DESCRIPTION</th>
                  <th>CATEGORY</th>
                  <th>BASE PRICE</th>
                  <th>EST. DURATION</th>
                  <th>VISIBILITY</th>
                  <th style="text-align: right;">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                @for (srv of filteredServices(); track srv.id) {
                  <tr>
                    <td>
                      @if (srv.imageUrl) {
                        <img [src]="srv.imageUrl" alt="service image" class="table-srv-img" />
                      } @else {
                        <div class="table-srv-placeholder">🔧</div>
                      }
                    </td>
                    <td><code>{{ srv.code }}</code></td>
                    <td>
                      <strong>{{ srv.name }}</strong>
                      <div class="desc-text">{{ srv.description }}</div>
                    </td>
                    <td><span class="badge-cat">{{ srv.category?.name || 'Basic Plumbing' }}</span></td>
                    <td><strong class="text-price">₹{{ srv.basePrice }}</strong></td>
                    <td>{{ srv.estimatedMinutes || 45 }} Mins</td>
                    <td>
                      <button
                        class="status-toggle-btn"
                        [class.status-published]="srv.isActive !== false"
                        [class.status-hidden]="srv.isActive === false"
                        (click)="togglePublish(srv)"
                      >
                        {{ srv.isActive !== false ? '✓ In Customer App' : '○ Hidden' }}
                      </button>
                    </td>
                    <td style="text-align: right;">
                      <button class="action-btn" (click)="openEditModal(srv)">✏️ Edit</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- MODAL 1: ADD / EDIT SERVICE MODAL -->
      @if (showServiceModal) {
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-header">
              <h3>{{ isEditMode ? 'Edit Plumbing Service 🛠️' : 'Add New Plumbing Service ➕' }}</h3>
              <button class="close-x" (click)="closeServiceModal()">✕</button>
            </div>

            <form (ngSubmit)="saveService()">
              <div class="form-grid">
                <div class="form-group full-width">
                  <label>SERVICE CATEGORY / TYPE *</label>
                  <select [(ngModel)]="serviceForm.categoryId" name="categoryId" required (change)="onCategoryChange()">
                    <option value="" disabled selected>Select Category Type (Basic, Repair, Installation...)</option>
                    @for (cat of categories(); track cat.id) {
                      <option [value]="cat.id">
                        {{ cat.name.includes('Basic') ? '🚰 ' : cat.name.includes('Repair') ? '🔧 ' : cat.name.includes('Installation') ? '⚡ ' : '📁 ' }}
                        {{ cat.name }} ({{ cat.code }})
                      </option>
                    }
                  </select>
                  <small style="color: #64748B; font-size: 11px; margin-top: 4px; display: block;">
                    💡 Selecting a category auto-recommends typical presets, pricing and standard inclusions.
                  </small>
                </div>

                <div class="form-group">
                  <label>SERVICE CODE (UNIQUE) *</label>
                  <input
                    type="text"
                    [(ngModel)]="serviceForm.code"
                    name="code"
                    placeholder="e.g., PIPE_LEAK_EXP"
                  />
                </div>

                <div class="form-group">
                  <label>SERVICE NAME *</label>
                  <input
                    type="text"
                    [(ngModel)]="serviceForm.name"
                    name="name"
                    required
                    placeholder="e.g., Concealed Pipe Leak Detection"
                  />
                </div>

                <div class="form-group">
                  <label>BASE PRICE / ESTIMATE (₹) *</label>
                  <input
                    type="number"
                    [(ngModel)]="serviceForm.basePrice"
                    name="basePrice"
                    required
                    placeholder="e.g., 499"
                  />
                </div>

                <div class="form-group">
                  <label>ESTIMATED DURATION (MINUTES)</label>
                  <input
                    type="number"
                    [(ngModel)]="serviceForm.estimatedMinutes"
                    name="estimatedMinutes"
                    placeholder="e.g., 45"
                  />
                </div>

                <div class="form-group full-width">
                  <label>SERVICE PHOTO / IMAGE (SELECT FILE DIRECTLY OR PICK GALLERY PRESET)</label>
                  
                  <!-- File Upload Input (Direct Local File Picker) -->
                  <div class="file-upload-box">
                    <input
                      type="file"
                      id="serviceImageFile"
                      accept="image/*"
                      (change)="onFileSelected($event)"
                      style="display: none;"
                    />
                    <label for="serviceImageFile" class="file-picker-btn">
                      📁 Choose Image from Computer / Gallery
                    </label>
                    <span class="file-name-hint">{{ selectedFileName || 'Or click one of the quick image cards below' }}</span>
                  </div>

                  <!-- Direct Visual Clickable Image Cards -->
                  <div class="visual-image-selector">
                    @for (img of galleryImages; track img.title) {
                      <div
                        class="gallery-card"
                        [class.selected]="serviceForm.imageUrl === img.url"
                        (click)="serviceForm.imageUrl = img.url; selectedFileName = img.title"
                      >
                        <img [src]="img.url" [alt]="img.title" />
                        <span class="gallery-card-label">{{ img.title }}</span>
                      </div>
                    }
                  </div>

                  <!-- Preview of Selected Image -->
                  @if (serviceForm.imageUrl) {
                    <div class="selected-preview-card">
                      <img [src]="serviceForm.imageUrl" alt="Preview" />
                      <div class="preview-info">
                        <span class="badge-active">Selected Image ✓</span>
                        <button type="button" class="remove-img-btn" (click)="serviceForm.imageUrl = ''; selectedFileName = ''">Remove Image</button>
                      </div>
                    </div>
                  }
                </div>

                <div class="form-group full-width">
                  <label>DESCRIPTION & INCLUSIONS (USED IN CUSTOMER QUOTATION) *</label>
                  <textarea
                    [(ngModel)]="serviceForm.description"
                    name="description"
                    rows="3"
                    required
                    placeholder="Detailed explanation of work, digital diagnostic testing, parts warranty and technician scope..."
                  ></textarea>
                </div>
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-outline" (click)="closeServiceModal()">Cancel</button>
                <button type="submit" class="btn btn-primary" [disabled]="isSubmitting">
                  {{ isSubmitting ? 'Saving to Database...' : (isEditMode ? 'Update Service' : 'Save & Publish to Customer App') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- MODAL 2: MANAGE CATEGORIES MODAL -->
      @if (showCategoryModal) {
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-header">
              <h3>Service Categories 📁</h3>
              <button class="close-x" (click)="showCategoryModal = false">✕</button>
            </div>

            <!-- Existing Categories List -->
            <div style="margin-bottom: 20px;">
              <label style="font-size: 11px; font-weight: 800; color: #475569;">EXISTING CATEGORIES:</label>
              <div class="cats-list">
                @for (c of categories(); track c.id) {
                  <div class="cat-pill-item">
                    <span class="cat-name">{{ c.icon || '📁' }} {{ c.name }}</span>
                    <span class="cat-code">({{ c.code }})</span>
                  </div>
                }
              </div>
            </div>

            <!-- Create New Category Form -->
            <form (ngSubmit)="saveCategory()">
              <div class="form-grid">
                <div class="form-group full-width">
                  <label>CREATE NEW CATEGORY NAME *</label>
                  <input
                    type="text"
                    [(ngModel)]="categoryForm.name"
                    name="catName"
                    required
                    placeholder="e.g., Installation & Fitting, Water Purifier RO..."
                  />
                </div>
                <div class="form-group full-width">
                  <label>CATEGORY ICON (SHOWN IN CUSTOMER APP)</label>
                  <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 4px;">
                    @for (ico of ['🚰', '🚿', '🚽', '🧼', '🕳️', '🛢️', '⚡', '💧', '🔧', '🏠']; track ico) {
                      <button
                        type="button"
                        (click)="categoryForm.icon = ico"
                        [style.background]="categoryForm.icon === ico ? '#0284C7' : '#F1F5F9'"
                        [style.color]="categoryForm.icon === ico ? '#FFFFFF' : '#0F172A'"
                        style="border: 1px solid #CBD5E1; border-radius: 8px; padding: 6px 10px; font-size: 16px; cursor: pointer;"
                      >
                        {{ ico }}
                      </button>
                    }
                  </div>
                </div>
                <div class="form-group full-width">
                  <label>CATEGORY DESCRIPTION (OPTIONAL)</label>
                  <input
                    type="text"
                    [(ngModel)]="categoryForm.description"
                    name="catDesc"
                    placeholder="Short description of this service category..."
                  />
                </div>
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-outline" (click)="showCategoryModal = false">Close</button>
                <button type="submit" class="btn btn-primary" [disabled]="isSubmitting">
                  + Create Category
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .services-page { padding: 24px; }
    .header-card {
      background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;
      padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .icon-box {
      width: 48px; height: 48px; background: #EFF6FF; border-radius: 10px;
      display: flex; align-items: center; justify-content: center; font-size: 24px;
    }
    .header-left h1 { font-size: 20px; font-weight: 800; color: #0F172A; margin: 0; }
    .header-left p { font-size: 13px; color: #64748B; margin: 4px 0 0; }
    .header-actions { display: flex; gap: 10px; }
    .btn {
      padding: 9px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer;
      border: 1px solid transparent; transition: all 0.2s;
    }
    .btn-primary { background: #0284C7; color: #FFFFFF; }
    .btn-primary:hover { background: #0369A1; }
    .btn-secondary { background: #EEF2F6; color: #1E293B; border-color: #CBD5E1; }
    .btn-secondary:hover { background: #E2E8F0; }
    .btn-outline { background: #FFFFFF; border-color: #CBD5E1; color: #334155; }
    .btn-outline:hover { background: #F8FAFC; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
    .kpi-card {
      background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;
      padding: 18px 20px; display: flex; flex-direction: column;
    }
    .kpi-card .label { font-size: 11px; font-weight: 800; color: #64748B; letter-spacing: 0.05em; }
    .kpi-card .val { font-size: 24px; font-weight: 900; color: #0F172A; margin: 6px 0; }
    .kpi-card .sub { font-size: 11px; color: #94A3B8; }
    .text-primary { color: #0284C7; }
    .text-success { color: #10B981; }
    .text-warning { color: #F59E0B; }
    .text-price { color: #0F172A; font-size: 14px; }

    /* Category Tab Filters */
    .category-tabs-row {
      display: flex; gap: 8px; overflow-x: auto; margin-bottom: 16px; padding-bottom: 4px;
    }
    .cat-tab-btn {
      background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 20px; padding: 7px 16px;
      font-size: 12px; font-weight: 700; color: #475569; cursor: pointer; white-space: nowrap;
    }
    .cat-tab-btn.active {
      background: #0284C7; border-color: #0284C7; color: #FFFFFF;
    }

    .filter-card {
      background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;
      padding: 12px 18px; display: flex; align-items: center; margin-bottom: 20px;
    }
    .search-box { display: flex; align-items: center; gap: 8px; flex: 1; max-width: 480px; }
    .search-box input {
      border: 1px solid #CBD5E1; border-radius: 6px; padding: 8px 12px; font-size: 13px; width: 100%; outline: none;
    }
    .table-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden; }
    .table-responsive { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th {
      background: #F8FAFC; padding: 14px 18px; font-size: 11px; font-weight: 800; color: #475569;
      border-bottom: 1px solid #E2E8F0;
    }
    td { padding: 14px 18px; font-size: 13px; color: #334155; border-bottom: 1px solid #F1F5F9; }
    .table-srv-img { width: 44px; height: 44px; border-radius: 8px; object-fit: cover; border: 1px solid #E2E8F0; }
    .table-srv-placeholder {
      width: 44px; height: 44px; border-radius: 8px; background: #F1F5F9;
      display: flex; align-items: center; justify-content: center; font-size: 20px;
    }
    code { background: #F1F5F9; padding: 2px 6px; border-radius: 4px; font-size: 11px; color: #0369A1; font-weight: bold; }
    .desc-text { color: #64748B; font-size: 11px; margin-top: 2px; max-width: 300px; line-height: 1.4; }
    .badge-cat { background: #EFF6FF; color: #1E40AF; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; }
    .status-toggle-btn {
      border: 1px solid; border-radius: 20px; padding: 4px 10px; font-size: 11px; font-weight: 700; cursor: pointer;
    }
    .status-published { background: #DCFCE7; color: #166534; border-color: #86EFAC; }
    .status-hidden { background: #F1F5F9; color: #64748B; border-color: #CBD5E1; }
    .action-btn {
      background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 6px; padding: 5px 12px;
      font-size: 12px; font-weight: 700; cursor: pointer; color: #0284C7;
    }
    .action-btn:hover { background: #E2E8F0; }
    .loading-box, .empty-box { padding: 50px; text-align: center; color: #64748B; }
    .spinner {
      width: 28px; height: 28px; border: 3px solid #E2E8F0; border-top-color: #0284C7;
      border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* Modal Styles */
    .modal-backdrop {
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(15, 23, 42, 0.6); display: flex; align-items: center; justify-content: center;
      z-index: 9999; padding: 20px;
    }
    .modal-card {
      background: #FFFFFF; border-radius: 16px; width: 100%; max-width: 620px; max-height: 90vh;
      overflow-y: auto; padding: 24px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2);
    }
    .modal-header {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;
      padding-bottom: 12px; border-bottom: 1px solid #E2E8F0;
    }
    .modal-header h3 { font-size: 18px; font-weight: 800; color: #0F172A; margin: 0; }
    .close-x { background: transparent; border: none; font-size: 18px; color: #64748B; cursor: pointer; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 20px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group.full-width { grid-column: span 2; }
    .form-group label { font-size: 11px; font-weight: 800; color: #475569; }
    .form-group input, .form-group select, .form-group textarea {
      border: 1px solid #CBD5E1; border-radius: 8px; padding: 9px 12px; font-size: 13px; color: #0F172A; outline: none;
    }
    .preset-images-row { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
    .preset-btn {
      background: #F1F5F9; border: 1px solid #CBD5E1; border-radius: 6px; padding: 3px 8px;
      font-size: 11px; font-weight: 600; cursor: pointer; color: #334155;
    }
    .preset-btn:hover { background: #E2E8F0; }

    /* Direct Image Selector Styles */
    .file-upload-box {
      display: flex; align-items: center; gap: 12px; margin-top: 4px; margin-bottom: 10px;
    }
    .file-picker-btn {
      background: #0284C7; color: #FFFFFF; font-weight: 700; font-size: 12px;
      padding: 8px 14px; border-radius: 8px; cursor: pointer; display: inline-block;
      transition: background 0.2s;
    }
    .file-picker-btn:hover { background: #0369A1; }
    .file-name-hint { font-size: 11px; color: #64748B; }

    .visual-image-selector {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 6px;
    }
    .gallery-card {
      border: 2px solid #E2E8F0; border-radius: 10px; overflow: hidden; cursor: pointer;
      text-align: center; background: #F8FAFC; transition: all 0.2s;
    }
    .gallery-card:hover { border-color: #38BDF8; transform: translateY(-2px); }
    .gallery-card.selected { border-color: #0284C7; background: #F0F9FF; box-shadow: 0 0 0 2px #0284C7; }
    .gallery-card img { width: 100%; height: 65px; object-fit: cover; }
    .gallery-card-label { font-size: 10px; font-weight: 700; color: #1E293B; padding: 4px 2px; display: block; }

    .selected-preview-card {
      margin-top: 10px; display: flex; align-items: center; gap: 12px; background: #F8FAFC;
      border: 1px solid #CBD5E1; padding: 8px; border-radius: 8px;
    }
    .selected-preview-card img { width: 80px; height: 60px; object-fit: cover; border-radius: 6px; }
    .preview-info { display: flex; flex-direction: column; gap: 4px; }
    .badge-active { color: #166534; font-size: 11px; font-weight: 800; }
    .remove-img-btn {
      background: transparent; border: none; color: #DC2626; font-size: 11px;
      font-weight: 700; cursor: pointer; text-align: left; padding: 0;
    }
    .remove-img-btn:hover { text-decoration: underline; }

    .modal-footer {
      display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid #E2E8F0;
      padding-top: 16px; margin-top: 10px;
    }
    .cats-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    .cat-pill-item {
      background: #F1F5F9; border: 1px solid #E2E8F0; border-radius: 6px; padding: 6px 12px;
      display: flex; gap: 6px; align-items: center; font-size: 12px;
    }
    .cat-name { font-weight: 700; color: #0F172A; }
    .cat-code { color: #64748B; font-size: 11px; }
  `]
})
export class ServicesManagementComponent implements OnInit {
  services = signal<any[]>([]);
  categories = signal<any[]>([]);
  filteredServices = signal<any[]>([]);
  isLoading = signal(false);
  isSubmitting = false;
  searchQuery = '';
  selectedCategoryFilter = 'ALL';

  // Modals
  showServiceModal = false;
  showCategoryModal = false;
  isEditMode = false;
  editingServiceId: string | null = null;

  serviceForm = {
    name: '',
    categoryId: '',
    code: '',
    basePrice: 499,
    estimatedMinutes: 45,
    imageUrl: '',
    description: '',
  };

  selectedFileName = '';

  galleryImages = [
    { title: '🚰 Tap & Mixer', url: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&q=80&w=400' },
    { title: '🚿 Shower & Bath', url: 'https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&q=80&w=400' },
    { title: '🔧 Pipe Splicing', url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&q=80&w=400' },
    { title: '🪠 Choked Drain', url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=400' },
  ];

  categoryForm = {
    name: '',
    description: '',
    icon: '🔧',
  };

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadCategoriesAndServices();
  }

  loadCategoriesAndServices(): void {
    this.isLoading.set(true);

    this.apiService.getServiceCategories().subscribe({
      next: (cats) => {
        this.categories.set(cats || []);
      },
      error: () => this.categories.set([]),
    });

    this.apiService.getServicesCatalog().subscribe({
      next: (data) => {
        this.services.set(data || []);
        this.applyFilter();
        this.isLoading.set(false);
      },
      error: () => {
        this.services.set([]);
        this.filteredServices.set([]);
        this.isLoading.set(false);
      }
    });
  }

  setCategoryFilter(catId: string): void {
    this.selectedCategoryFilter = catId;
    this.applyFilter();
  }

  applyFilter(): void {
    let list = this.services();

    if (this.selectedCategoryFilter !== 'ALL') {
      list = list.filter((s) => s.categoryId === this.selectedCategoryFilter);
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.code?.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q) ||
          s.category?.name?.toLowerCase().includes(q)
      );
    }

    this.filteredServices.set(list);
  }

  getServiceCountForCategory(catId: string): number {
    return this.services().filter((s) => s.categoryId === catId).length;
  }

  getMinRate(): number {
    if (this.services().length === 0) return 299;
    const prices = this.services().map((s) => Number(s.basePrice || 499));
    return Math.min(...prices);
  }

  openAddModal(): void {
    this.isEditMode = false;
    this.editingServiceId = null;
    this.selectedFileName = '';
    const defaultCat = this.categories()[0];
    this.serviceForm = {
      name: '',
      categoryId: defaultCat?.id || '',
      code: '',
      basePrice: 499,
      estimatedMinutes: 45,
      imageUrl: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&q=80&w=400',
      description: '',
    };
    this.onCategoryChange();
    this.showServiceModal = true;
  }

  onFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      this.selectedFileName = file.name;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.serviceForm.imageUrl = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  onCategoryChange(): void {
    const selected = this.categories().find((c) => c.id === this.serviceForm.categoryId);
    if (!selected) return;

    const catName = selected.name.toLowerCase();
    if (catName.includes('basic')) {
      if (!this.serviceForm.name || !this.isEditMode) {
        this.serviceForm.basePrice = 299;
        this.serviceForm.estimatedMinutes = 30;
        this.serviceForm.imageUrl = 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&q=80&w=400';
        this.serviceForm.description = 'General inspection, tap tightening, cartridge replacement, minor leak sealing, and zero-drip verification.';
      }
    } else if (catName.includes('repair')) {
      if (!this.serviceForm.name || !this.isEditMode) {
        this.serviceForm.basePrice = 699;
        this.serviceForm.estimatedMinutes = 60;
        this.serviceForm.imageUrl = 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&q=80&w=400';
        this.serviceForm.description = 'Concealed wall pipe leak detection with acoustic sensor, heavy-duty splicing, valve replacement, and 90-day warranty.';
      }
    } else if (catName.includes('install')) {
      if (!this.serviceForm.name || !this.isEditMode) {
        this.serviceForm.basePrice = 899;
        this.serviceForm.estimatedMinutes = 75;
        this.serviceForm.imageUrl = 'https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&q=80&w=400';
        this.serviceForm.description = 'Precision fixture mounting, inlet/outlet braided pipe connections, pressure test calibration, and safety electrical check.';
      }
    }
  }

  setPreset(name: string, price: number, minutes: number, imageUrl: string, desc: string): void {
    this.serviceForm.name = name;
    this.serviceForm.basePrice = price;
    this.serviceForm.estimatedMinutes = minutes;
    this.serviceForm.imageUrl = imageUrl;
    this.serviceForm.description = desc;
    this.serviceForm.code = name.toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 20);
  }

  openEditModal(srv: any): void {
    this.isEditMode = true;
    this.editingServiceId = srv.id;
    this.serviceForm = {
      name: srv.name,
      categoryId: srv.categoryId,
      code: srv.code,
      basePrice: Number(srv.basePrice),
      estimatedMinutes: srv.estimatedMinutes || 45,
      imageUrl: srv.imageUrl || '',
      description: srv.description || '',
    };
    this.showServiceModal = true;
  }

  closeServiceModal(): void {
    this.showServiceModal = false;
  }

  openCategoryModal(): void {
    this.categoryForm = { name: '', description: '', icon: '🔧' };
    this.showCategoryModal = true;
  }

  saveCategory(): void {
    if (!this.categoryForm.name.trim()) {
      alert('Please enter category name');
      return;
    }

    this.isSubmitting = true;
    this.apiService.createServiceCategory({
      name: this.categoryForm.name.trim(),
      description: this.categoryForm.description.trim(),
      icon: this.categoryForm.icon || '🔧',
    }).subscribe({
      next: () => {
        alert('Service Category created successfully! 🎉');
        this.showCategoryModal = false;
        this.isSubmitting = false;
        this.loadCategoriesAndServices();
      },
      error: (err) => {
        alert('Could not create category: ' + (err.error?.message || err.message));
        this.isSubmitting = false;
      }
    });
  }

  saveService(): void {
    if (!this.serviceForm.name.trim() || !this.serviceForm.categoryId || !this.serviceForm.basePrice) {
      alert('Please fill all required fields (Name, Category, Base Price)');
      return;
    }

    this.isSubmitting = true;

    if (this.isEditMode && this.editingServiceId) {
      this.apiService.updateService(this.editingServiceId, this.serviceForm).subscribe({
        next: () => {
          alert('Service updated successfully! Changes will appear in Customer App.');
          this.showServiceModal = false;
          this.isSubmitting = false;
          this.loadCategoriesAndServices();
        },
        error: (err) => {
          alert('Update failed: ' + (err.error?.message || err.message));
          this.isSubmitting = false;
        }
      });
    } else {
      this.apiService.createService(this.serviceForm).subscribe({
        next: () => {
          alert('New service added successfully! 🎉 It is now available in the Customer App.');
          this.showServiceModal = false;
          this.isSubmitting = false;
          this.loadCategoriesAndServices();
        },
        error: (err) => {
          alert('Failed to add service: ' + (err.error?.message || err.message));
          this.isSubmitting = false;
        }
      });
    }
  }

  togglePublish(srv: any): void {
    const nextState = srv.isActive === false;
    this.apiService.togglePublishService(srv.id, nextState).subscribe({
      next: () => {
        srv.isActive = nextState;
      },
      error: (err) => {
        alert('Could not toggle visibility: ' + (err.error?.message || err.message));
      }
    });
  }
}
