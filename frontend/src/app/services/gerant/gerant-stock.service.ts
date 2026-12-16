import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';

export interface StockIngredientDto {
  id: number;
  nom: string;
  unit: string;
  quantiteStock: number;
  seuilAlert: number;
  stockFaible: boolean;
}

export interface StockMouvementDto {
  id: number;
  dateMouvement: string;
  type: 'ENTREE' | 'SORTIE';
  quantite: number;
  motif: string;
  ingredientId: number;
  ingredientNom: string;
}

export interface StockAddRequest {
  quantite: number;
  motif: string;
}

export interface CreateStockIngredientRequest {
  nom: string;
  unit: string;
  quantiteStock: number;
  seuilAlert: number;
}

@Injectable({ providedIn: 'root' })
export class GerantStockService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/gerant/stock`;

  getIngredients(): Observable<StockIngredientDto[]> {
    return this.http.get<StockIngredientDto[]>(this.apiUrl);
  }

  createIngredient(request: CreateStockIngredientRequest): Observable<StockIngredientDto> {
    return this.http.post<StockIngredientDto>(this.apiUrl, request);
  }

  getStocksFaibles(): Observable<StockIngredientDto[]> {
    return this.http.get<StockIngredientDto[]>(`${this.apiUrl}/faibles`);
  }

  getMouvements(): Observable<StockMouvementDto[]> {
    return this.http.get<StockMouvementDto[]>(`${this.apiUrl}/mouvements`);
  }

  ajouterQuantite(id: number, request: StockAddRequest): Observable<StockIngredientDto> {
    return this.http.post<StockIngredientDto>(`${this.apiUrl}/${id}/ajouter`, request);
  }
}
