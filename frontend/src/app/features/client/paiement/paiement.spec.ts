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

  it('validates the simulated card locally, then pays without sending card data', async () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/paiement/commande/42').flush({
      commandeId: 42,
      montantTotal: 125.5,
      modeCommande: 'A_EMPORTER',
      etatCommande: 'EN_ATTENTE',
      paiement: null,
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('125,50');
    expect(fixture.nativeElement.textContent).toContain('aucun paiement réel n’est effectué ici');

    const component = fixture.componentInstance;
    component.choisirMode('CARTE');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.card-form input').length).toBe(4);

    const carte = { titulaire: 'Client Test', numero: '4242 4242 4242 4242', expiration: '12/99', cvc: '123' };
    for (const invalide of [{ numero: '4242' }, { expiration: '13/99' }, { expiration: '01/20' }, { cvc: '12' }]) {
      component.carteForm.setValue({ ...carte, ...invalide });
      component.enregistrerPaiement();
      httpMock.expectNone('/api/paiement');
    }

    component.carteForm.setValue(carte);
    component.enregistrerPaiement();
    const request = httpMock.expectOne('/api/paiement');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ commandeId: 42, mode: 'CARTE' });
    request.flush({
      id: 9,
      commandeId: 42,
      montant: 125.5,
      mode: 'CARTE',
      etat: 'ACCEPTE',
      datePaiement: '2026-12-06T14:30:00',
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.commande()?.paiement?.etat).toBe('ACCEPTE');
    expect(fixture.nativeElement.textContent).toContain('Paiement accepté');
    expect(fixture.nativeElement.textContent).toContain('Carte bancaire');
    expect(component.carteForm.value.numero).toBe('');
  });

  it('requires a payment mode before sending a request', async () => {
    fixture.detectChanges();
    httpMock.expectOne('/api/paiement/commande/42').flush({
      commandeId: 42,
      montantTotal: 125.5,
      modeCommande: 'SUR_PLACE',
      etatCommande: 'EN_ATTENTE',
      paiement: null,
    });
    await fixture.whenStable();

    fixture.componentInstance.enregistrerPaiement();

    expect(fixture.componentInstance.errorMessage()).toBe('Choisissez un mode de paiement.');
    httpMock.expectNone('/api/paiement');
  });
});
