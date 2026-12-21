package QuickOrder.Restauration.Repository;

import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ClientRepo extends JpaRepository<Client,Long> {
    List<Client> findByRole(Role role);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Client c WHERE c.id = :id")
    java.util.Optional<Client> findByIdForUpdate(@Param("id") Long id);

    // Rechercher un client par nom, prénom ou email
    @Query("""
        SELECT c
        FROM Client c
        WHERE c.role = :role
        AND (
            LOWER(c.nom) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.prenom) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
    """)
    List<Client> rechercherClients(
            @Param("role") Role role,
            @Param("keyword") String keyword
    );

    @Query("""
        SELECT c
        FROM Client c
        WHERE c.role = :role
        AND (:actif IS NULL OR c.actif = :actif)
        AND (
            :keyword = ''
            OR LOWER(c.nom) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.prenom) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
    """)
    Page<Client> searchClientsPage(
            @Param("role") Role role,
            @Param("actif") Boolean actif,
            @Param("keyword") String keyword,
            Pageable pageable
    );
}
