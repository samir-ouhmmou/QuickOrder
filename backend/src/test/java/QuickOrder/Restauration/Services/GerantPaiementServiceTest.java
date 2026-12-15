package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Dto.GerantPaiementDto;
import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.ModePaiement;
import QuickOrder.Restauration.Model.Paiement;
import QuickOrder.Restauration.Repository.PaiementRepo;
import QuickOrder.Restauration.Services.Gerant.GerantPaiementServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GerantPaiementServiceTest {
    @Mock
    private PaiementRepo paiementRepo;

    @InjectMocks
    private GerantPaiementServiceImpl paiementService;

    @Test
    void filtersAcceptedPaymentsAndSortsNewestFirst() {
        Paiement oldAccepted = paiement(1L, EtatPaiement.ACCEPTE, LocalDateTime.of(2026, 1, 1, 10, 0));
        Paiement pending = paiement(2L, EtatPaiement.EN_ATTENTE, LocalDateTime.of(2026, 1, 3, 10, 0));
        Paiement newAccepted = paiement(3L, EtatPaiement.ACCEPTE, LocalDateTime.of(2026, 1, 2, 10, 0));
        when(paiementRepo.findAll()).thenReturn(List.of(oldAccepted, pending, newAccepted));

        List<GerantPaiementDto> result = paiementService.getPaiementsValides();

        assertEquals(2, result.size());
        assertEquals(3L, result.get(0).id());
        assertEquals(1L, result.get(1).id());
    }

    @Test
    void listsOnlyPendingPayments() {
        Paiement accepted = paiement(1L, EtatPaiement.ACCEPTE, LocalDateTime.now());
        Paiement pending = paiement(2L, EtatPaiement.EN_ATTENTE, LocalDateTime.now());
        when(paiementRepo.findAll()).thenReturn(List.of(accepted, pending));

        List<GerantPaiementDto> result = paiementService.getPaiementsEnAttente();

        assertEquals(1, result.size());
        assertEquals(EtatPaiement.EN_ATTENTE, result.get(0).etat());
    }

    private Paiement paiement(Long id, EtatPaiement etat, LocalDateTime date) {
        Paiement paiement = new Paiement();
        paiement.setId(id);
        paiement.setDatePaiement(date);
        paiement.setMontant(new BigDecimal("125.50"));
        paiement.setMode(ModePaiement.CARTE);
        paiement.setEtat(etat);
        return paiement;
    }
}
