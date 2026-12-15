package QuickOrder.Restauration.Repository;

import QuickOrder.Restauration.Model.Paiement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PaiementRepo extends JpaRepository<Paiement, Long> {
}
