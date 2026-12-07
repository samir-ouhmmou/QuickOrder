import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HistoriqueCommandes } from './historique';

describe('HistoriqueCommandes', () => {
  let fixture: ComponentFixture<HistoriqueCommandes>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistoriqueCommandes],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HistoriqueCommandes);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('displays the client order history and each order status', async () => {
    fixture.detectChanges();
    httpMock.expectOne('http://localhost:8081/api/commande/mes-commandes').flush([
      {
        id: 18,
        dateCreation: '2026-12-01T10:30:00',
        etat: 'EN_PREPARATION',
        modeCommande: 'A_EMPORTER',
        montantTotal: 84,
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Commande n°18');
    expect(fixture.nativeElement.textContent).toContain('En préparation');
    expect(fixture.nativeElement.textContent).toContain('À emporter');
    expect(fixture.nativeElement.textContent).toContain('84');
    expect(fixture.nativeElement.querySelector('a[href="/paiement/18"]')).not.toBeNull();
  });

  it('shows an empty state when the client has no orders', async () => {
    fixture.detectChanges();
    httpMock.expectOne('http://localhost:8081/api/commande/mes-commandes').flush([]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aucune commande pour le moment');
  });
});
