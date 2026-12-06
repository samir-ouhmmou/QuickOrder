import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CommandeResponseDto,
  CommandeService,
  ModeCommande,
} from '../../../../services/commande.service';

@Component({
  selector: 'app-historique-commandes',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './historique.html',
  styleUrl: './historique.css',
})
export class HistoriqueCommandes implements OnInit {
  private readonly commandeService = inject(CommandeService);

  readonly commandes = signal<CommandeResponseDto[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.commandeService.getMesCommandes().subscribe({
      next: (commandes) => {
        this.commandes.set(commandes);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Erreur lors du chargement de l’historique des commandes.', error);
        this.errorMessage.set(
          error.status === 401
            ? 'Votre session a expiré. Reconnectez-vous pour consulter vos commandes.'
            : 'Impossible de charger votre historique. Veuillez réessayer plus tard.',
        );
        this.loading.set(false);
      },
    });
  }

  libelleStatut(etat: string): string {
    switch (etat) {
      case 'EN_ATTENTE':
        return 'En attente';
      case 'EN_PREPARATION':
        return 'En préparation';
      case 'PRETE':
        return 'Prête';
      case 'SERVIE':
        return 'Servie';
      case 'PAYEE':
        return 'Payée';
      case 'ANNULEE':
        return 'Annulée';
      default:
        return etat;
    }
  }

  libelleMode(mode: ModeCommande | null): string {
    if (mode === 'SUR_PLACE') return 'Sur place';
    if (mode === 'A_EMPORTER') return 'À emporter';
    return 'Non précisé';
  }

  formatDate(dateCreation: string): string {
    const date = new Date(dateCreation);
    if (Number.isNaN(date.getTime())) return 'Date inconnue';

    return new Intl.DateTimeFormat('fr-MA', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  formatPrix(prix: number): string {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(prix);
  }
}
