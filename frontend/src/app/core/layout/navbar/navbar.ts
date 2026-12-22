import { Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../../services/auth/auth';
import { AppLang, I18nService, TranslationKey } from '../../../services/i18n.service';

interface NavLink {
  key: TranslationKey;
  path: string;
  fragment?: string;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  readonly auth = inject(Auth);
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  scrolled = signal(false);
  menuOpen = signal(false);

  links: NavLink[] = [
    { key: 'nav.about', path: '/', fragment: 'about' },
    { key: 'nav.menus', path: '/carte' },
    { key: 'nav.services', path: '/', fragment: 'services' },
    { key: 'nav.reserve', path: '/restaurant' },
    { key: 'nav.gallery', path: '/', fragment: 'gallery' },
    { key: 'nav.testimonials', path: '/', fragment: 'testimonials' },
  ];

  setLang(lang: AppLang): void {
    this.i18n.setLang(lang);
  }

  // Le listener n'est exécuté que dans le navigateur, donc compatible SSR
  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 40);
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}