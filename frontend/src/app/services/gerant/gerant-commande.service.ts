import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';

export type EtatCommande =
  | 'EN_ATTENTE'
  | 'EN_PREPARATION'
  | 'PRETE'
  | 'SERVIE'
  | 'PAYEE'
  | 'ANNULEE';

export interface LigneCommandeDTO {
  id: number;
  nomPlat: string;
  quantite: number;
  prixUnitaire: number;
  sousTotal: number;
}

export interface GerantCommandeDTO {
  id: number;
  dateCreation: string;
  etat: EtatCommande;
  montantTotal: number;
  commentaire: string | null;
  nomClient: string | null;
  numeroTable: number | null;
  lignes: LigneCommandeDTO[];
}

@Injectable({ providedIn: 'root' })
export class GerantCommandeService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/gerant/commandes`;

  getCommandes(): Observable<GerantCommandeDTO[]> {
    return this.http.get<GerantCommandeDTO[]>(this.url);
  }

  getCommandeById(id: number): Observable<GerantCommandeDTO> {
    return this.http.get<GerantCommandeDTO>(`${this.url}/${id}`);
  }

  confirmerCommande(id: number): Observable<GerantCommandeDTO> {
    return this.http.patch<GerantCommandeDTO>(`${this.url}/${id}/confirmer`, {});
  }

  annulerCommande(id: number): Observable<GerantCommandeDTO> {
    return this.http.patch<GerantCommandeDTO>(`${this.url}/${id}/annuler`, {});
  }

  changerStatut(id: number, statut: EtatCommande): Observable<GerantCommandeDTO> {
    return this.http.patch<GerantCommandeDTO>(`${this.url}/${id}/statut`, { statut });
  }
}
