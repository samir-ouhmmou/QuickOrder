import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CategoryDto, CategoryService } from '../../services/category.service';
import { I18nService } from '../../services/i18n.service';
import { PlatDto, PlatService } from '../../services/plat.service';

interface CategoryCard {
  id: number;
  title: string;
  description: string | null;
  imageUrl: string | null;
  plats: PlatDto[];
}

@Component({
  selector: 'app-carte',
  imports: [RouterLink],
  standalone: true,
  templateUrl: './carte.html',
  styleUrl: './carte.css',
})
export class Carte implements OnInit {
  private readonly categoryService = inject(CategoryService);
  private readonly platService = inject(PlatService);
  readonly i18n = inject(I18nService);

  categories = signal<CategoryDto[]>([]);
  plats = signal<PlatDto[]>([]);
  searchTerm = signal('');
  loading = signal(true);
  errorMessage = signal('');
  private availablePlats = computed(() => {
    const categoryIds = new Set(this.categories().map((category) => category.id));
    return this.plats().filter(
      (plat) =>
        plat.disponible === true && plat.categorieId !== null && categoryIds.has(plat.categorieId),
    );
  });
  /** Les catégories d'abord : seules celles qui ont au moins un plat disponible sont proposées. */
  categoryCards = computed<CategoryCard[]>(() =>
    this.categories()
      .map((category) => ({
        id: category.id,
        title: category.nom,
        description: category.description,
        imageUrl: category.imageUrl,
        plats: this.availablePlats().filter((plat) => plat.categorieId === category.id),
      }))
      .filter((card) => card.plats.length > 0),
  );
  /** Recherche dans toute la carte : remplace la liste des catégories dès qu'un terme est saisi. */
  filteredPlats = computed(() => {
    const searchTerm = this.normalize(this.searchTerm().trim());
    return this.availablePlats().filter((plat) =>
      this.normalize(`${plat.nom} ${plat.description ?? ''}`).includes(searchTerm),
    );
  });

  ngOnInit(): void {
    forkJoin({
      categories: this.categoryService.getCategories(),
      plats: this.platService.getPlats(),
    }).subscribe({
      next: ({ categories, plats }) => {
        this.categories.set(
          categories.filter(
            (category) => category.active !== false && category.disponible !== false,
          ),
        );
        this.plats.set(plats);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('Erreur lors du chargement du catalogue.', error);
        this.loading.set(false);
        this.errorMessage.set('Impossible de charger le catalogue. Veuillez réessayer plus tard.');
      },
    });
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  imageFor(plat: PlatDto): string {
    if (plat.imageUrl) return plat.imageUrl;

    const normalizedName = this.normalize(plat.nom);
    if (normalizedName.includes('tajine')) return '/images/plats/tajine.avif';
    if (normalizedName.includes('couscous')) return '/images/plats/conscous.avif';
    if (normalizedName.includes('pastilla') || normalizedName.includes('briouate')) {
      return '/images/plats/pastilla.avif';
    }
    if (normalizedName.includes('the') || normalizedName.includes('jus')) {
      return '/images/plats/na3na3.avif';
    }

    return '/images/hero.jpg';
  }

  categoryImage(card: CategoryCard): string {
    return card.imageUrl || this.imageFor(card.plats[0]);
  }

  categoryName(categoryId: number | null): string {
    return this.categories().find((category) => category.id === categoryId)?.nom ?? '';
  }

  formatPrice(price: number | null): string {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(price ?? 0);
  }

  clearFilters(): void {
    this.searchTerm.set('');
  }

  private normalize(value: string): string {
    return value
      .toLocaleLowerCase('fr')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');
  }
}
