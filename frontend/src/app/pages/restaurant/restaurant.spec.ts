import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Restaurant } from './restaurant';

describe('Restaurant', () => {
  let fixture: ComponentFixture<Restaurant>;
  let httpMock: HttpTestingController;

  const categories = [
    {
      id: 4,
      nom: 'Tajines',
      description: null,
      active: true,
      disponible: true,
      nombresPlats: 2,
    },
  ];

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Restaurant],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Restaurant);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('shows only available dishes and updates the cart quantities and total', async () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/category').flush(categories);
    httpMock.expectOne('/api/plats/categorie/4').flush([
      {
        id: 12,
        nom: 'Tajine disponible',
        description: null,
        prix: 35,
        disponible: true,
        imageUrl: '/images/djaj.jpg',
      },
      { id: 13, nom: 'Tajine indisponible', description: null, prix: 50, disponible: false },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Tajine disponible');
    expect(fixture.nativeElement.textContent).not.toContain('Tajine indisponible');
    expect(fixture.nativeElement.querySelector('.dish__image').getAttribute('src')).toBe(
      '/images/djaj.jpg',
    );

    const plat = fixture.componentInstance.categories()[0].plats[0];
    fixture.componentInstance.ajouter(plat);
    fixture.componentInstance.ajouter(plat);
    expect(fixture.componentInstance.quantite(plat.id)).toBe(2);
    expect(fixture.componentInstance.total()).toBe(70);

    fixture.componentInstance.diminuer(plat.id);
    expect(fixture.componentInstance.quantite(plat.id)).toBe(1);
    expect(fixture.componentInstance.total()).toBe(35);
  });

  it('sends dish ids and quantities, then displays the creation confirmation', async () => {
    sessionStorage.setItem('quickorder_token', 'client-token');
    fixture.detectChanges();
    httpMock.expectOne('/api/category').flush(categories);
    httpMock.expectOne('/api/table/disponibles').flush([
      { id: 3, numero: 3, capacite: 4 },
    ]);
    httpMock.expectOne('/api/commande/fidelite').flush({
      points: 0,
      repasOffertsDisponibles: 0,
      pointsPourProchainRepas: 10,
    });
    httpMock.expectOne('/api/plats/categorie/4').flush([
      { id: 12, nom: 'Tajine disponible', description: null, prix: 35, disponible: true },
    ]);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.ajouter(component.categories()[0].plats[0]);
    component.ajouter(component.categories()[0].plats[0]);
    component.choisirModeCommande('SUR_PLACE');
    component.tableSelectionnee.set(3);
    component.creerCommande();

    const request = httpMock.expectOne('/api/commande');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      commentaire: null,
      modeCommande: 'SUR_PLACE',
      tableRestaurant: { id: 3 },
      adresseLivraison: null,
      platOffertId: null,
      ligneCommandes: [{ quantite: 2, plat: { id: 12 } }],
    });
    request.flush({
      id: 42,
      dateCreation: '2026-11-18T12:00:00',
      etat: 'EN_ATTENTE',
      modeCommande: 'SUR_PLACE',
      montantTotal: 70,
      adresseLivraison: null,
      repasOffert: false,
    });
    fixture.detectChanges();

    expect(component.confirmation()?.id).toBe(42);
    expect(component.panier()).toEqual([]);
    expect(component.modeCommande()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Commande n°42 enregistrée (Sur place).');
    expect(fixture.nativeElement.querySelector('a[href="/paiement/42"]')).not.toBeNull();
  });

  it('shows backend errors when order creation fails', async () => {
    sessionStorage.setItem('quickorder_token', 'client-token');
    fixture.detectChanges();
    httpMock.expectOne('/api/category').flush(categories);
    httpMock.expectOne('/api/table/disponibles').flush([]);
    httpMock.expectOne('/api/commande/fidelite').flush({
      points: 0,
      repasOffertsDisponibles: 0,
      pointsPourProchainRepas: 10,
    });
    httpMock.expectOne('/api/plats/categorie/4').flush([
      { id: 12, nom: 'Tajine disponible', description: null, prix: 35, disponible: true },
    ]);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.ajouter(component.categories()[0].plats[0]);
    component.choisirModeCommande('A_EMPORTER');
    component.creerCommande();
    httpMock
      .expectOne('/api/commande')
      .flush({ detail: 'Le plat n’est plus disponible.' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(component.erreurCommande()).toBe('Le plat n’est plus disponible.');
    expect(fixture.nativeElement.textContent).toContain('Le plat n’est plus disponible.');
  });

  it('requires an order mode and a table for on-site orders', async () => {
    sessionStorage.setItem('quickorder_token', 'client-token');
    fixture.detectChanges();
    httpMock.expectOne('/api/category').flush(categories);
    httpMock.expectOne('/api/table/disponibles').flush([
      { id: 3, numero: 3, capacite: 4 },
    ]);
    httpMock.expectOne('/api/commande/fidelite').flush({
      points: 0,
      repasOffertsDisponibles: 0,
      pointsPourProchainRepas: 10,
    });
    httpMock.expectOne('/api/plats/categorie/4').flush([
      { id: 12, nom: 'Tajine disponible', description: null, prix: 35, disponible: true },
    ]);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.ajouter(component.categories()[0].plats[0]);
    component.creerCommande();
    expect(component.erreurCommande()).toBe('Choisissez un mode de commande.');

    component.choisirModeCommande('SUR_PLACE');
    component.creerCommande();
    expect(component.erreurCommande()).toBe('Choisissez une table pour manger sur place.');
    httpMock.expectNone('/api/commande');

    component.choisirModeCommande('A_EMPORTER');
    component.creerCommande();
    const request = httpMock.expectOne('/api/commande');
    expect(request.request.body.modeCommande).toBe('A_EMPORTER');
    expect(request.request.body.tableRestaurant).toBeNull();
    request.flush({
      id: 43,
      dateCreation: '2026-11-18T12:00:00',
      etat: 'EN_ATTENTE',
      modeCommande: 'A_EMPORTER',
      montantTotal: 35,
      adresseLivraison: null,
      repasOffert: false,
    });
  });

  it('creates a free home-delivery reward order with the required address', async () => {
    sessionStorage.setItem('quickorder_token', 'client-token');
    fixture.detectChanges();
    httpMock.expectOne('/api/category').flush(categories);
    httpMock.expectOne('/api/table/disponibles').flush([]);
    httpMock.expectOne('/api/commande/fidelite').flush({
      points: 10,
      repasOffertsDisponibles: 1,
      pointsPourProchainRepas: 10,
    });
    httpMock.expectOne('/api/plats/categorie/4').flush([
      { id: 12, nom: 'Tajine offert', description: null, prix: 35, disponible: true },
    ]);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.choisirModeCommande('A_DOMICILE');
    component.adresseLivraison = '  10 rue Atlas  ';
    component.platOffertId.set(12);
    component.creerCommande();

    const request = httpMock.expectOne('/api/commande');
    expect(request.request.body).toEqual({
      commentaire: null,
      modeCommande: 'A_DOMICILE',
      tableRestaurant: null,
      adresseLivraison: '10 rue Atlas',
      platOffertId: 12,
      ligneCommandes: [],
    });
    request.flush({
      id: 45,
      dateCreation: '2026-12-19T12:00:00',
      etat: 'EN_ATTENTE',
      modeCommande: 'A_DOMICILE',
      montantTotal: 0,
      adresseLivraison: '10 rue Atlas',
      repasOffert: true,
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.fidelite()?.points).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('Livraison à domicile');
    expect(fixture.nativeElement.textContent).toContain('aucun paiement n’est nécessaire');
  });

  it('requires an address for home delivery', async () => {
    sessionStorage.setItem('quickorder_token', 'client-token');
    fixture.detectChanges();
    httpMock.expectOne('/api/category').flush(categories);
    httpMock.expectOne('/api/table/disponibles').flush([]);
    httpMock.expectOne('/api/commande/fidelite').flush({
      points: 0,
      repasOffertsDisponibles: 0,
      pointsPourProchainRepas: 10,
    });
    httpMock.expectOne('/api/plats/categorie/4').flush([
      { id: 12, nom: 'Tajine', description: null, prix: 35, disponible: true },
    ]);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.ajouter(component.categories()[0].plats[0]);
    component.choisirModeCommande('A_DOMICILE');
    component.creerCommande();

    expect(component.erreurCommande()).toBe('Saisissez une adresse pour la livraison à domicile.');
    httpMock.expectNone('/api/commande');
  });

  it('sends an Idempotency-Key header on order creation and reuses it on retry', async () => {
    sessionStorage.setItem('quickorder_token', 'client-token');
    fixture.detectChanges();
    httpMock.expectOne('/api/category').flush(categories);
    httpMock.expectOne('/api/table/disponibles').flush([]);
    httpMock.expectOne('/api/commande/fidelite').flush({
      points: 0,
      repasOffertsDisponibles: 0,
      pointsPourProchainRepas: 10,
    });
    httpMock.expectOne('/api/plats/categorie/4').flush([
      { id: 12, nom: 'Tajine', description: null, prix: 35, disponible: true, allergenes: 'Gluten' },
    ]);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.ajouter(component.categories()[0].plats[0]);
    component.choisirModeCommande('A_EMPORTER');

    component.creerCommande();
    const firstReq = httpMock.expectOne('/api/commande');
    const firstKey = firstReq.request.headers.get('Idempotency-Key');
    expect(firstKey).toBeTruthy();
    firstReq.flush({ message: 'Erreur temporaire' }, { status: 503, statusText: 'Unavailable' });

    component.creerCommande();
    const retryReq = httpMock.expectOne('/api/commande');
    expect(retryReq.request.headers.get('Idempotency-Key')).toBe(firstKey);
    retryReq.flush({
      id: 99,
      dateCreation: '2026-12-19T12:00:00',
      etat: 'EN_ATTENTE',
      modeCommande: 'A_EMPORTER',
      montantTotal: 35,
      adresseLivraison: null,
      repasOffert: false,
    });
  });

  it('preselects the table when arriving via a QR code query parameter', async () => {
    const route = TestBed.inject(ActivatedRoute);
    Object.defineProperty(route.snapshot, 'queryParamMap', {
      value: convertToParamMap({ table: '7' }),
      configurable: true,
    });
    fixture.detectChanges();

    httpMock.expectOne('/api/category').flush(categories);
    httpMock.expectOne('/api/table/qr/7').flush({ id: 70, numero: 7, capacite: 4, etat: 'LIBRE' });
    httpMock.expectOne('/api/plats/categorie/4').flush([]);
    await fixture.whenStable();

    expect(fixture.componentInstance.qrTableNumero()).toBe(7);
    expect(fixture.componentInstance.modeCommande()).toBe('SUR_PLACE');
    expect(fixture.componentInstance.tableSelectionnee()).toBe(70);
  });
});
