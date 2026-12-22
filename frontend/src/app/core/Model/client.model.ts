export interface ClientResponse {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  actif: boolean;
  pointAchat: number;
}

export interface ClientDetail extends ClientResponse {
  nombreCommandes: number;
}
