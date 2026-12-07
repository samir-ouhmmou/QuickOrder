import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GerantDashboard } from './dashboard';

describe('GerantDashboard', () => {
  let fixture: ComponentFixture<GerantDashboard>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GerantDashboard],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GerantDashboard);
  });

  afterEach(() => httpTesting.verify());

  it('displays daily operations and low-stock alerts from the dashboard API', () => {
    fixture.detectChanges();

    const request = httpTesting.expectOne((req) => req.url.endsWith('/gerant/dashboard'));
    expect(request.request.method).toBe('GET');
    request.flush({
      commandesDuJour: 7,
      commandesEnAttente: 3,
      chiffreAffairesDuJour: 420.5,
      tablesOccupees: 4,
      alertesStock: [
        {
          ingredientId: 8,
          nom: 'Tomates',
          quantiteStock: 2,
          unite: 'kg',
          seuilAlerte: 5,
        },
      ],
    });

    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Commandes du jour');
    expect(text).toContain('420.5');
    expect(text).toContain('Tomates');
    expect(text).toContain('À réapprovisionner');
  });
});
