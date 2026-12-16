import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Plats } from './plat';
import { PanierService } from '../../services/panier.service';

describe('Plats', () => {
  let fixture: ComponentFixture<Plats>;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Plats],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ categoryId: '7' })),
            snapshot: {
              queryParamMap: convertToParamMap({ category: 'Tajines' }),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Plats);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads and displays plats for the selected category', async () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/plats/categorie/7').flush([
      {
        id: 12,
        nom: 'Tajine de poulet',
        description: 'Poulet aux olives',
        prix: 85,
        disponible: true,
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Tajines');
    expect(fixture.nativeElement.textContent).toContain('Tajine de poulet');
    expect(fixture.nativeElement.textContent).toContain('85 MAD');
    expect(fixture.nativeElement.querySelector('.dish-card img').getAttribute('src')).toBe(
      '/images/plats/tajine.avif',
    );
    expect(fixture.nativeElement.querySelector('.dish-card img').getAttribute('alt')).toBe(
      'Tajine de poulet',
    );
  });

  it('selects a matching dish image and uses a fallback for other dishes', () => {
    expect(fixture.componentInstance.imageFor('Couscous marocain')).toBe(
      '/images/plats/conscous.avif',
    );
    expect(fixture.componentInstance.imageFor('Thé à la menthe')).toBe(
      '/images/plats/na3na3.avif',
    );
    expect(fixture.componentInstance.imageFor('Briouates au fromage')).toBe(
      '/images/plats/pastilla.avif',
    );
    expect(fixture.componentInstance.imageFor('Plat personnalisé', '/images/plat-personnalise.jpg')).toBe(
      '/images/plat-personnalise.jpg',
    );
    expect(fixture.componentInstance.imageFor('Salade marocaine')).toBe('/images/hero.jpg');
  });

  it('adds an available dish to the cart and updates its count', async () => {
    sessionStorage.setItem('quickorder_token', 'test-token');
    fixture.detectChanges();
    httpMock.expectOne('/api/plats/categorie/7').flush([
      {
        id: 12,
        nom: 'Tajine de poulet',
        description: 'Poulet aux olives',
        prix: 85,
        disponible: true,
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.btn-ajout').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.badge').textContent.trim()).toBe('1');
    expect(fixture.componentInstance.panier()).toHaveLength(1);
    // Même panier que la page /restaurant (service partagé).
    expect(TestBed.inject(PanierService).lignes()[0]).toEqual(expect.objectContaining({ quantite: 1 }));
  });

  it('requires login before adding a dish and returns to the category after login', async () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/plats/categorie/7').flush([
      {
        id: 12,
        nom: 'Tajine de poulet',
        description: 'Poulet aux olives',
        prix: 85,
        disponible: true,
      },
    ]);
    await fixture.whenStable();
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.nativeElement.querySelector('.btn-ajout').click();

    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: router.url },
    });
    expect(fixture.componentInstance.panier()).toHaveLength(0);
  });
});
