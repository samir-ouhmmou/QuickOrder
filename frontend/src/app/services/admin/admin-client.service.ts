import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ClientDetail, ClientResponse } from '../../core/Model/client.model';
import { API_BASE_URL } from '../../core/api';

@Injectable({
  providedIn: 'root',
})
export class AdminClientService {
  private http = inject(HttpClient);

  private url = `${API_BASE_URL}/admin/clients`;

  getAllClients(): Observable<ClientResponse[]> {
    return this.http.get<ClientResponse[]>(this.url);
  }

  searchClients(keyword: string): Observable<ClientResponse[]> {
    return this.http.get<ClientResponse[]>(`${this.url}/search`, { params: { keyword } });
  }

  getClientById(id: number): Observable<ClientDetail> {
    return this.http.get<ClientDetail>(`${this.url}/${id}`);
  }
}
