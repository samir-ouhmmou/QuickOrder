import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Auth } from '../../../../services/auth/auth';
import { SuiviCommande } from './suivi';

describe('SuiviCommande', () => {
  let component: SuiviCommande;
  let fixture: ComponentFixture<SuiviCommande>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuiviCommande],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: Auth,
          useValue: {
            getToken: () => 'fake-jwt-token',
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '42' }),
            },
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SuiviCommande);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    component.ngOnDestroy();
    httpMock.verify();
  });

  it('loads order tracking snapshot and marks ready state accurately', () => {
    fixture.detectChanges();

    const req = httpMock.expectOne((r) => r.url.endsWith('/commande/42/suivi'));
    req.flush({
      commandeId: 42,
      etat: 'PRETE',
      etapeClient: 'PRETE',
      progression: 75,
      modeCommande: 'SUR_PLACE',
      numeroTable: 5,
      adresseLivraison: null,
      dateCreation: '2026-12-19T12:00:00',
      dateMiseAJour: '2026-12-19T12:15:00',
      montantTotal: 120,
      messageNotification: 'Votre commande n°42 est prête !',
      estPrete: true,
      estTerminee: false,
    });

    fixture.detectChanges();

    expect(component.suivi()?.etapeClient).toBe('PRETE');
    expect(component.activeStepIndex()).toBe(2);
    expect(component.isStepDone(0)).toBe(true);
    expect(component.isStepDone(1)).toBe(true);
    expect(component.isStepCurrent(2)).toBe(true);
    expect(component.isStepDone(3)).toBe(false);
  });
});
