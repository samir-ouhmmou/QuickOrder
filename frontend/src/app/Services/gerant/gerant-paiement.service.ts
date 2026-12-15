import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';

export type EtatPaiement = 'EN_ATTENTE' | 'ACCEPTE' | 'REFUSE' | 'REMBOURSE';
export type ModePaiement = 'ESPECES' | 'CARTE';

export interface GerantPaiementDto {
  id: number;
  datePaiement: string;
  montant: number;
  mode: ModePaiement;
  etat: EtatPaiement;
  reference: string | null;
  commandeId: number | null;
  clientNom: string | null;
}

@Injectable({ providedIn: 'root' })
export class GerantPaiementService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/gerant/paiements`;

  getPaiements(): Observable<GerantPaiementDto[]> {
    return this.http.get<GerantPaiementDto[]>(this.apiUrl);
  }

  getPaiementsValides(): Observable<GerantPaiementDto[]> {
    return this.http.get<GerantPaiementDto[]>(`${this.apiUrl}/valides`);
  }

  getPaiementsEnAttente(): Observable<GerantPaiementDto[]> {
    return this.http.get<GerantPaiementDto[]>(`${this.apiUrl}/attente`);
  }
}
