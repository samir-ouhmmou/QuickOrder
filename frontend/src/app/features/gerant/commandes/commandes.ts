import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../../services/auth/auth';
import {
  EtatCommande,
  GerantCommandeDTO,
  GerantCommandeService,
} from '../../../services/gerant/gerant-commande.service';

type Feedback = { kind: 'success' | 'error'; text: string };

@Component({
  selector: 'app-gerant-commandes',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './commandes.html',
  styleUrl: './commandes.css',
})
export class GerantCommandes {
  private readonly service = inject(GerantCommandeService);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly dashboardUrl = computed(() =>
    this.auth.currentRole() === 'ADMIN' ? '/admin/dashboard' : '/gerant/dashboard',
  );
  readonly isEmbeddedInAdmin = computed(() => this.router.url.startsWith('/admin'));

  readonly commandes = signal<GerantCommandeDTO[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly feedback = signal<Feedback | null>(null);
  readonly selectedCommande = signal<GerantCommandeDTO | null>(null);
  readonly filterEtat = signal<EtatCommande | 'TOUTES'>('TOUTES');
  readonly keyword = signal('');
  readonly page = signal(0);
  readonly pageSize = 10;
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly actionLoading = signal(false);

  readonly etats: EtatCommande[] = [
    'EN_ATTENTE',
    'EN_PREPARATION',
    'PRETE',
    'SERVIE',
    'PAYEE',
    'ANNULEE',
  ];

  readonly filteredCommandes = computed(() => this.commandes());

  readonly stats = computed(() => {
    const all = this.commandes();
    return {
      total: this.totalElements() || all.length,
      enAttente: all.filter((c) => c.etat === 'EN_ATTENTE').length,
      enPreparation: all.filter((c) => c.etat === 'EN_PREPARATION').length,
      pretes: all.filter((c) => c.etat === 'PRETE').length,
    };
  });

  constructor() {
    this.loadCommandes();
  }

  loadCommandes(): void {
    this.loading.set(true);
    this.error.set(false);
    this.service
      .getCommandesPage(this.page(), this.pageSize, this.filterEtat(), this.keyword())
      .subscribe({
        next: (response) => {
          this.commandes.set(response.content);
          this.totalElements.set(response.totalElements);
          this.totalPages.set(response.totalPages);
          this.loading.set(false);
        },
        error: () => {
          this.error.set(true);
          this.loading.set(false);
        },
      });
  }

  selectCommande(commande: GerantCommandeDTO): void {
    this.selectedCommande.set(commande);
  }

  closeDetail(): void {
    this.selectedCommande.set(null);
  }

  setFilter(etat: EtatCommande | 'TOUTES'): void {
    this.filterEtat.set(etat);
    this.page.set(0);
    this.loadCommandes();
  }

  applySearch(term: string): void {
    this.keyword.set(term);
    this.page.set(0);
    this.loadCommandes();
  }

  previousPage(): void {
    if (this.page() > 0) {
      this.page.update((p) => p - 1);
      this.loadCommandes();
    }
  }

  nextPage(): void {
    if (this.page() + 1 < this.totalPages()) {
      this.page.update((p) => p + 1);
      this.loadCommandes();
    }
  }

  transitionsSuivantes(commande: GerantCommandeDTO): EtatCommande[] {
    switch (commande.etat) {
      case 'EN_ATTENTE':
        return ['EN_PREPARATION'];
      case 'EN_PREPARATION':
        return ['PRETE'];
      case 'PRETE':
        return commande.modeCommande === 'SUR_PLACE' ? ['SERVIE'] : ['PAYEE'];
      case 'SERVIE':
        return ['PAYEE'];
      default:
        return [];
    }
  }

  confirmer(id: number): void {
    this.actionLoading.set(true);
    this.feedback.set(null);
    this.service.confirmerCommande(id).subscribe({
      next: () => {
        this.feedback.set({ kind: 'success', text: 'Commande confirmée avec succès.' });
        this.actionLoading.set(false);
        this.closeDetail();
        this.loadCommandes();
      },
      error: (err: HttpErrorResponse) => {
        this.feedback.set({ kind: 'error', text: this.errorText(err) });
        this.actionLoading.set(false);
      },
    });
  }

  annuler(id: number): void {
    this.actionLoading.set(true);
    this.feedback.set(null);
    this.service.annulerCommande(id).subscribe({
      next: () => {
        this.feedback.set({ kind: 'success', text: 'Commande annulée.' });
        this.actionLoading.set(false);
        this.closeDetail();
        this.loadCommandes();
      },
      error: (err: HttpErrorResponse) => {
        this.feedback.set({ kind: 'error', text: this.errorText(err) });
        this.actionLoading.set(false);
      },
    });
  }

  changerStatut(id: number, statut: EtatCommande): void {
    this.actionLoading.set(true);
    this.feedback.set(null);
    this.service.changerStatut(id, statut).subscribe({
      next: () => {
        this.feedback.set({ kind: 'success', text: `Statut changé en ${this.etatLabel(statut)}.` });
        this.actionLoading.set(false);
        this.closeDetail();
        this.loadCommandes();
      },
      error: (err: HttpErrorResponse) => {
        this.feedback.set({ kind: 'error', text: this.errorText(err) });
        this.actionLoading.set(false);
      },
    });
  }

  dismissFeedback(): void {
    this.feedback.set(null);
  }

  etatLabel(etat: string): string {
    const labels: Record<string, string> = {
      EN_ATTENTE: 'En attente',
      EN_PREPARATION: 'En préparation',
      PRETE: 'Prête',
      SERVIE: 'Servie',
      PAYEE: 'Payée',
      ANNULEE: 'Annulée',
    };
    return labels[etat] ?? etat;
  }

  peutMarquerPayee(commande: GerantCommandeDTO): boolean {
    return commande.modeCommande === 'SUR_PLACE'
      ? commande.etat === 'SERVIE'
      : commande.etat === 'PRETE';
  }

  etatClass(etat: string): string {
    const classes: Record<string, string> = {
      EN_ATTENTE: 'badge--amber',
      EN_PREPARATION: 'badge--blue',
      PRETE: 'badge--green',
      SERVIE: 'badge--teal',
      PAYEE: 'badge--dark',
      ANNULEE: 'badge--red',
    };
    return classes[etat] ?? '';
  }

  private errorText(error: HttpErrorResponse): string {
    if (error.status === 0) return 'Le serveur est injoignable.';
    if (typeof error.error?.message === 'string') return error.error.message;
    return 'Une erreur est survenue.';
  }
}
