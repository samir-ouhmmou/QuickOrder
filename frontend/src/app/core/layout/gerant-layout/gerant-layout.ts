import { Component, HostListener, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

interface GerantNavLink {
  label: string;
  path: string;
}

@Component({
  selector: 'app-gerant-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './gerant-layout.html',
  styleUrl: './gerant-layout.css',
})
export class GerantLayout {
  scrolled = signal(false);
  menuOpen = signal(false);

  links: GerantNavLink[] = [
    { label: 'Tableau de bord', path: '/gerant/dashboard' },
    { label: 'Carte & Plats', path: '/gerant' },
    { label: 'Commandes', path: '/gerant/commandes' },
  ];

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
}
