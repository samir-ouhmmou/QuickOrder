import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { Inscription } from './inscription';

describe('Inscription', () => {
  let fixture: ComponentFixture<Inscription>;
  let component: Inscription;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Inscription],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Inscription);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  function remplir(motDePasse = 'motdepasse1', confirmation = motDePasse): void {
    component.form.setValue({
      prenom: 'Sara',
      nom: 'Alaoui',
      email: 'sara@exemple.ma',
      motDePasse,
      confirmation,
    });
  }

  it("n'envoie rien si le formulaire est invalide ou si les mots de passe diffèrent", () => {
    component.submit();
    remplir('motdepasse1', 'autrechose1');
    component.submit();
    remplir('court');
    component.submit();

    httpMock.expectNone('/api/auth/register');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('entre 8 et 72 caractères');
  });

  it('crée le compte sans la confirmation puis renvoie vers la connexion avec l’email', () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    remplir();
    component.submit();

    const requete = httpMock.expectOne('/api/auth/register');
    expect(requete.request.method).toBe('POST');
    expect(requete.request.body).toEqual({
      prenom: 'Sara',
      nom: 'Alaoui',
      email: 'sara@exemple.ma',
      motDePasse: 'motdepasse1',
    });
    requete.flush({ id: 21, email: 'sara@exemple.ma' }, { status: 201, statusText: 'Created' });

    expect(navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { inscrit: 1, email: 'sara@exemple.ma' },
    });
  });

  it('signale un email déjà utilisé et propose de se connecter', () => {
    remplir();
    component.submit();
    httpMock
      .expectOne('/api/auth/register')
      .flush({ message: 'Un compte existe déjà avec cet email.' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    const alerte = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alerte.textContent).toContain('Un compte existe déjà');
    expect(alerte.querySelector('a').getAttribute('href')).toBe('/login?email=sara@exemple.ma');
  });
});
