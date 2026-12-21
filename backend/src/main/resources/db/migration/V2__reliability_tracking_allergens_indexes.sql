-- Migration V2 : idempotence, suivi en temps réel, allergènes et index PostgreSQL

ALTER TABLE commande
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128),
    ADD COLUMN IF NOT EXISTS date_mise_a_jour TIMESTAMP;

-- Met à jour la contrainte CHECK générée par Hibernate pour inclure A_DOMICILE
ALTER TABLE commande DROP CONSTRAINT IF EXISTS commande_mode_commande_check;
ALTER TABLE commande ADD CONSTRAINT commande_mode_commande_check
    CHECK (mode_commande::text = ANY (ARRAY['SUR_PLACE'::character varying, 'A_EMPORTER'::character varying, 'A_DOMICILE'::character varying]::text[]));

CREATE UNIQUE INDEX IF NOT EXISTS uk_commande_idempotency_key
    ON commande (idempotency_key)
    WHERE idempotency_key IS NOT NULL;

UPDATE commande
SET date_mise_a_jour = date_creation
WHERE date_mise_a_jour IS NULL AND date_creation IS NOT NULL;

ALTER TABLE paiement
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(128);

CREATE UNIQUE INDEX IF NOT EXISTS uk_paiement_idempotency_key
    ON paiement (idempotency_key)
    WHERE idempotency_key IS NOT NULL;

ALTER TABLE plat
    ADD COLUMN IF NOT EXISTS allergenes TEXT,
    ADD COLUMN IF NOT EXISTS infos_importantes VARCHAR(500),
    ADD COLUMN IF NOT EXISTS temps_preparation_minutes INTEGER;

-- Index de performance (vérifier avec EXPLAIN ANALYZE avant d'ajouter un cache)
CREATE INDEX IF NOT EXISTS idx_commande_client_date
    ON commande (client_id, date_creation DESC);

CREATE INDEX IF NOT EXISTS idx_commande_etat_date
    ON commande (etat, date_creation DESC);

CREATE INDEX IF NOT EXISTS idx_commande_date
    ON commande (date_creation DESC);

CREATE INDEX IF NOT EXISTS idx_paiement_commande_date
    ON paiement (commande_id, date_paiement DESC);

CREATE INDEX IF NOT EXISTS idx_ligne_commande_commande
    ON ligne_commande (commande_id);

CREATE INDEX IF NOT EXISTS idx_plat_categorie_disponible
    ON plat (categorie_id, disponible);

CREATE INDEX IF NOT EXISTS idx_utilisateur_role_actif
    ON utilisateur (role, actif);

CREATE INDEX IF NOT EXISTS idx_table_restaurant_etat
    ON table_restaurant (etat);

CREATE UNIQUE INDEX IF NOT EXISTS uk_table_restaurant_numero
    ON table_restaurant (numero);
