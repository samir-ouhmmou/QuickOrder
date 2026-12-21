package QuickOrder.Restauration.Repository;

import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Model.Utilisateur;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface UtilisateurRepo extends JpaRepository<Utilisateur,Long> {
    Optional<Utilisateur> findByEmail(String email);
    Optional<Utilisateur> findByEmailIgnoreCase(String email);
    boolean existsByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByRole(Role role);
    List<Utilisateur> findByRoleInOrderByNomAscPrenomAsc(Collection<Role> roles);

    @Query("""
        SELECT u
        FROM Utilisateur u
        WHERE u.role IN :roles
        AND (:role IS NULL OR u.role = :role)
        AND (
            :keyword = ''
            OR LOWER(u.nom) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(u.prenom) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
    """)
    Page<Utilisateur> searchPersonnelPage(
            @Param("roles") Collection<Role> roles,
            @Param("role") Role role,
            @Param("keyword") String keyword,
            Pageable pageable
    );
}
