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
  loading = signal(false);
  loadingDetails = signal(false);
  errorMessage = signal('');

  ngOnInit(): void {
    this.loadClients();
  }

  // Charger tous les clients
  loadClients(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.clientService.getAllClients().subscribe({
      next: (data) => {
        this.clients.set(data);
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
    const value = this.keyword.trim();

    if (!value) {
      this.loadClients();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.clientService.searchClients(value).subscribe({
      next: (data) => {
        this.clients.set(data);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Erreur recherche:', error);
        this.errorMessage.set('Erreur lors de la recherche.');
        this.loading.set(false);
      },
    });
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
    this.loadClients();
  }

  // Nombre total de clients
  get totalClients(): number {
    return this.clients().length;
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
