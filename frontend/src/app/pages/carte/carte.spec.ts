import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Carte } from './carte';
import { vi } from 'vitest';

describe('Carte', () => {
  let component: Carte;
  let fixture: ComponentFixture<Carte>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Carte],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Carte);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  function loadCatalogue(): void {
    fixture.detectChanges();
    httpMock.expectOne('http://localhost:8081/api/category').flush([
      {
        id: 7,
        nom: 'Tajines',
        description: 'Nos tajines maison',
        active: true,
        disponible: true,
        nombresPlats: 2,
        imageUrl: null,
      },
      {
        id: 8,
        nom: 'Desserts',
        description: null,
        active: true,
        disponible: true,
        nombresPlats: 1,
        imageUrl: null,
      },
    ]);
    httpMock.expectOne('http://localhost:8081/api/plats').flush([
      {
        id: 12,
        nom: 'Tajine de poulet',
        description: 'Poulet aux olives',
        prix: 85,
        disponible: true,
        categorieId: 7,
        imageUrl: null,
      },
      {
        id: 13,
        nom: 'Tajine indisponible',
        description: null,
        prix: 70,
        disponible: false,
        categorieId: 7,
        imageUrl: null,
      },
      {
        id: 14,
        nom: 'Thé à la menthe',
        description: 'Thé frais',
        prix: 15,
        disponible: true,
        categorieId: 8,
        imageUrl: null,
      },
    ]);
  }

  it('loads categories and only displays available dishes', async () => {
    loadCatalogue();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(component.loading()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Tajines');
    expect(fixture.nativeElement.textContent).toContain('Tajine de poulet');
    expect(fixture.nativeElement.textContent).toContain('Thé à la menthe');
    expect(fixture.nativeElement.textContent).not.toContain('Tajine indisponible');
    expect(fixture.nativeElement.querySelector('.dish-card img').getAttribute('src')).toBe(
      '/images/plats/tajine.avif',
    );
    expect(fixture.nativeElement.querySelector('.dish-details').getAttribute('href')).toBe(
      '/plat/12',
    );
    expect(fixture.nativeElement.querySelector('.menu-cta').getAttribute('href')).toBe('/restaurant');
  });

  it('searches accent-insensitively and filters by category', async () => {
    loadCatalogue();
    await fixture.whenStable();

    component.searchTerm.set('the a la menthe');
    expect(component.filteredPlats().map((plat) => plat.id)).toEqual([14]);

    component.searchTerm.set('');
    component.selectCategory(7);
    expect(component.filteredPlats().map((plat) => plat.id)).toEqual([12]);
  });

  it('shows an error when the catalogue cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fixture.detectChanges();
    const categoriesRequest = httpMock.expectOne('http://localhost:8081/api/category');
    httpMock.expectOne('http://localhost:8081/api/plats').flush([]);
    categoriesRequest.error(new ProgressEvent('error'));
    await fixture.whenStable();
    expect(component.errorMessage()).toBeTruthy();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
  });
});
