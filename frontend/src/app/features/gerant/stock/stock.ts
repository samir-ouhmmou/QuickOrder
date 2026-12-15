import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  GerantStockService,
  CreateStockIngredientRequest,
  StockIngredientDto,
  StockMouvementDto,
} from '../../../services/gerant/gerant-stock.service';

@Component({
  selector: 'app-gerant-stock',
  standalone: true,
  templateUrl: './stock.html',
  styleUrl: './stock.css',
})
export class GerantStock implements OnInit {
  private readonly stockService = inject(GerantStockService);

  readonly ingredients = signal<StockIngredientDto[]>([]);
  readonly mouvements = signal<StockMouvementDto[]>([]);
  readonly loading = signal(true);
  readonly addingId = signal<number | null>(null);
  readonly search = signal('');
  readonly stockFilter = signal<'all' | 'faible'>('all');
  readonly feedback = signal<{ kind: 'success' | 'error'; text: string } | null>(null);
  readonly addDialogIngredient = signal<StockIngredientDto | null>(null);
  readonly addQuantity = signal(1);
  readonly addMotif = signal('');
  readonly createDialogOpen = signal(false);
  readonly creatingIngredient = signal(false);
  readonly newIngredient = signal<CreateStockIngredientRequest>({
    nom: '',
    unit: 'kg',
    quantiteStock: 0,
    seuilAlert: 0,
  });

  readonly filteredIngredients = computed(() => {
    const term = this.search().trim().toLocaleLowerCase('fr');
    return this.ingredients().filter((ingredient) =>
      `${ingredient.nom} ${ingredient.unit}`.toLocaleLowerCase('fr').includes(term)
      && (this.stockFilter() === 'all' || ingredient.stockFaible),
    );
  });

  readonly lowStockCount = computed(() =>
    this.ingredients().filter((ingredient) => ingredient.stockFaible).length,
  );

  ngOnInit(): void {
    this.loadStock();
    this.loadMouvements();
  }

  loadStock(): void {
    this.loading.set(true);
    this.stockService.getIngredients().subscribe({
      next: (ingredients) => {
        this.ingredients.set(ingredients);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.feedback.set({ kind: 'error', text: this.errorText(error) });
      },
    });
  }

  loadMouvements(): void {
    this.stockService.getMouvements().subscribe({
      next: (mouvements) => this.mouvements.set(mouvements),
      error: (error: HttpErrorResponse) =>
        this.feedback.set({ kind: 'error', text: this.errorText(error) }),
    });
  }

  openAddDialog(ingredient: StockIngredientDto): void {
    this.addDialogIngredient.set(ingredient);
    this.addQuantity.set(1);
    this.addMotif.set('');
  }

  updateNewIngredient<K extends keyof CreateStockIngredientRequest>(
    key: K,
    value: CreateStockIngredientRequest[K],
  ): void {
    this.newIngredient.update((ingredient) => ({ ...ingredient, [key]: value }));
  }

  createIngredient(): void {
    const request = this.newIngredient();
    if (!request.nom.trim() || !request.unit.trim()
      || !Number.isInteger(request.quantiteStock) || request.quantiteStock < 0
      || !Number.isInteger(request.seuilAlert) || request.seuilAlert < 0) {
      this.feedback.set({ kind: 'error', text: 'Renseignez le nom, l’unité et des quantités valides (zéro ou plus).' });
      return;
    }

    this.creatingIngredient.set(true);
    this.stockService.createIngredient({ ...request, nom: request.nom.trim(), unit: request.unit.trim() }).subscribe({
      next: (ingredient) => {
        this.ingredients.update((items) => [...items, ingredient].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')));
        this.creatingIngredient.set(false);
        this.createDialogOpen.set(false);
        this.newIngredient.set({ nom: '', unit: 'kg', quantiteStock: 0, seuilAlert: 0 });
        this.feedback.set({ kind: 'success', text: `${ingredient.nom} a été ajouté au stock.` });
        this.loadMouvements();
      },
      error: (error: HttpErrorResponse) => {
        this.creatingIngredient.set(false);
        this.feedback.set({ kind: 'error', text: this.errorText(error) });
      },
    });
  }

  submitQuantity(): void {
    const ingredient = this.addDialogIngredient();
    const quantite = Number(this.addQuantity());
    if (!ingredient || !Number.isInteger(quantite) || quantite < 1) {
      this.feedback.set({ kind: 'error', text: 'La quantité doit être un nombre entier supérieur à zéro.' });
      return;
    }

    this.addingId.set(ingredient.id);
    this.stockService.ajouterQuantite(ingredient.id, {
      quantite,
      motif: this.addMotif(),
    }).subscribe({
      next: (updated) => {
        this.ingredients.update((items) =>
          items.map((item) => item.id === updated.id ? updated : item),
        );
        this.addingId.set(null);
        this.addDialogIngredient.set(null);
        this.feedback.set({
          kind: 'success',
          text: `Stock de ${updated.nom} augmenté à ${updated.quantiteStock} ${updated.unit}.`,
        });
        this.loadMouvements();
      },
      error: (error: HttpErrorResponse) => {
        this.addingId.set(null);
        this.feedback.set({ kind: 'error', text: this.errorText(error) });
      },
    });
  }

  formatDate(value: string): string {
    if (!value) return '';
    return new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  private errorText(error: HttpErrorResponse): string {
    if (error.status === 0) return 'Le serveur est injoignable.';
    if (error.status === 401 || error.status === 403) return 'Votre session n’est pas autorisée.';
    if (typeof error.error?.message === 'string') return error.error.message;
    return 'Une erreur est survenue lors de la gestion du stock.';
  }
}
