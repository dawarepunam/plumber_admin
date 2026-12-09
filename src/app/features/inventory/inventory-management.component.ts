import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { Material } from '../../core/models';

@Component({
  selector: 'app-inventory-management',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './inventory-management.component.html',
  styleUrls: ['./inventory-management.component.scss'],
})
export class InventoryManagementComponent implements OnInit {
  materials = signal<Material[]>([]);

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.apiService.getInventoryMaterials().subscribe((data: Material[]) => this.materials.set(data));
  }
}
