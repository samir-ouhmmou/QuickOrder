import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  EtatPaiement,
  GerantPaiementDto,
  GerantPaiementService,
} from '../../../services/gerant/gerant-paiement.service';

type PaiementFilter = 'TOUS' | 'ACCEPTE' | 'EN_ATTENTE';

@Component({
  selector: 'app-gerant-paiements',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paiements.html',
  styleUrl: './paiements.css',
})
export class GerantPaiements implements OnInit {
  private readonly paiementService = inject(GerantPaiementService);

  readonly paiements = signal<GerantPaiementDto[]>([]);
  readonly loading = signal(true);
  readonly filter = signal<PaiementFilter>('TOUS');
  readonly feedback = signal<string | null>(null);

  readonly filteredPaiements = computed(() => {
    const filter = this.filter();
    return this.paiements().filter((paiement) =>
      filter === 'TOUS' || paiement.etat === filter,
    );
  });

  readonly counts = computed(() => ({
    total: this.paiements().length,
    valides: this.paiements().filter((paiement) => paiement.etat === 'ACCEPTE').length,
    attente: this.paiements().filter((paiement) => paiement.etat === 'EN_ATTENTE').length,
  }));

  ngOnInit(): void {
    this.loadPaiements();
  }

  loadPaiements(): void {
    this.loading.set(true);
    this.paiementService.getPaiements().subscribe({
      next: (paiements) => {
        this.paiements.set(paiements);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.feedback.set(this.errorText(error));
      },
    });
  }

  etatLabel(etat: EtatPaiement): string {
    return {
      EN_ATTENTE: 'En attente',
      ACCEPTE: 'Validé',
      REFUSE: 'Refusé',
      REMBOURSE: 'Remboursé',
    }[etat];
  }

  modeLabel(mode: GerantPaiementDto['mode']): string {
    return mode === 'ESPECES' ? 'Espèces' : 'Carte';
  }

  formatDate(date: string): string {
    return new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(date));
  }

  private errorText(error: HttpErrorResponse): string {
    if (error.status === 0) return 'Le serveur est injoignable. Vérifiez votre connexion.';
    if (error.status === 401 || error.status === 403) return 'Votre compte n’est pas autorisé à consulter les paiements.';
    if (typeof error.error?.message === 'string') return error.error.message;
    return 'Impossible de charger les paiements.';
  }
}
