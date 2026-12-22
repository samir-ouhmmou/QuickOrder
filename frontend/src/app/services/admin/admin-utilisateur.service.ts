import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';
import { PageResponse } from '../../core/Model/page.model';
import { PersonnelRequest, PersonnelResponse } from '../../core/Model/personnel.model';

@Injectable({ providedIn: 'root' })
export class AdminUtilisateurService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/admin/utilisateurs`;

  getAllPersonnel(): Observable<PersonnelResponse[]> {
    return this.http.get<PersonnelResponse[]>(this.apiUrl);
  }

  getPersonnelPage(
    page = 0,
    size = 10,
    keyword = '',
    role = 'TOUS',
  ): Observable<PageResponse<PersonnelResponse>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (keyword.trim()) {
      params = params.set('keyword', keyword.trim());
    }
    if (role && role !== 'TOUS') {
      params = params.set('role', role);
    }
    return this.http.get<PageResponse<PersonnelResponse>>(`${this.apiUrl}/page`, { params });
  }

  ajouterPersonnel(request: PersonnelRequest): Observable<PersonnelResponse> {
    return this.http.post<PersonnelResponse>(this.apiUrl, request);
  }

  modifierPersonnel(id: number, request: PersonnelRequest): Observable<PersonnelResponse> {
    return this.http.put<PersonnelResponse>(`${this.apiUrl}/${id}`, request);
  }

  changerStatut(id: number, actif: boolean): Observable<PersonnelResponse> {
    return this.http.patch<PersonnelResponse>(`${this.apiUrl}/${id}/statut`, null, {
      params: { actif },
    });
  }

  supprimerPersonnel(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
