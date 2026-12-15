import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-location-tracking',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="padding: 20px; max-width: 1280px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 16px 22px; border-radius: 14px; border: 1px solid #e2e8f0; margin-bottom: 16px;">
        <div>
          <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: #0f172a;">Technician Fleet Live Tracking</h2>
          <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">Real-time OpenStreetMap GPS telemetry anchored to Viman Nagar Hub (18.5679, 73.9143)</p>
        </div>
        <button (click)="loadFleet()" style="padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; font-weight: 600; cursor: pointer;">🔄 Refresh GPS</button>
      </div>

      <div class="kpi-grid" style="display: grid; grid-template-columns: 340px 1fr; gap: 16px;">
        <!-- Left: Live Technicians -->
        <div style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; padding: 14px; max-height: 540px; overflow-y: auto;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
            <strong style="font-size: 14px; color: #0f172a;">Field Technicians ({{ plumbers().length }})</strong>
            <span style="background: #dcfce7; color: #15803d; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;">{{ onlineCount() }} Online</span>
          </div>
          @for (p of plumbers(); track p.id) {
            <div (click)="selectedId.set(p.id)"
                 [style.border-color]="selectedId() === p.id ? '#0284c7' : '#e2e8f0'"
                 [style.background]="selectedId() === p.id ? '#f0f9ff' : '#fff'"
                 style="padding: 12px; border-radius: 12px; border: 2px solid #e2e8f0; margin-bottom: 10px; cursor: pointer;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <strong style="font-size: 13px; color: #0f172a;">{{ p.fullName || p.name }}</strong>
                <span [style.background]="p.availability === 'AVAILABLE' ? '#dcfce7' : p.availability === 'ON_JOB' ? '#fef3c7' : '#f1f5f9'"
                      [style.color]="p.availability === 'AVAILABLE' ? '#15803d' : p.availability === 'ON_JOB' ? '#b45309' : '#64748b'"
                      style="padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700;">
                  {{ p.availability || 'OFFLINE' }}
                </span>
              </div>
              <div style="font-size: 12px; color: #0284c7; margin-top: 4px; font-weight: 600;">
                📍 {{ p.distKm.toFixed(1) }} km from Viman Nagar Hub
              </div>
            </div>
          }
        </div>

        <!-- Right: Real OpenStreetMap -->
        <div style="background: #fff; border-radius: 14px; border: 1px solid #e2e8f0; overflow: hidden; height: 540px;">
          <iframe [srcdoc]="mapHtml()" style="width: 100%; height: 100%; border: none;"></iframe>
        </div>
      </div>
    </div>
  `,
})
export class LocationTrackingComponent implements OnInit, OnDestroy {
  plumbers = signal<any[]>([]);
  selectedId = signal<string | null>(null);
  private timer: any;

  constructor(private api: ApiService, private sanitizer: DomSanitizer) {}

  ngOnInit() {
    this.loadFleet();
    this.timer = setInterval(() => this.loadFleet(), 10000);
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  loadFleet() {
    this.api.getPlumbers().subscribe({
      next: (res: any) => {
        const list = (Array.isArray(res) ? res : (res?.items || [])).map((p: any) => {
          const hasGps = p.currentLatitude != null && p.currentLongitude != null;
          const lat = hasGps ? Number(p.currentLatitude) : null;
          const lng = hasGps ? Number(p.currentLongitude) : null;
          return {
            ...p,
            lat,
            lng,
            locationAvailable: hasGps,
            distKm: hasGps && lat !== null && lng !== null ? this.haversine(lat, lng, 18.5679, 73.9143) : null,
          };
        });
        this.plumbers.set(list);
      },
    });
  }

  onlineCount = computed(() => this.plumbers().filter((p) => p.availability && p.availability !== 'OFFLINE').length);

  mapHtml = computed<SafeHtml>(() => {
    const sel = this.plumbers().find((p) => p.id === this.selectedId());
    const centerLat = sel ? sel.lat : 18.5679;
    const centerLng = sel ? sel.lng : 73.9143;
    const zoom = sel ? 14 : 12;
    const markersJs = this.plumbers()
      .map((p) => `L.marker([${p.lat}, ${p.lng}]).addTo(map).bindPopup("<b>${String(p.fullName || p.name || 'Plumber').replace(/"/g, '')}</b><br/>${p.availability || 'OFFLINE'} • ${p.distKm.toFixed(1)} km");`)
      .join('\n');

    const html = `<!DOCTYPE html><html><head>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>html,body,#map{margin:0;padding:0;width:100%;height:100%;}</style>
    </head><body><div id="map"></div><script>
      const map = L.map('map').setView([${centerLat}, ${centerLng}], ${zoom});
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
      L.circleMarker([18.5679, 73.9143], { radius: 9, color: '#0f172a', fillColor: '#0284c7', fillOpacity: 0.9 }).addTo(map).bindPopup('<b>Viman Nagar Central Hub</b>');
      ${markersJs}
    </script></body></html>`;
    return this.sanitizer.bypassSecurityTrustHtml(html);
  });
}
