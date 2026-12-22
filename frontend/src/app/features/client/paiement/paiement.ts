import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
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

function carteNonExpiree(control: AbstractControl<string>): ValidationErrors | null {
  const [, mois, annee] = /^(\d{2})\/?(\d{2})$/.exec(control.value) ?? [];
  if (!mois) return null;
  // Une carte reste valable jusqu'à la fin du mois indiqué.
  return new Date(2000 + Number(annee), Number(mois), 1) > new Date() ? null : { expiree: true };
}

@Component({
  selector: 'app-paiement',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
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

  // Simulation : ces valeurs restent dans le navigateur, elles ne sont ni envoyées ni enregistrées.
  readonly carteForm = inject(FormBuilder).nonNullable.group({
    titulaire: ['', [Validators.required, Validators.pattern(/\S/)]],
    numero: ['', [Validators.required, Validators.pattern(/^(\d{4} ?){3}\d{4}$/)]],
    expiration: ['', [Validators.required, Validators.pattern(/^(0[1-9]|1[0-2])\/?\d{2}$/), carteNonExpiree]],
    cvc: ['', [Validators.required, Validators.pattern(/^\d{3}$/)]],
  });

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
    if (mode === 'CARTE' && this.carteForm.invalid) {
      this.carteForm.markAllAsTouched();
      this.errorMessage.set('Vérifiez les informations de la carte.');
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
          this.carteForm.reset();
          this.saving.set(false);
        },
        error: (error: HttpErrorResponse) => {
          console.error("Erreur lors du paiement.", error);
          this.saving.set(false);
          this.errorMessage.set(
            error.status === 409
              ? "Cette commande ne peut plus recevoir de paiement."
              : "Le paiement n'a pas pu être effectué. Veuillez réessayer.",
          );
        },
      });
  }

  champInvalide(champ: keyof typeof this.carteForm.controls): boolean {
    const control = this.carteForm.controls[champ];
    return control.touched && control.invalid;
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
