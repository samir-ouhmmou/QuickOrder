import { Injectable, computed, signal } from '@angular/core';
import { PlatDto } from './plat.service';

export interface LignePanier {
  plat: PlatDto;
  quantite: number;
}

/**
 * Panier partagé entre les pages d'une catégorie (/plats/:id) et la page de commande (/restaurant).
 * shortcut: panier en mémoire, perdu si la page est rechargée ; le persister (sessionStorage) si besoin.
 */
@Injectable({ providedIn: 'root' })
export class PanierService {
  readonly lignes = signal<LignePanier[]>([]);
  readonly total = computed(() =>
    this.lignes().reduce((somme, ligne) => somme + (ligne.plat.prix ?? 0) * ligne.quantite, 0),
  );
  readonly nombreArticles = computed(() =>
    this.lignes().reduce((somme, ligne) => somme + ligne.quantite, 0),
  );

  ajouter(plat: PlatDto): void {
    this.lignes.update((lignes) =>
      lignes.some((ligne) => ligne.plat.id === plat.id)
        ? lignes.map((ligne) =>
            ligne.plat.id === plat.id ? { ...ligne, quantite: ligne.quantite + 1 } : ligne,
          )
        : [...lignes, { plat, quantite: 1 }],
    );
  }

  diminuer(platId: number): void {
    this.lignes.update((lignes) =>
      lignes
        .map((ligne) =>
          ligne.plat.id === platId ? { ...ligne, quantite: ligne.quantite - 1 } : ligne,
        )
        .filter((ligne) => ligne.quantite > 0),
    );
  }

  retirer(platId: number): void {
    this.lignes.update((lignes) => lignes.filter((ligne) => ligne.plat.id !== platId));
  }

  quantite(platId: number): number {
    return this.lignes().find((ligne) => ligne.plat.id === platId)?.quantite ?? 0;
  }

  vider(): void {
    this.lignes.set([]);
  }
}
