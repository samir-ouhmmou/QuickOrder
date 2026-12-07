import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Paiement } from './paiement';

describe('Paiement', () => {
  let fixture: ComponentFixture<Paiement>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.setItem('quickorder_token', 'client-token');
    await TestBed.configureTestingModule({
      imports: [Paiement],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ commandeId: '42' }),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Paiement);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('records the selected method and displays the pending, non-confirmed status', async () => {
    fixture.detectChanges();
    httpMock.expectOne('http://localhost:8081/api/paiement/commande/42').flush({
      commandeId: 42,
      montantTotal: 125.5,
      modeCommande: 'A_EMPORTER',
      etatCommande: 'EN_ATTENTE',
      paiement: null,
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('125,50');
    expect(fixture.nativeElement.textContent).toContain('Aucun paiement réel n’est effectué ici.');

    fixture.componentInstance.choisirMode('CARTE');
    fixture.componentInstance.enregistrerPaiement();
    const request = httpMock.expectOne('http://localhost:8081/api/paiement');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ commandeId: 42, mode: 'CARTE' });
    request.flush({
      id: 9,
      commandeId: 42,
      montant: 125.5,
      mode: 'CARTE',
      etat: 'EN_ATTENTE',
      datePaiement: '2026-12-06T14:30:00',
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.commande()?.paiement?.etat).toBe('EN_ATTENTE');
    expect(fixture.nativeElement.textContent).toContain('En attente — aucun paiement confirmé');
    expect(fixture.nativeElement.textContent).toContain('Carte bancaire');
  });

  it('requires a payment mode before sending a request', async () => {
    fixture.detectChanges();
    httpMock.expectOne('http://localhost:8081/api/paiement/commande/42').flush({
      commandeId: 42,
      montantTotal: 125.5,
      modeCommande: 'SUR_PLACE',
      etatCommande: 'EN_ATTENTE',
      paiement: null,
    });
    await fixture.whenStable();

    fixture.componentInstance.enregistrerPaiement();

    expect(fixture.componentInstance.errorMessage()).toBe('Choisissez un mode de paiement.');
    httpMock.expectNone('http://localhost:8081/api/paiement');
  });
});
