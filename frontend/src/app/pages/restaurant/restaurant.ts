import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { CategoryDto, CategoryService } from '../../services/category.service';
import { Auth } from '../../services/auth/auth';
import {
  CommandeResponseDto,
  CommandeService,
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
  imports: [RouterLink],
  templateUrl: './restaurant.html',
  styleUrl: './restaurant.css',
})
export class Restaurant implements OnInit {
  private readonly auth = inject(Auth);
  private readonly categoryService = inject(CategoryService);
  private readonly commandeService = inject(CommandeService);
  private readonly platService = inject(PlatService);
  private readonly router = inject(Router);
  private readonly panierService = inject(PanierService);

  readonly authenticated = signal(false);
  readonly categories = signal<CategoryMenu[]>([]);
  readonly panier = this.panierService.lignes;
  readonly tables = signal<TableRestaurantDto[]>([]);
  readonly modeCommande = signal<ModeCommande | null>(null);
  readonly tableSelectionnee = signal<number | null>(null);
  readonly chargementMenu = signal(true);
  readonly chargementTables = signal(false);
  readonly envoiEnCours = signal(false);
  readonly erreurMenu = signal('');
  readonly erreurTables = signal('');
  readonly erreurCommande = signal('');
  readonly confirmation = signal<CommandeResponseDto | null>(null);
  readonly total = this.panierService.total;

  ngOnInit(): void {
    this.authenticated.set(Boolean(this.auth.getToken()));
    this.chargerMenu();
    if (this.authenticated()) {
      this.chargerTables();
    }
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
  }

  choisirTable(event: Event): void {
    const valeur = (event.target as HTMLSelectElement).value;
    this.tableSelectionnee.set(valeur ? Number(valeur) : null);
  }

  choisirModeCommande(mode: ModeCommande): void {
    this.modeCommande.set(mode);
    this.erreurCommande.set('');
    if (mode === 'A_EMPORTER') {
      this.tableSelectionnee.set(null);
    }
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
    if (this.panier().length === 0) {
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

    this.envoiEnCours.set(true);
    const tableRestaurant =
      modeCommande === 'SUR_PLACE' && tableId !== null ? { id: tableId } : null;
    this.commandeService
      .creerCommande({
        commentaire: null,
        modeCommande,
        tableRestaurant,
        ligneCommandes: this.panier().map((ligne) => ({
          quantite: ligne.quantite,
          plat: { id: ligne.plat.id },
        })),
      })
      .subscribe({
        next: (commande) => {
          this.confirmation.set(commande);
          this.panierService.vider();
          this.modeCommande.set(null);
          this.tableSelectionnee.set(null);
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

  libelleMode(mode: ModeCommande): string {
    return mode === 'SUR_PLACE' ? 'Sur place' : 'À emporter';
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
