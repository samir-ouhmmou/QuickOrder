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
  readonly createDialogOpen = signal(false);
  readonly creating = signal(false);
  readonly newNumero = signal<number | null>(null);
  readonly newCapacite = signal<number | null>(4);
  readonly qrTable = signal<TableRestaurantDto | null>(null);
  readonly qrCopied = signal(false);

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

  createTable(): void {
    const numero = Number(this.newNumero());
    const capacite = Number(this.newCapacite());
    if (!Number.isInteger(numero) || numero < 1 || !Number.isInteger(capacite) || capacite < 1) {
      this.feedback.set({ kind: 'error', text: 'Le numéro et la capacité doivent être des entiers supérieurs à zéro.' });
      return;
    }

    this.creating.set(true);
    this.feedback.set(null);
    this.tableService.createTable(numero, capacite).subscribe({
      next: (table) => {
        this.tables.update((tables) => [...tables, table].sort((a, b) => a.numero - b.numero));
        this.creating.set(false);
        this.createDialogOpen.set(false);
        this.newNumero.set(null);
        this.newCapacite.set(4);
        this.feedback.set({ kind: 'success', text: `La table ${table.numero} a été ajoutée.` });
      },
      error: (error: HttpErrorResponse) => {
        this.creating.set(false);
        this.feedback.set({
          kind: 'error',
          text: this.errorText(error, 'Impossible d’ajouter la table. Vérifiez que son numéro est unique.'),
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

  qrUrlFor(table: TableRestaurantDto): string {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/restaurant?table=${table.numero}`;
  }

  openQrModal(table: TableRestaurantDto): void {
    this.qrTable.set(table);
    this.qrCopied.set(false);
  }

  closeQrModal(): void {
    this.qrTable.set(null);
    this.qrCopied.set(false);
  }

  async copyQrUrl(table: TableRestaurantDto): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(this.qrUrlFor(table));
      this.qrCopied.set(true);
    }
  }

  printQrCard(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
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
