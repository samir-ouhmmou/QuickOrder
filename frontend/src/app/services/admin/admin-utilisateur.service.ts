import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PersonnelRequest, PersonnelResponse } from '../../core/Model/personnel.model';
import { API_BASE_URL } from '../../core/api';

// shortcut: AdminUtilisateurController est encore vide, ces URL sont provisoires ; à aligner quand l'API existera.
@Injectable({
  providedIn: 'root',
})
export class AdminUtilisateurService {
  private http = inject(HttpClient);

  private url = `${API_BASE_URL}/admin/utilisateurs`;

  getAllPersonnel(): Observable<PersonnelResponse[]> {
    return this.http.get<PersonnelResponse[]>(this.url);
  }

  ajouterPersonnel(request: PersonnelRequest): Observable<PersonnelResponse> {
    return this.http.post<PersonnelResponse>(this.url, request);
  }

  modifierPersonnel(id: number, request: PersonnelRequest): Observable<PersonnelResponse> {
    return this.http.put<PersonnelResponse>(`${this.url}/${id}`, request);
  }

  changerStatut(id: number, actif: boolean): Observable<PersonnelResponse> {
    return this.http.patch<PersonnelResponse>(`${this.url}/${id}/statut`, { actif });
  }

  supprimerPersonnel(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
