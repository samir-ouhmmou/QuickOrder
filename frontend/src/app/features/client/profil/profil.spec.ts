import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProfilClient } from './profil';

describe('ProfilClient', () => {
  let fixture: ComponentFixture<ProfilClient>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfilClient],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfilClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads the profile and updates only the name and first name', async () => {
    fixture.detectChanges();
    httpMock.expectOne('http://localhost:8081/api/utilisateur/profil').flush({
      nom: 'Client',
      prenom: 'Test',
      email: 'client@example.com',
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.profilForm.getRawValue()).toEqual({
      nom: 'Client',
      prenom: 'Test',
    });

    fixture.componentInstance.profilForm.setValue({ nom: 'Nouveau', prenom: 'Prénom' });
    fixture.componentInstance.modifierProfil();
    const request = httpMock.expectOne('http://localhost:8081/api/utilisateur/profil');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ nom: 'Nouveau', prenom: 'Prénom' });
    request.flush({
      nom: 'Nouveau',
      prenom: 'Prénom',
      email: 'client@example.com',
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.profil()?.email).toBe('client@example.com');
    expect(fixture.nativeElement.textContent).toContain('Votre profil a été mis à jour.');
  });
});
