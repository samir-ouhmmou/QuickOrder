import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AdminClientService } from '../../../services/admin/admin-client.service';

import { ClientResponse, ClientDetail } from '../../../core/Model/client.model';

@Component({
  selector: 'app-admin-clients',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './clients.html',
  styleUrl: './clients.css',
})
export class AdminClients implements OnInit {
  private clientService = inject(AdminClientService);

  clients = signal<ClientResponse[]>([]);
  selectedClient = signal<ClientDetail | null>(null);

  keyword = '';
  actifFilter: 'TOUS' | 'ACTIFS' | 'INACTIFS' = 'TOUS';
  readonly page = signal(0);
  readonly pageSize = 10;
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  loading = signal(false);
  loadingDetails = signal(false);
  errorMessage = signal('');

  ngOnInit(): void {
    this.loadClients();
  }

  // Charger une page de clients
  loadClients(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    const actif =
      this.actifFilter === 'TOUS' ? null : this.actifFilter === 'ACTIFS';

    this.clientService
      .getClientsPage(this.page(), this.pageSize, this.keyword, actif)
      .subscribe({
        next: (response) => {
          this.clients.set(response.content);
          this.totalElements.set(response.totalElements);
          this.totalPages.set(response.totalPages);
          this.loading.set(false);
        },
        error: (error) => {
          console.error('Erreur chargement clients:', error);
          this.errorMessage.set('Impossible de charger les clients.');
          this.loading.set(false);
        },
      });
  }

  // Rechercher un client
  search(): void {
    this.page.set(0);
    this.loadClients();
  }

  changeFilter(): void {
    this.page.set(0);
    this.loadClients();
  }

  previousPage(): void {
    if (this.page() > 0) {
      this.page.update((p) => p - 1);
      this.loadClients();
    }
  }

  nextPage(): void {
    if (this.page() + 1 < this.totalPages()) {
      this.page.update((p) => p + 1);
      this.loadClients();
    }
  }

  // Afficher les détails
  viewDetails(id: number): void {
    this.loadingDetails.set(true);

    this.clientService.getClientById(id).subscribe({
      next: (data) => {
        this.selectedClient.set(data);
        this.loadingDetails.set(false);
      },
      error: (error) => {
        console.error('Erreur détails client:', error);
        this.errorMessage.set('Impossible de récupérer les détails du client.');
        this.loadingDetails.set(false);
      },
    });
  }

  // Fermer la fenêtre détails
  closeDetails(): void {
    this.selectedClient.set(null);
  }

  // Réinitialiser la recherche
  resetSearch(): void {
    this.keyword = '';
    this.actifFilter = 'TOUS';
    this.page.set(0);
    this.loadClients();
  }

  // Nombre total de clients
  get totalClients(): number {
    return this.totalElements() || this.clients().length;
  }

  // Nombre de clients actifs
  get activeClients(): number {
    return this.clients().filter((client) => client.actif).length;
  }

  // Nombre de clients inactifs
  get inactiveClients(): number {
    return this.clients().filter((client) => !client.actif).length;
  }
}
