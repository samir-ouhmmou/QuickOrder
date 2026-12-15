import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DashboardStats } from '../../core/Model/dashboard-stats';
import { CommandeRecente } from '../../core/Model/commande-recente';
import { PlatPopulaire } from '../../core/Model/plat-populaire';
import { EvolutionCommandes } from '../../core/Model/evolution-commandes';
import { API_BASE_URL } from '../../core/api';

@Injectable({
  providedIn: 'root',
})
export class AdminDashboardService {
  private http = inject(HttpClient);

  private url = `${API_BASE_URL}/admin/dashboard`;
  //Statistique generale
  getStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.url}/stats`);
  }
  //Derniere Commandes
  getCommandesRecentes(): Observable<CommandeRecente[]> {
    return this.http.get<CommandeRecente[]>(`${this.url}/commandes-recentes`);
  }
  //Plats populaires
  getPlatsPopulaire(): Observable<PlatPopulaire[]> {
    return this.http.get<PlatPopulaire[]>(`${this.url}/plats-populaires`);
  }
  //Êvolution des commandes
  getEvolutionCommande(jours: number = 30): Observable<EvolutionCommandes[]> {
    return this.http.get<EvolutionCommandes[]>(`${this.url}/evolution-commandes`, {
      params: { jours },
    });
  }
}
