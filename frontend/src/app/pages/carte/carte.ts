import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CategoryDto, CategoryService } from '../../services/category.service';
import { PlatDto, PlatService } from '../../services/plat.service';

interface CategoryOption {
  id: number;
  title: string;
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

  categories = signal<CategoryOption[]>([]);
  plats = signal<PlatDto[]>([]);
  searchTerm = signal('');
  selectedCategoryId = signal<number | null>(null);
  loading = signal(true);
  errorMessage = signal('');
  filteredPlats = computed(() => {
    const searchTerm = this.normalize(this.searchTerm().trim());
    const selectedCategoryId = this.selectedCategoryId();
    const categoryIds = new Set(this.categories().map((category) => category.id));

    return this.plats().filter((plat) => {
      if (plat.disponible !== true || plat.categorieId === null || !categoryIds.has(plat.categorieId)) {
        return false;
      }
      if (selectedCategoryId !== null && plat.categorieId !== selectedCategoryId) {
        return false;
      }

      const searchableText = this.normalize(`${plat.nom} ${plat.description ?? ''}`);
      return searchableText.includes(searchTerm);
    });
  });

  ngOnInit(): void {
    forkJoin({
      categories: this.categoryService.getCategories(),
      plats: this.platService.getPlats(),
    }).subscribe({
      next: ({ categories, plats }) => {
        this.categories.set(
          categories
            .filter((category) => category.active !== false && category.disponible !== false)
            .map((category) => this.toCard(category)),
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

  selectCategory(categoryId: number | null): void {
    this.selectedCategoryId.set(categoryId);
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

  categoryName(categoryId: number | null): string {
    return this.categories().find((category) => category.id === categoryId)?.title ?? '';
  }

  formatPrice(price: number | null): string {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(price ?? 0);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.selectedCategoryId.set(null);
  }

  private toCard(category: CategoryDto): CategoryOption {
    return {
      id: category.id,
      title: category.nom,
    };
  }

  private normalize(value: string): string {
    return value
      .toLocaleLowerCase('fr')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }
}