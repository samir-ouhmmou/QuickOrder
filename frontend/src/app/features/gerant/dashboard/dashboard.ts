import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GerantDashboardService, GerantDashboardStats } from '../../../services/gerant/gerant-dashboard.service';
import { Auth } from '../../../services/auth/auth';

@Component({
  selector: 'app-gerant-dashboard',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class GerantDashboard {
  private readonly service = inject(GerantDashboardService);
  readonly firstName = inject(Auth).currentName().split(' ')[0];

  readonly stats = signal<GerantDashboardStats | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  constructor() {
    this.loadStats();
  }

  loadStats(): void {
    this.loading.set(true);
    this.error.set(false);

    this.service.getStats().subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
