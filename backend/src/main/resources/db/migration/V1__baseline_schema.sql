-- Migration V1 : schéma de référence QuickOrder (PostgreSQL 16)
-- Ce fichier sert de baseline versionnée (compatible Flyway).
-- En environnement existant initialisé par Hibernate ddl-auto=update, exécuter avec baseline-on-migrate=true.

CREATE TABLE IF NOT EXISTS utilisateur (
    id BIGSERIAL PRIMARY KEY,
    nom VARCHAR(255),
    prenom VARCHAR(255),
    email VARCHAR(255) NOT NULL UNIQUE,
    mot_de_pass VARCHAR(255) NOT NULL,
    role VARCHAR(50),
    actif BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS client (
    user_id BIGINT PRIMARY KEY REFERENCES utilisateur(id),
    point_achat INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS categorie (
    id BIGSERIAL PRIMARY KEY,
    nom VARCHAR(255),
    description TEXT,
    active BOOLEAN DEFAULT TRUE,
    disponible BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS plat (
    id BIGSERIAL PRIMARY KEY,
    nom VARCHAR(255),
    description TEXT,
    prix NUMERIC(19, 2),
    image_url TEXT,
    disponible BOOLEAN DEFAULT TRUE,
    categorie_id BIGINT REFERENCES categorie(id)
);

CREATE TABLE IF NOT EXISTS table_restaurant (
    id BIGSERIAL PRIMARY KEY,
    numero INTEGER NOT NULL,
    capacite INTEGER NOT NULL,
    etat VARCHAR(50) DEFAULT 'LIBRE'
);

CREATE TABLE IF NOT EXISTS commande (
    id BIGSERIAL PRIMARY KEY,
    date_creation TIMESTAMP,
    etat VARCHAR(50),
    mode_commande VARCHAR(50),
    montant_total NUMERIC(19, 2),
    commentaire VARCHAR(255),
    adresse_livraison VARCHAR(500),
    points_fidelite_utilises INTEGER DEFAULT 0,
    table_restaurant_id BIGINT REFERENCES table_restaurant(id),
    client_id BIGINT REFERENCES client(user_id)
);

CREATE TABLE IF NOT EXISTS ligne_commande (
    id BIGSERIAL PRIMARY KEY,
    quantite INTEGER NOT NULL,
    prix_unitaire NUMERIC(19, 2),
    sous_total NUMERIC(19, 2),
    gratuite BOOLEAN DEFAULT FALSE,
    plat_id BIGINT REFERENCES plat(id),
    commande_id BIGINT REFERENCES commande(id)
);

CREATE TABLE IF NOT EXISTS paiement (
    id BIGSERIAL PRIMARY KEY,
    date_paiement TIMESTAMP NOT NULL,
    montant NUMERIC(10, 2) NOT NULL,
    mode VARCHAR(50) NOT NULL,
    etat VARCHAR(50) NOT NULL,
    reference VARCHAR(255),
    commande_id BIGINT NOT NULL REFERENCES commande(id)
);
