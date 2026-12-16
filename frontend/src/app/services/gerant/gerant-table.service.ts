import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';

export type TableEtat = 'LIBRE' | 'OCCUPEE' | 'RESERVEE';

export interface TableRestaurantDto {
  id: number;
  numero: number;
  capacite: number;
  etat: TableEtat;
}

@Injectable({ providedIn: 'root' })
export class GerantTableService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/gerant/tables`;

  getTables(): Observable<TableRestaurantDto[]> {
    return this.http.get<TableRestaurantDto[]>(this.apiUrl);
  }

  createTable(numero: number, capacite: number): Observable<TableRestaurantDto> {
    return this.http.post<TableRestaurantDto>(this.apiUrl, { numero, capacite });
  }

  updateEtat(id: number, etat: TableEtat): Observable<TableRestaurantDto> {
    return this.http.patch<TableRestaurantDto>(`${this.apiUrl}/${id}/etat`, null, {
      params: { etat },
    });
  }
}
