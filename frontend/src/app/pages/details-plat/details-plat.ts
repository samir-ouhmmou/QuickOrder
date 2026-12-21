import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18nService } from '../../services/i18n.service';
import { PlatDto, PlatService } from '../../services/plat.service';

@Component({
  selector: 'app-details-plat',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './details-plat.html',
  styleUrl: './details-plat.css',
})
export class DetailsPlat implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly platService = inject(PlatService);
  readonly i18n = inject(I18nService);

  readonly plat = signal<PlatDto | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!Number.isSafeInteger(id) || id <= 0) {
        this.loading.set(false);
        this.errorMessage.set('Ce plat est invalide.');
        return;
      }

      this.loading.set(true);
      this.errorMessage.set('');
      this.platService.getPlatById(id).subscribe({
        next: (plat) => {
          this.plat.set(plat);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Erreur lors du chargement des détails du plat.', error);
          this.loading.set(false);
          this.errorMessage.set(
            error.status === 404
              ? "Ce plat n'existe pas."
              : 'Impossible de charger ce plat. Veuillez réessayer plus tard.',
          );
        },
      });
    });
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(price);
  }
}
