package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.ModePaiement;
import QuickOrder.Restauration.Model.Paiement;
import QuickOrder.Restauration.Repository.CommandeRepo;
import QuickOrder.Restauration.Repository.PaiementRepo;
import QuickOrder.Restauration.Services.Gerant.GerantCommandeServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GerantCommandeServiceTest {

    @Mock
    private CommandeRepo commandeRepo;

    @Mock
    private PaiementRepo paiementRepo;

    @InjectMocks
    private GerantCommandeServiceImpl service;

    @Test
    void marquerPayeeAccepteLePaiementEnregistreParLeClient() {
        Commande commande = commande(EtatCommande.SERVIE);
        Paiement paiement = new Paiement();
        paiement.setMode(ModePaiement.ESPECES);
        paiement.setEtat(EtatPaiement.EN_ATTENTE);
        LocalDateTime dateChoixMode = LocalDateTime.now().minusHours(1);
        paiement.setDatePaiement(dateChoixMode);
        when(commandeRepo.findById(5L)).thenReturn(Optional.of(commande));
        when(paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(5L)).thenReturn(Optional.of(paiement));
        when(commandeRepo.save(commande)).thenReturn(commande);

        service.changerStatut(5L, EtatCommande.PAYEE);

        assertEquals(EtatPaiement.ACCEPTE, paiement.getEtat());
        assertTrue(paiement.getDatePaiement().isAfter(dateChoixMode));
        assertEquals(EtatCommande.PAYEE, commande.getEtat());
        verify(paiementRepo).save(paiement);
    }

    @Test
    void marquerPayeeSansModeDePaiementEstRefuse() {
        Commande commande = commande(EtatCommande.SERVIE);
        when(commandeRepo.findById(5L)).thenReturn(Optional.of(commande));
        when(paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(5L)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> service.changerStatut(5L, EtatCommande.PAYEE));

        assertEquals(EtatCommande.SERVIE, commande.getEtat());
        verify(commandeRepo, never()).save(any());
    }

    @Test
    void lesAutresStatutsNeTouchentPasAuPaiement() {
        Commande commande = commande(EtatCommande.EN_PREPARATION);
        when(commandeRepo.findById(5L)).thenReturn(Optional.of(commande));
        when(commandeRepo.save(commande)).thenReturn(commande);

        service.changerStatut(5L, EtatCommande.PRETE);

        assertEquals(EtatCommande.PRETE, commande.getEtat());
        verify(paiementRepo, never()).findFirstByCommande_IdOrderByDatePaiementDesc(any());
    }

    @Test
    void marquerPayeeConserveLaDateDUnPaiementDejaValide() {
        Commande commande = commande(EtatCommande.SERVIE);
        LocalDateTime dateEncaissement = LocalDateTime.now().minusHours(1);
        Paiement paiement = paiementAccepte(dateEncaissement);
        when(commandeRepo.findById(5L)).thenReturn(Optional.of(commande));
        when(paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(5L)).thenReturn(Optional.of(paiement));
        when(commandeRepo.save(commande)).thenReturn(commande);

        service.changerStatut(5L, EtatCommande.PAYEE);

        assertEquals(dateEncaissement, paiement.getDatePaiement());
        assertEquals(EtatCommande.PAYEE, commande.getEtat());
    }

    @Test
    void annulerUneCommandePayeeALAvanceRembourseLePaiement() {
        Commande commande = commande(EtatCommande.EN_PREPARATION);
        Paiement paiement = paiementAccepte(LocalDateTime.now());
        when(commandeRepo.findById(5L)).thenReturn(Optional.of(commande));
        when(paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(5L)).thenReturn(Optional.of(paiement));
        when(commandeRepo.save(commande)).thenReturn(commande);

        service.changerStatut(5L, EtatCommande.ANNULEE);

        assertEquals(EtatPaiement.REMBOURSE, paiement.getEtat());
        assertEquals(EtatCommande.ANNULEE, commande.getEtat());
        verify(paiementRepo).save(paiement);
    }

    private static Paiement paiementAccepte(LocalDateTime date) {
        Paiement paiement = new Paiement();
        paiement.setEtat(EtatPaiement.ACCEPTE);
        paiement.setDatePaiement(date);
        return paiement;
    }

    private static Commande commande(EtatCommande etat) {
        Commande commande = new Commande();
        commande.setId(5L);
        commande.setEtat(etat);
        return commande;
    }
}
