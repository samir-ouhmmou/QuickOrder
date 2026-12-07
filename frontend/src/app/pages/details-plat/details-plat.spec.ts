import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { DetailsPlat } from './details-plat';

describe('DetailsPlat', () => {
  let fixture: ComponentFixture<DetailsPlat>;
  let httpMock: HttpTestingController;
  let routeParamMap: BehaviorSubject<ParamMap>;

  beforeEach(async () => {
    routeParamMap = new BehaviorSubject(convertToParamMap({ id: '12' }));
    await TestBed.configureTestingModule({
      imports: [DetailsPlat],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: routeParamMap.asObservable() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DetailsPlat);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('loads the dish name, description, price, availability, and image', async () => {
    fixture.detectChanges();
    httpMock.expectOne('http://localhost:8081/api/plats/12').flush({
      id: 12,
      nom: 'Tajine de poulet',
      description: 'Poulet aux olives',
      prix: 85,
      disponible: true,
      categorieId: 7,
      imageUrl: '/images/djaj.jpg',
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Tajine de poulet');
    expect(fixture.nativeElement.textContent).toContain('Poulet aux olives');
    expect(fixture.nativeElement.textContent).toContain('85');
    expect(fixture.nativeElement.textContent).toContain('Disponible');
    expect(fixture.nativeElement.querySelector('.dish-image img').getAttribute('src')).toBe(
      '/images/djaj.jpg',
    );
  });

  it('shows unavailable and missing-value states', async () => {
    fixture.detectChanges();
    httpMock.expectOne('http://localhost:8081/api/plats/12').flush({
      id: 12,
      nom: 'Tajine indisponible',
      description: null,
      prix: null,
      disponible: false,
      categorieId: 7,
      imageUrl: null,
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Indisponible');
    expect(fixture.nativeElement.textContent).toContain('Prix non renseigné');
    expect(fixture.nativeElement.textContent).toContain('Aucune description disponible.');
  });

  it('rejects an invalid dish ID without calling the API', async () => {
    routeParamMap.next(convertToParamMap({ id: 'invalid' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Ce plat est invalide.');
    httpMock.expectNone(() => true);
  });
});
