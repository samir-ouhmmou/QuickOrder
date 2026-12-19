import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Auth } from '../../../services/auth/auth';
import { Navbar } from './navbar';

describe('Navbar', () => {
  const clear = () => {
    localStorage.clear();
    sessionStorage.clear();
  };
  beforeEach(clear);
  afterEach(clear);

  it('replaces the login button with logout as soon as the session changes', async () => {
    TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: '**', children: [] }]),
      ],
    });
    const fixture = TestBed.createComponent(Navbar);
    // Pas de detectChanges manuel ensuite : la barre doit se mettre à jour toute seule.
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const text = () => fixture.nativeElement.textContent as string;
    expect(text()).toContain('Se connecter');

    TestBed.inject(Auth).login('client@test.local', 'secret', false).subscribe();
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.url.endsWith('/auth/login'))
      .flush({ token: 'a.b.c', role: 'CLIENT', prenom: 'Client', nom: 'Test' });
    await fixture.whenStable();
    expect(text()).not.toContain('Se connecter');
    expect(text()).toContain('Mes commandes');

    (fixture.nativeElement.querySelector('button.btn-accent') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(TestBed.inject(Auth).getToken()).toBeNull();
    expect(text()).toContain('Se connecter');
  });
});
