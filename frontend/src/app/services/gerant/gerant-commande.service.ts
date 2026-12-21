import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';
import { PageResponse } from '../../core/Model/page.model';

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
  gratuite: boolean;
}

export interface GerantCommandeDTO {
  id: number;
  dateCreation: string;
  etat: EtatCommande;
  montantTotal: number;
  commentaire: string | null;
  modeCommande: 'SUR_PLACE' | 'A_EMPORTER' | 'A_DOMICILE' | null;
  adresseLivraison: string | null;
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

  getCommandesPage(
    page = 0,
    size = 10,
    etat: EtatCommande | 'TOUTES' = 'TOUTES',
    keyword = '',
  ): Observable<PageResponse<GerantCommandeDTO>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (etat && etat !== 'TOUTES') {
      params = params.set('etat', etat);
    }
    if (keyword.trim()) {
      params = params.set('keyword', keyword.trim());
    }
    return this.http.get<PageResponse<GerantCommandeDTO>>(`${this.url}/page`, { params });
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
