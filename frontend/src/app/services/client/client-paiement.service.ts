import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';

export type ModePaiement = 'ESPECES' | 'CARTE';
export type EtatPaiement = 'EN_ATTENTE' | 'ACCEPTE' | 'REFUSE' | 'REMBOURSE';

export interface PaiementDto {
  id: number;
  commandeId: number;
  montant: number;
  mode: ModePaiement;
  etat: EtatPaiement;
  datePaiement: string;
}

export interface PaiementContextDto {
  commandeId: number;
  montantTotal: number;
  modeCommande: 'SUR_PLACE' | 'A_EMPORTER' | 'A_DOMICILE' | null;
  adresseLivraison: string | null;
  etatCommande: string;
  paiement: PaiementDto | null;
}

export interface PaiementRequest {
  commandeId: number;
  mode: ModePaiement;
}

@Injectable({ providedIn: 'root' })
export class ClientPaiementService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/paiement`;

  getPaiementContext(commandeId: number): Observable<PaiementContextDto> {
    return this.http.get<PaiementContextDto>(`${this.apiUrl}/commande/${commandeId}`);
  }

  enregistrerMode(request: PaiementRequest, idempotencyKey?: string): Observable<PaiementDto> {
    const headers = idempotencyKey
      ? new HttpHeaders({ 'Idempotency-Key': idempotencyKey })
      : undefined;
    return this.http.post<PaiementDto>(this.apiUrl, request, { headers });
  }
}
