export type PersonnelRole = 'GERANT' | 'CUISINIER' | 'SERVEUR' | 'CAISSIER';

export interface PersonnelRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  role: PersonnelRole;
}

export interface PersonnelResponse {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: PersonnelRole;
  actif: boolean;
}
