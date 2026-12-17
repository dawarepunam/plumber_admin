import { Component, signal, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding: 20px; max-width: 1000px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; background: #fff; padding: 18px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #f1f5f9; display: flex; align-items: center; justify-content: center; font-size: 22px;">⚙️</div>
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">System & Company Settings</h2>
            <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">Configure company profile, GSTIN, dispatch hub rules, and pricing.</p>
          </div>
        </div>
        <button (click)="save()" [disabled]="loading() || saving()" style="padding: 10px 18px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer; opacity: 1;" [style.opacity]="loading() || saving() ? 0.6 : 1">
          {{ saving() ? 'Saving...' : '💾 Save Settings' }}
        </button>
      </div>

      @if (savedMsg()) {
        <div style="background: #dcfce7; color: #15803d; padding: 12px 16px; border-radius: 10px; font-weight: 700; margin-bottom: 16px;">
          ✅ {{ savedMsg() }}
        </div>
      }

      @if (errorMsg()) {
        <div style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 16px; border-radius: 10px; font-weight: 600; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
          <span>⚠️ {{ errorMsg() }}</span>
          <button (click)="loadSettings()" style="padding: 5px 12px; border-radius: 6px; border: 1px solid #fca5a5; background: #fff; color: #b91c1c; font-weight: 600; cursor: pointer;">Retry</button>
        </div>
      }

      @if (loading()) {
        <div style="background: #fff; padding: 36px; border-radius: 14px; border: 1px solid #e2e8f0; text-align: center; color: #64748b; font-weight: 600;">
          Loading saved settings from PostgreSQL...
        </div>
      } @else {
        <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px;">
          <!-- Company Profile -->
          <div style="background: #fff; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0;">
            <h3 style="margin: 0 0 14px; font-size: 16px; color: #0f172a;">🏢 Company Profile</h3>
            <label style="display: block; font-size: 12px; font-weight: 700; color: #475569; margin-bottom: 4px;">Company Name</label>
            <input [(ngModel)]="form.companyName" style="width: 100%; padding: 9px; margin-bottom: 12px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <label style="display: block; font-size: 12px; font-weight: 700; color: #475569; margin-bottom: 4px;">Support Helpline</label>
            <input [(ngModel)]="form.helpline" style="width: 100%; padding: 9px; margin-bottom: 12px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <label style="display: block; font-size: 12px; font-weight: 700; color: #475569; margin-bottom: 4px;">GSTIN Number</label>
            <input [(ngModel)]="form.gstin" style="width: 100%; padding: 9px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
          </div>

          <!-- Tax, Pricing & Dispatch -->
          <div style="background: #fff; padding: 20px; border-radius: 14px; border: 1px solid #e2e8f0;">
            <h3 style="margin: 0 0 14px; font-size: 16px; color: #0f172a;">⚡ Tax, Pricing & Dispatch Rules</h3>
            <label style="display: block; font-size: 12px; font-weight: 700; color: #475569; margin-bottom: 4px;">GST Rate (%)</label>
            <input [(ngModel)]="form.gstRate" type="number" style="width: 100%; padding: 9px; margin-bottom: 12px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <label style="display: block; font-size: 12px; font-weight: 700; color: #475569; margin-bottom: 4px;">Emergency Surcharge (₹)</label>
            <input [(ngModel)]="form.emergencySurcharge" type="number" style="width: 100%; padding: 9px; margin-bottom: 12px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
            <label style="display: block; font-size: 12px; font-weight: 700; color: #475569; margin-bottom: 4px;">Return-to-Hub Radius (km)</label>
            <input [(ngModel)]="form.hubRadiusKm" type="number" step="0.5" style="width: 100%; padding: 9px; margin-bottom: 12px; border: 1px solid #cbd5e1; border-radius: 8px; box-sizing: border-box;" />
          </div>
        </div>
      }
    </div>
  `,
})
export class SettingsComponent implements OnInit {
  savedMsg = signal('');
  errorMsg = signal('');
  loading = signal(true);
  saving = signal(false);
  form = this.loadDefaults();

  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.loadSettings();
  }

  loadSettings() {
    this.loading.set(true);
    this.errorMsg.set('');
    this.api.getSystemSettings().subscribe({
      next: (rows) => {
        if (Array.isArray(rows)) {
          for (const r of rows) {
            if (r.key && r.key in this.form && r.value !== undefined && r.value !== null) {
              (this.form as any)[r.key] =
                typeof (this.form as any)[r.key] === 'number' ? Number(r.value) : r.value;
            }
          }
        }
        this.loading.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Failed to load settings from PostgreSQL.');
        this.loading.set(false);
        this.cdr.detectChanges();
      },
    });
  }

  loadDefaults() {
    return {
      companyName: 'AquaPro Plumbing Services',
      helpline: '+91 1800-123-4567',
      gstin: '27AABCA1234D1Z5',
      gstRate: 18,
      emergencySurcharge: 99,
      hubRadiusKm: 2.0,
    };
  }

  save() {
    this.saving.set(true);
    this.savedMsg.set('');
    this.errorMsg.set('');
    this.api.updateSystemSettings(this.form).subscribe({
      next: () => {
        this.saving.set(false);
        this.savedMsg.set('System & Company Settings saved to PostgreSQL!');
        this.cdr.detectChanges();
        setTimeout(() => this.savedMsg.set(''), 3000);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Failed to save settings.');
        this.cdr.detectChanges();
      },
    });
  }
}
