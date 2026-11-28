import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';

export interface StockAlert {
  ingredientId: number;
  nom: string;
  quantiteStock: number;
  unite: string;
  seuilAlerte: number;
}

export interface GerantDashboardStats {
  commandesDuJour: number;
  commandesEnAttente: number;
  chiffreAffairesDuJour: number;
  tablesOccupees: number;
  alertesStock: StockAlert[];
}

@Injectable({ providedIn: 'root' })
export class GerantDashboardService {
  private readonly http = inject(HttpClient);

  getStats(): Observable<GerantDashboardStats> {
    return this.http.get<GerantDashboardStats>(`${API_BASE_URL}/gerant/dashboard`);
  }
}
