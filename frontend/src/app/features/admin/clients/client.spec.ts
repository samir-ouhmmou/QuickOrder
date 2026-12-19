import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminClients } from './client';

describe('AdminClients', () => {
  let component: AdminClients;
  let fixture: ComponentFixture<AdminClients>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminClients],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminClients);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should load the list on init', () => {
    const data = [
      { id: 1, nom: 'Alami', prenom: 'Sara', email: 's@x.ma', actif: true, pointAchat: 5 },
    ];
    TestBed.inject(HttpTestingController).expectOne('/api/admin/clients').flush(data);

    expect(component.clients()).toEqual(data);
    expect(component.loading()).toBe(false);
  });
});
