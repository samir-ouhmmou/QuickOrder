import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/api';

export interface TableRestaurantDto {
  id: number;
  numero: number;
  capacite: number;
  etat?: 'LIBRE' | 'OCCUPEE' | 'RESERVEE';
}

export type ModeCommande = 'SUR_PLACE' | 'A_EMPORTER' | 'A_DOMICILE';

export interface CreateCommandeRequest {
  commentaire: string | null;
  modeCommande: ModeCommande;
  tableRestaurant: { id: number } | null;
  adresseLivraison: string | null;
  platOffertId: number | null;
  ligneCommandes: Array<{
    quantite: number;
    plat: { id: number };
  }>;
}

export interface CommandeResponseDto {
  id: number;
  dateCreation: string;
  etat: string;
  modeCommande: ModeCommande;
  montantTotal: number;
  adresseLivraison: string | null;
  repasOffert: boolean;
}

export interface CommandeTrackingEventDto {
  commandeId: number;
  etat: string;
  etapeClient: 'RECUE' | 'EN_PREPARATION' | 'PRETE' | 'TERMINEE' | 'ANNULEE';
  progression: number;
  modeCommande: ModeCommande | null;
  numeroTable: number | null;
  adresseLivraison: string | null;
  dateCreation: string;
  dateMiseAJour: string | null;
  montantTotal: number;
  messageNotification: string;
  estPrete: boolean;
  estTerminee: boolean;
}

export interface FideliteDto {
  points: number;
  repasOffertsDisponibles: number;
  pointsPourProchainRepas: number;
}

@Injectable({ providedIn: 'root' })
export class CommandeService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/commande`;

  getTablesDisponibles(): Observable<TableRestaurantDto[]> {
    return this.http.get<TableRestaurantDto[]>(`${API_BASE_URL}/table/disponibles`);
  }

  getTableByNumero(numero: number): Observable<TableRestaurantDto> {
    return this.http.get<TableRestaurantDto>(`${API_BASE_URL}/table/qr/${numero}`);
  }

  creerCommande(
    commande: CreateCommandeRequest,
    idempotencyKey?: string,
  ): Observable<CommandeResponseDto> {
    const headers = idempotencyKey
      ? new HttpHeaders({ 'Idempotency-Key': idempotencyKey })
      : undefined;
    return this.http.post<CommandeResponseDto>(this.apiUrl, commande, { headers });
  }

  getMesCommandes(): Observable<CommandeResponseDto[]> {
    return this.http.get<CommandeResponseDto[]>(`${this.apiUrl}/mes-commandes`);
  }

  getFidelite(): Observable<FideliteDto> {
    return this.http.get<FideliteDto>(`${this.apiUrl}/fidelite`);
  }

  getSuiviCommande(commandeId: number): Observable<CommandeTrackingEventDto> {
    return this.http.get<CommandeTrackingEventDto>(`${this.apiUrl}/${commandeId}/suivi`);
  }

  /**
   * Flux SSE authentifié (via fetch + Authorization Bearer pour ne jamais exposer le JWT dans l'URL).
   */
  async subscribeSuiviStream(
    commandeId: number,
    token: string,
    signal: AbortSignal,
    onEvent: (event: CommandeTrackingEventDto) => void,
    onError: (err: unknown) => void,
  ): Promise<void> {
    try {
      const response = await fetch(`${this.apiUrl}/${commandeId}/stream`, {
        method: 'GET',
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
        },
        signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`SSE HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() ?? '';

        for (const block of blocks) {
          const dataLines = block
            .split(/\r?\n/)
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());
          if (dataLines.length === 0) continue;
          try {
            const payload = JSON.parse(dataLines.join('\n')) as CommandeTrackingEventDto;
            onEvent(payload);
          } catch {
            // Ignorer les trames heartbeat/malformées
          }
        }
      }
    } catch (error) {
      if (!signal.aborted) {
        onError(error);
      }
    }
  }
}
