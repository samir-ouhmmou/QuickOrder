import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { generateIdempotencyKey } from '../../../core/idempotency';
import { Auth } from '../../../services/auth/auth';
import { I18nService } from '../../../services/i18n.service';
import {
  ClientPaiementService,
  EtatPaiement,
  ModePaiement,
  PaiementContextDto,
} from '../../../services/client/client-paiement.service';

@Component({
  selector: 'app-paiement',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './paiement.html',
  styleUrl: './paiement.css',
})
export class Paiement implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(Auth);
  readonly i18n = inject(I18nService);
  private readonly paiementService = inject(ClientPaiementService);

  private paiementIdempotencyKey: string | null = null;

  readonly commande = signal<PaiementContextDto | null>(null);
  readonly mode = signal<ModePaiement | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    const commandeId = Number(this.route.snapshot.paramMap.get('commandeId'));
    if (!Number.isSafeInteger(commandeId) || commandeId <= 0) {
      this.loading.set(false);
      this.errorMessage.set('Cette commande est invalide.');
      return;
    }

    if (!this.auth.getToken()) {
      this.loading.set(false);
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return;
    }

    this.paiementService.getPaiementContext(commandeId).subscribe({
      next: (context) => {
        this.commande.set(context);
        this.mode.set(context.paiement?.mode ?? null);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Erreur lors du chargement du paiement.', error);
        this.loading.set(false);
        this.errorMessage.set(
          error.status === 404
            ? "Cette commande n'existe pas ou ne vous appartient pas."
            : 'Impossible de charger cette commande. Veuillez réessayer plus tard.',
        );
      },
    });
  }

  choisirMode(mode: ModePaiement): void {
    this.mode.set(mode);
    this.errorMessage.set('');
    this.paiementIdempotencyKey = null;
  }

  enregistrerPaiement(): void {
    const commande = this.commande();
    const mode = this.mode();
    if (!commande || !mode || this.paiementAccepte()) {
      if (!mode) this.errorMessage.set('Choisissez un mode de paiement.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    this.paiementIdempotencyKey ??= generateIdempotencyKey('pay');
    this.paiementService
      .enregistrerMode({ commandeId: commande.commandeId, mode }, this.paiementIdempotencyKey)
      .subscribe({
        next: (paiement) => {
          this.commande.update((current) => (current ? { ...current, paiement } : current));
          this.paiementIdempotencyKey = null;
          this.saving.set(false);
        },
        error: (error: HttpErrorResponse) => {
          console.error("Erreur lors de l'enregistrement du mode de paiement.", error);
          this.saving.set(false);
          this.errorMessage.set(
            error.status === 409
              ? "Cette commande ne peut plus recevoir de paiement."
              : "Impossible d'enregistrer le mode de paiement. Veuillez réessayer.",
          );
        },
      });
  }

  formatPrix(montant: number): string {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(montant);
  }

  libelleMode(mode: ModePaiement): string {
    return this.i18n.paymentModeLabel(mode);
  }

  libelleStatut(etat: EtatPaiement): string {
    return this.i18n.paymentStatusLabel(etat);
  }

  paiementAccepte(): boolean {
    return this.commande()?.paiement?.etat === 'ACCEPTE';
  }
}
