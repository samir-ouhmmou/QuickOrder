import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  GerantTableService,
  TableEtat,
  TableRestaurantDto,
} from '../../../services/gerant/gerant-table.service';

type TableFeedback = { kind: 'success' | 'error'; text: string };

@Component({
  selector: 'app-gerant-tables',
  standalone: true,
  templateUrl: './tables.html',
  styleUrl: './tables.css',
})
export class GerantTables implements OnInit {
  private readonly tableService = inject(GerantTableService);

  readonly tables = signal<TableRestaurantDto[]>([]);
  readonly loading = signal(true);
  readonly updatingId = signal<number | null>(null);
  readonly feedback = signal<TableFeedback | null>(null);
  readonly search = signal('');
  readonly stateFilter = signal<TableEtat | ''>('');

  readonly filteredTables = computed(() => {
    const term = this.search().trim().toLocaleLowerCase('fr');
    const state = this.stateFilter();

    return this.tables().filter((table) => {
      const matchesTerm = `table ${table.numero} ${table.etat}`
        .toLocaleLowerCase('fr')
        .includes(term);
      return matchesTerm && (state === '' || table.etat === state);
    });
  });

  readonly counts = computed(() => ({
    libre: this.tables().filter((table) => table.etat === 'LIBRE').length,
    occupee: this.tables().filter((table) => table.etat === 'OCCUPEE').length,
    reservee: this.tables().filter((table) => table.etat === 'RESERVEE').length,
  }));

  ngOnInit(): void {
    this.loadTables();
  }

  loadTables(): void {
    this.loading.set(true);
    this.tableService.getTables().subscribe({
      next: (tables) => {
        this.tables.set(tables);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.feedback.set({
          kind: 'error',
          text: this.errorText(error, 'Impossible de charger les tables.'),
        });
      },
    });
  }

  updateEtat(table: TableRestaurantDto, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const etat = select.value as TableEtat;
    this.updatingId.set(table.id);
    this.feedback.set(null);

    this.tableService.updateEtat(table.id, etat).subscribe({
      next: (updated) => {
        this.tables.update((tables) =>
          tables.map((item) => item.id === updated.id ? updated : item),
        );
        this.updatingId.set(null);
        this.feedback.set({
          kind: 'success',
          text: `La table ${updated.numero} est maintenant ${this.stateLabel(updated.etat).toLocaleLowerCase('fr')}.`,
        });
      },
      error: (error: HttpErrorResponse) => {
        select.value = table.etat;
        this.updatingId.set(null);
        this.feedback.set({
          kind: 'error',
          text: this.errorText(error, 'Impossible de modifier l’état de la table.'),
        });
      },
    });
  }

  stateLabel(etat: TableEtat): string {
    return {
      LIBRE: 'Libre',
      OCCUPEE: 'Occupée',
      RESERVEE: 'Réservée',
    }[etat];
  }

  private errorText(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0) {
      return 'Le serveur est injoignable. Vérifiez votre connexion puis réessayez.';
    }
    if (error.status === 401 || error.status === 403) {
      return 'Votre session a expiré ou votre compte n’est pas autorisé à effectuer cette action.';
    }
    if (typeof error.error?.message === 'string') {
      return error.error.message;
    }
    return fallback;
  }
}
