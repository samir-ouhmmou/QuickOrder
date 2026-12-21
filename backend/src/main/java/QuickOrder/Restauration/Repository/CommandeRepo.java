package QuickOrder.Restauration.Repository;

import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface CommandeRepo extends JpaRepository<Commande,Long> {
    List<Commande> findByClient_IdOrderByDateCreationDesc(Long clientId);
    Optional<Commande> findByIdempotencyKeyAndClient_Id(String idempotencyKey, Long clientId);
    long countByEtat(EtatCommande etat);

    @Query("""
        SELECT c
        FROM Commande c
        LEFT JOIN c.client cl
        WHERE (:etat IS NULL OR c.etat = :etat)
        AND (
            :keyword = ''
            OR CAST(c.id AS string) LIKE CONCAT('%', :keyword, '%')
            OR (cl IS NOT NULL AND (
                LOWER(cl.nom) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(cl.prenom) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(cl.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
            ))
        )
    """)
    Page<Commande> searchCommandesPage(
            @Param("etat") EtatCommande etat,
            @Param("keyword") String keyword,
            Pageable pageable
    );
    long countByDateCreationGreaterThanEqualAndDateCreationLessThan(
            LocalDateTime debut,
            LocalDateTime fin
    );
    // Calculer le chiffre d'affaires des commandes payées
    @Query("""
        SELECT COALESCE(SUM(c.montantTotal), 0)
        FROM Commande c
        WHERE c.etat = :etat
    """)
    BigDecimal calculerChiffreAffaires(@Param("etat") EtatCommande etat);

    // Récupérer les commandes récentes
    List<Commande> findTop5ByOrderByDateCreationDesc();

    // Récupérer les commandes sur une période
    List<Commande> findByDateCreationGreaterThanEqualAndDateCreationLessThan(
            LocalDateTime debut,
            LocalDateTime fin
    );
    @Query("""
    SELECT new QuickOrder.Restauration.Dto.Admin.CommandeRecenteDTO(
        c.id,
        CASE
            WHEN c.client IS NULL THEN 'Client inconnu'
            ELSE CONCAT(c.client.prenom, ' ', c.client.nom)
        END,
        c.dateCreation,
        c.montantTotal,
        c.etat
    )
    FROM Commande c
    ORDER BY c.dateCreation DESC
""")
    List<QuickOrder.Restauration.Dto.Admin.CommandeRecenteDTO>
    findCommandesRecentes(org.springframework.data.domain.Pageable pageable);


    // Plats les plus commandés
    @Query("""
    SELECT new QuickOrder.Restauration.Dto.Admin.PlatPopulaireDTO(
        p.id,
        p.nom,
        SUM(l.quantite)
    )
    FROM LigneCommande l
    JOIN l.plat p
    JOIN l.commande c
    WHERE c.etat <> QuickOrder.Restauration.Model.EtatCommande.ANNULEE
    GROUP BY p.id, p.nom
    ORDER BY SUM(l.quantite) DESC
""")
    List<QuickOrder.Restauration.Dto.Admin.PlatPopulaireDTO>
    findPlatsPopulaires(org.springframework.data.domain.Pageable pageable);
}
