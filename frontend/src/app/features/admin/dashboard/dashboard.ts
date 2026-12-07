import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';

import { AdminDashboardService } from '../../../services/admin/admin-dashboard.service';
import { Auth } from '../../../services/auth/auth';

import { DashboardStats } from '../../../core/Model/dashboard-stats';
import { CommandeRecente } from '../../../core/Model/commande-recente';
import { PlatPopulaire } from '../../../core/Model/plat-populaire';
import { EvolutionCommandes } from '../../../core/Model/evolution-commandes';

import { StatCard } from '../../../shared/stat-card/stat-card';
import { PageHeader } from '../../../shared/page-header/page-header';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [StatCard, PageHeader, CurrencyPipe, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {

  private readonly service = inject(AdminDashboardService);
  readonly firstName = inject(Auth).currentName().split(' ')[0];

  // Données reçues du backend
  readonly stats = signal<DashboardStats | null>(null);
  readonly commandes = signal<CommandeRecente[]>([]);
  readonly topPlats = signal<PlatPopulaire[]>([]);
  readonly evolution = signal<EvolutionCommandes[]>([]);

  // États de chargement
  readonly loading = signal(true);
  readonly error = signal(false);

  constructor() {
    this.loadDashboard();
  }

  // Charger toutes les données du Dashboard
  loadDashboard(): void {
    this.loading.set(true);
    this.error.set(false);

    forkJoin({
      stats: this.service.getStats(),
      commandes: this.service.getCommandesRecentes(),
      plats: this.service.getPlatsPopulaire(),
      evolution: this.service.getEvolutionCommande()
    }).subscribe({
      next: (data) => {
        this.stats.set(data.stats);
        this.commandes.set(data.commandes);
        this.topPlats.set(data.plats);
        this.evolution.set(data.evolution);

        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur chargement Dashboard :', err);
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  // Calculer la hauteur des barres du graphique
  barHeight(nombre: number): number {
    const valeurs = this.evolution().map(e => e.nombreCommandes);
    const maximum = Math.max(...valeurs, 1);

    return nombre === 0 ? 3 : Math.max(8, (nombre / maximum) * 145);
  }

  // Calculer le pourcentage des plats populaires
  platPourcentage(nombre: number): number {
    const valeurs = this.topPlats().map(p => p.nombreCommandes);
    const maximum = Math.max(...valeurs, 1);

    return (nombre / maximum) * 100;
  }

  // Traduire le statut de la commande
  statusLabel(statut: string): string {
    const labels: Record<string, string> = {
      EN_ATTENTE: 'En attente',
      EN_PREPARATION: 'En préparation',
      PRETE: 'Prête',
      SERVIE: 'Servie',
      PAYEE: 'Payée',
      ANNULEE: 'Annulée'
    };

    return labels[statut] ?? statut;
  }

  // Classe CSS selon le statut
  statusClass(statut: string): string {
    switch (statut) {
      case 'PAYEE':
      case 'SERVIE':
      case 'PRETE':
        return 'ok';

      case 'EN_ATTENTE':
      case 'EN_PREPARATION':
        return 'wait';

      case 'ANNULEE':
        return 'off';

      default:
        return 'off';
    }
  }
}
