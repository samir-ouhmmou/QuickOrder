import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { generateIdempotencyKey } from '../../core/idempotency';
import { CategoryDto, CategoryService } from '../../services/category.service';
import { Auth } from '../../services/auth/auth';
import { I18nService } from '../../services/i18n.service';
import {
  CommandeResponseDto,
  CommandeService,
  FideliteDto,
  ModeCommande,
  TableRestaurantDto,
} from '../../services/commande.service';
import { PanierService } from '../../services/panier.service';
import { PlatDto, PlatService } from '../../services/plat.service';

interface CategoryMenu extends CategoryDto {
  plats: PlatDto[];
}

@Component({
  selector: 'app-restaurant',
  imports: [FormsModule, RouterLink],
  templateUrl: './restaurant.html',
  styleUrl: './restaurant.css',
})
export class Restaurant implements OnInit {
  private readonly auth = inject(Auth);
  readonly i18n = inject(I18nService);
  private readonly categoryService = inject(CategoryService);
  private readonly commandeService = inject(CommandeService);
  private readonly platService = inject(PlatService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly panierService = inject(PanierService);

  private commandeIdempotencyKey: string | null = null;

  readonly authenticated = signal(false);
  readonly categories = signal<CategoryMenu[]>([]);
  readonly panier = this.panierService.lignes;
  readonly tables = signal<TableRestaurantDto[]>([]);
  readonly qrTableNumero = signal<number | null>(null);
  readonly modeCommande = signal<ModeCommande | null>(null);
  readonly tableSelectionnee = signal<number | null>(null);
  readonly chargementMenu = signal(true);
  readonly chargementTables = signal(false);
  readonly envoiEnCours = signal(false);
  readonly erreurMenu = signal('');
  readonly erreurTables = signal('');
  readonly erreurCommande = signal('');
  readonly confirmation = signal<CommandeResponseDto | null>(null);
  readonly fidelite = signal<FideliteDto | null>(null);
  readonly erreurFidelite = signal('');
  readonly platOffertId = signal<number | null>(null);
  adresseLivraison = '';
  readonly total = this.panierService.total;

  ngOnInit(): void {
    this.authenticated.set(Boolean(this.auth.getToken()));
    this.chargerMenu();
    this.detecterTableQr();
    if (this.authenticated()) {
      this.chargerTables();
      this.chargerFidelite();
    }
  }

  private detecterTableQr(): void {
    const rawTable = this.route.snapshot.queryParamMap?.get('table');
    if (!rawTable) return;
    const numero = Number(rawTable);
    if (!Number.isSafeInteger(numero) || numero <= 0) return;

    this.commandeService.getTableByNumero(numero).subscribe({
      next: (table) => {
        this.qrTableNumero.set(table.numero);
        this.modeCommande.set('SUR_PLACE');
        this.tableSelectionnee.set(table.id);
        this.tables.update((existing) =>
          existing.some((t) => t.id === table.id)
            ? existing
            : [...existing, table].sort((a, b) => a.numero - b.numero),
        );
      },
      error: () => {
        this.erreurTables.set(`La table n°${numero} du QR code est introuvable.`);
      },
    });
  }

  ajouter(plat: PlatDto): void {
    this.panierService.ajouter(plat);
    this.reinitialiserMessages();
  }

  diminuer(platId: number): void {
    this.panierService.diminuer(platId);
    this.reinitialiserMessages();
  }

  quantite(platId: number): number {
    return this.panierService.quantite(platId);
  }

  retirer(platId: number): void {
    this.panierService.retirer(platId);
    this.reinitialiserMessages();
  }

  private reinitialiserMessages(): void {
    this.confirmation.set(null);
    this.erreurCommande.set('');
    this.commandeIdempotencyKey = null;
  }

  choisirTable(event: Event): void {
    const valeur = (event.target as HTMLSelectElement).value;
    this.tableSelectionnee.set(valeur ? Number(valeur) : null);
    this.commandeIdempotencyKey = null;
  }

  choisirModeCommande(mode: ModeCommande): void {
    this.modeCommande.set(mode);
    this.erreurCommande.set('');
    this.commandeIdempotencyKey = null;
    if (mode === 'A_EMPORTER') {
      this.tableSelectionnee.set(null);
    }
    if (mode !== 'A_DOMICILE') {
      this.adresseLivraison = '';
    }
  }

  choisirPlatOffert(event: Event): void {
    const valeur = (event.target as HTMLSelectElement).value;
    this.platOffertId.set(valeur ? Number(valeur) : null);
    this.reinitialiserMessages();
  }

  platsDisponibles(): PlatDto[] {
    return this.categories().flatMap((categorie) => categorie.plats);
  }

  formatPrix(prix: number | null): string {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(prix ?? 0);
  }

  creerCommande(): void {
    this.erreurCommande.set('');
    if (!this.authenticated()) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: '/restaurant' },
      });
      return;
    }
    const platOffertId = this.platOffertId();
    if (this.panier().length === 0 && platOffertId === null) {
      this.erreurCommande.set('Ajoutez au moins un plat à votre commande.');
      return;
    }
    const modeCommande = this.modeCommande();
    if (modeCommande === null) {
      this.erreurCommande.set('Choisissez un mode de commande.');
      return;
    }
    const tableId = this.tableSelectionnee();
    if (modeCommande === 'SUR_PLACE' && tableId === null) {
      this.erreurCommande.set('Choisissez une table pour manger sur place.');
      return;
    }
    const adresseLivraison = this.adresseLivraison.trim();
    if (modeCommande === 'A_DOMICILE' && !adresseLivraison) {
      this.erreurCommande.set('Saisissez une adresse pour la livraison à domicile.');
      return;
    }

    this.envoiEnCours.set(true);
    this.commandeIdempotencyKey ??= generateIdempotencyKey('cmd');
    const tableRestaurant =
      modeCommande === 'SUR_PLACE' && tableId !== null ? { id: tableId } : null;
    this.commandeService
      .creerCommande(
        {
          commentaire: null,
          modeCommande,
          tableRestaurant,
          adresseLivraison: modeCommande === 'A_DOMICILE' ? adresseLivraison : null,
          platOffertId,
          ligneCommandes: this.panier().map((ligne) => ({
            quantite: ligne.quantite,
            plat: { id: ligne.plat.id },
          })),
        },
        this.commandeIdempotencyKey,
      )
      .subscribe({
        next: (commande) => {
          this.confirmation.set(commande);
          this.panierService.vider();
          this.commandeIdempotencyKey = null;
          this.modeCommande.set(null);
          this.tableSelectionnee.set(null);
          this.adresseLivraison = '';
          this.platOffertId.set(null);
          if (commande.repasOffert) {
            this.fidelite.update((current) => current
              ? this.miseAJourFidelite(current, 10)
              : current);
          }
          this.envoiEnCours.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.erreurCommande.set(this.messageErreur(error));
          this.envoiEnCours.set(false);
        },
      });
  }

  private chargerMenu(): void {
    this.chargementMenu.set(true);
    this.erreurMenu.set('');
    this.categoryService.getCategories().subscribe({
      next: (loadedCategories) => {
        const categories = loadedCategories.filter(
          (category) => category.active !== false && category.disponible !== false,
        );
        if (categories.length === 0) {
          this.categories.set([]);
          this.chargementMenu.set(false);
          return;
        }

        forkJoin(
          categories.map((category) =>
            this.platService.getPlatsByCategory(category.id).pipe(
              map((plats) => ({
                ...category,
                plats: plats.filter((plat) => plat.disponible === true),
              })),
            ),
          ),
        ).subscribe({
          next: (menus) => {
            this.categories.set(menus);
            this.chargementMenu.set(false);
          },
          error: (error: HttpErrorResponse) => {
            console.error('Erreur lors du chargement des plats disponibles.', error);
            this.erreurMenu.set(this.messageErreur(error, 'Impossible de charger les plats disponibles.'));
            this.chargementMenu.set(false);
          },
        });
      },
      error: (error: HttpErrorResponse) => {
        console.error('Erreur lors du chargement des catégories.', error);
        this.erreurMenu.set(this.messageErreur(error, 'Impossible de charger le menu.'));
        this.chargementMenu.set(false);
      },
    });
  }

  private chargerTables(): void {
    this.chargementTables.set(true);
    this.commandeService.getTablesDisponibles().subscribe({
      next: (tables) => {
        this.tables.set(tables);
        this.chargementTables.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Erreur lors du chargement des tables disponibles.', error);
        this.erreurTables.set(this.messageErreur(error, 'Impossible de charger les tables disponibles.'));
        this.chargementTables.set(false);
      },
    });
  }

  private chargerFidelite(): void {
    this.erreurFidelite.set('');
    this.commandeService.getFidelite().subscribe({
      next: (fidelite) => this.fidelite.set(fidelite),
      error: (error: HttpErrorResponse) => {
        console.error('Erreur lors du chargement des récompenses de fidélité.', error);
        this.erreurFidelite.set(
          error.status === 401
            ? 'Reconnectez-vous pour consulter vos récompenses.'
            : 'Impossible de charger votre solde de fidélité.',
        );
      },
    });
  }

  private miseAJourFidelite(fidelite: FideliteDto, pointsUtilises: number): FideliteDto {
    const points = Math.max(0, fidelite.points - pointsUtilises);
    return {
      points,
      repasOffertsDisponibles: Math.floor(points / 10),
      pointsPourProchainRepas: 10 - (points % 10),
    };
  }

  libelleMode(mode: ModeCommande): string {
    return this.i18n.modeLabel(mode);
  }

  private messageErreur(error: HttpErrorResponse, fallback = 'La commande n’a pas pu être créée.'): string {
    if (error.status === 0) {
      return 'Impossible de joindre le serveur. Vérifiez que le backend est démarré.';
    }
    if (error.status === 401) {
      return 'Votre session a expiré. Connectez-vous pour continuer.';
    }
    if (error.status === 403) {
      return 'Seul un compte client peut créer une commande.';
    }

    const response = error.error as { detail?: unknown; message?: unknown } | null;
    if (typeof response?.detail === 'string') {
      return response.detail;
    }
    if (typeof response?.message === 'string') {
      return response.message;
    }
    return fallback;
  }

}
