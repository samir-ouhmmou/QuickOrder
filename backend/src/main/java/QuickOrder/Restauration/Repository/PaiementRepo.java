package QuickOrder.Restauration.Repository;

import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.Paiement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface PaiementRepo extends JpaRepository<Paiement, Long> {
    Optional<Paiement> findFirstByCommande_IdOrderByDatePaiementDesc(Long commandeId);
    Optional<Paiement> findByIdempotencyKeyAndCommande_Client_Id(String idempotencyKey, Long clientId);

    @Query("select coalesce(sum(p.montant), 0) from Paiement p "
            + "where p.datePaiement >= :debut and p.datePaiement < :fin "
            + "and p.etat = :etat")
    BigDecimal sumAcceptedAmountBetween(
            @Param("debut") LocalDateTime debut,
            @Param("fin") LocalDateTime fin,
            @Param("etat") EtatPaiement etat
    );
}
