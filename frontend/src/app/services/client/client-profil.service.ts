import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../core/api';

export interface ClientProfilDto {
  nom: string;
  prenom: string;
  email: string;
}

export interface ModifierClientProfilRequest {
  nom: string;
  prenom: string;
}

@Injectable({ providedIn: 'root' })
export class ClientProfilService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_BASE_URL}/utilisateur/profil`;

  getProfil(): Observable<ClientProfilDto> {
    return this.http.get<ClientProfilDto>(this.apiUrl);
  }

  modifierProfil(request: ModifierClientProfilRequest): Observable<ClientProfilDto> {
    return this.http.put<ClientProfilDto>(this.apiUrl, request);
  }
}
