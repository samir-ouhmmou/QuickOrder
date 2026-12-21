package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Dto.CommandeTrackingEventDto;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.ModeCommande;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CommandeTrackingServiceTest {

    private final CommandeTrackingService service = new CommandeTrackingService();

    @Test
    void mapsAllOrderStatesToClientTrackingSteps() {
        assertStep(EtatCommande.EN_ATTENTE, "RECUE", 25, false, false);
        assertStep(EtatCommande.EN_PREPARATION, "EN_PREPARATION", 50, false, false);
        assertStep(EtatCommande.PRETE, "PRETE", 75, true, false);
        assertStep(EtatCommande.SERVIE, "TERMINEE", 100, false, true);
        assertStep(EtatCommande.PAYEE, "TERMINEE", 100, false, true);
        assertStep(EtatCommande.ANNULEE, "ANNULEE", 0, false, true);
    }

    @Test
    void removesEmitterImmediatelyWhenOrderIsAlreadyFinished() {
        Commande commande = order(22L, EtatCommande.PAYEE);

        SseEmitter emitter = service.subscribe(commande);

        assertEquals(0, service.activeSubscriberCount(22L));
        assertTrue(emitter != null);
    }

    @Test
    void tracksActiveSubscriberWhileOrderIsInProgress() {
        Commande commande = order(23L, EtatCommande.EN_PREPARATION);

        service.subscribe(commande);
        assertEquals(1, service.activeSubscriberCount(23L));

        commande.setEtat(EtatCommande.PAYEE);
        service.notifyStatusChanged(commande);
        assertEquals(0, service.activeSubscriberCount(23L));
    }

    private void assertStep(
            EtatCommande etat,
            String expectedStep,
            int expectedProgress,
            boolean expectedReady,
            boolean expectedFinished
    ) {
        CommandeTrackingEventDto event = service.toEvent(order(10L, etat));
        assertEquals(expectedStep, event.etapeClient());
        assertEquals(expectedProgress, event.progression());
        assertEquals(expectedReady, event.estPrete());
        assertEquals(expectedFinished, event.estTerminee());
        if (!expectedFinished) {
            assertFalse(event.estTerminee());
        }
    }

    private static Commande order(Long id, EtatCommande etat) {
        Commande c = new Commande();
        c.setId(id);
        c.setEtat(etat);
        c.setModeCommande(ModeCommande.A_EMPORTER);
        c.setMontantTotal(new BigDecimal("50.00"));
        return c;
    }
}
