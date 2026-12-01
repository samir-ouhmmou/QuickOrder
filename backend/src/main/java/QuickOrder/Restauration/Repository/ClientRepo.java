package QuickOrder.Restauration.Repository;

import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ClientRepo extends JpaRepository<Client,Long> {
    List<Client> findByRole(Role role);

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
}
