import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Personnel } from './personnel';

describe('Personnel', () => {
  let component: Personnel;
  let fixture: ComponentFixture<Personnel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Personnel],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Personnel);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should load the list on init', () => {
    const data = [
      { id: 1, nom: 'Alami', prenom: 'Sara', email: 's@x.ma', role: 'SERVEUR', actif: true },
    ];
    TestBed.inject(HttpTestingController).expectOne('/api/admin/utilisateurs').flush(data);

    expect(component.personnel()).toEqual(data);
    expect(component.loading()).toBe(false);
  });
});
