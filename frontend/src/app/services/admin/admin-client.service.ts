import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';
import { ClientDetail, ClientResponse } from '../../core/Model/client.model';
import { PageResponse } from '../../core/Model/page.model';

@Injectable({ providedIn: 'root' })
export class AdminClientService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/admin/clients`;

  getAllClients(): Observable<ClientResponse[]> {
    return this.http.get<ClientResponse[]>(this.apiUrl);
  }

  getClientsPage(
    page = 0,
    size = 10,
    keyword = '',
    actif: boolean | null = null,
  ): Observable<PageResponse<ClientResponse>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (keyword.trim()) {
      params = params.set('keyword', keyword.trim());
    }
    if (actif !== null) {
      params = params.set('actif', actif);
    }
    return this.http.get<PageResponse<ClientResponse>>(`${this.apiUrl}/page`, { params });
  }

  searchClients(keyword: string): Observable<ClientResponse[]> {
    return this.http.get<ClientResponse[]>(`${this.apiUrl}/search`, {
      params: { keyword },
    });
  }

  getClientById(id: number): Observable<ClientDetail> {
    return this.http.get<ClientDetail>(`${this.apiUrl}/${id}`);
  }
}
