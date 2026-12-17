import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { Material } from '../../core/models';

@Component({
  selector: 'app-inventory-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inventory-management.component.html',
  styleUrls: ['./inventory-management.component.scss'],
})
export class InventoryManagementComponent implements OnInit {
  materials = signal<Material[]>([]);
  loading = signal(true);
  saving = signal(false);
  errorMsg = signal('');
  successMsg = signal('');

  showAddModal = signal(false);
  adjustingMaterial = signal<Material | null>(null);

  newMaterial = {
    name: '',
    category: 'Valves & Fittings',
    unit: 'pcs',
    physicalStock: 25,
    purchasePrice: 150,
    sellingPrice: 220,
    minStockAlert: 5,
    locationBin: 'General Rack',
  };

  adjustForm: {
    type: 'PURCHASE_RECEIPT' | 'ADJUSTMENT' | 'WRITE_OFF';
    quantityDelta: number;
    notes: string;
  } = {
    type: 'PURCHASE_RECEIPT',
    quantityDelta: 10,
    notes: '',
  };

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.loadMaterials();
  }

  loadMaterials(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.apiService.getInventoryMaterials().subscribe({
      next: (data: Material[]) => {
        this.materials.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load inventory materials.');
        this.materials.set([]);
        this.loading.set(false);
      },
    });
  }

  openAddModal(): void {
    this.errorMsg.set('');
    this.showAddModal.set(true);
  }

  saveNewMaterial(): void {
    if (!this.newMaterial.name.trim()) {
      this.errorMsg.set('Material name is required.');
      return;
    }
    this.saving.set(true);
    this.errorMsg.set('');
    this.apiService
      .createInventoryMaterial({
        ...this.newMaterial,
        name: this.newMaterial.name.trim(),
        physicalStock: Math.max(0, Number(this.newMaterial.physicalStock) || 0),
        purchasePrice: Math.max(0, Number(this.newMaterial.purchasePrice) || 0),
        sellingPrice: Math.max(0, Number(this.newMaterial.sellingPrice) || 0),
        minStockAlert: Math.max(0, Number(this.newMaterial.minStockAlert) || 0),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.showAddModal.set(false);
          this.newMaterial.name = '';
          this.successMsg.set('Material added to PostgreSQL inventory.');
          this.loadMaterials();
          setTimeout(() => this.successMsg.set(''), 3000);
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMsg.set(err?.error?.message || 'Failed to create material.');
        },
      });
  }

  openAdjustModal(m: Material): void {
    this.errorMsg.set('');
    this.adjustingMaterial.set(m);
    this.adjustForm = { type: 'PURCHASE_RECEIPT', quantityDelta: 10, notes: '' };
  }

  submitStockAdjustment(): void {
    const mat = this.adjustingMaterial();
    if (!mat) return;
    const delta = Number(this.adjustForm.quantityDelta);
    if (!Number.isInteger(delta) || delta === 0) {
      this.errorMsg.set('Adjustment quantity must be a non-zero integer.');
      return;
    }
    this.saving.set(true);
    this.errorMsg.set('');
    this.apiService
      .adjustInventoryStock(mat.id, {
        type: this.adjustForm.type,
        quantityDelta: delta,
        notes: this.adjustForm.notes.trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.adjustingMaterial.set(null);
          this.successMsg.set(`Stock adjusted for ${mat.name} & StockLedger updated.`);
          this.loadMaterials();
          setTimeout(() => this.successMsg.set(''), 3000);
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMsg.set(err?.error?.message || 'Failed to adjust stock.');
        },
      });
  }
}
