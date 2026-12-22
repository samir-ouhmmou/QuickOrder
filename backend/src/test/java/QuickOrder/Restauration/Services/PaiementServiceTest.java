package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Dto.PaiementRequestDto;
import QuickOrder.Restauration.Dto.PaiementResponseDto;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.ModePaiement;
import QuickOrder.Restauration.Model.Paiement;
import QuickOrder.Restauration.Repository.CommandeRepo;
import QuickOrder.Restauration.Repository.PaiementRepo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaiementServiceTest {
    @Mock
    private CommandeRepo commandeRepo;

    @Mock
    private PaiementRepo paiementRepo;

    private PaiementService service;

    @BeforeEach
    void setUp() {
        service = new PaiementService(commandeRepo, paiementRepo);
    }

    @Test
    void acceptsThePaymentDirectlyWithTheServerAmount() {
        Commande commande = commande();
        when(commandeRepo.findById(42L)).thenReturn(Optional.of(commande));
        when(paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(42L))
                .thenReturn(Optional.empty());
        when(paiementRepo.save(any(Paiement.class))).thenAnswer(invocation -> {
            Paiement paiement = invocation.getArgument(0);
            paiement.setId(9L);
            return paiement;
        });

        PaiementResponseDto result = service.enregistrerModePaiement(
                new PaiementRequestDto(42L, ModePaiement.CARTE),
                7L
        );

        assertEquals(9L, result.id());
        assertEquals(42L, result.commandeId());
        assertEquals(new BigDecimal("125.50"), result.montant());
        assertEquals(ModePaiement.CARTE, result.mode());
        assertEquals(EtatPaiement.ACCEPTE, result.etat());
        assertEquals(EtatCommande.EN_ATTENTE, commande.getEtat());
        assertNotNull(result.datePaiement());
        verify(paiementRepo).save(any(Paiement.class));
    }

    @Test
    void payingAServedOrderMarksItAsPaid() {
        Commande commande = commande();
        commande.setEtat(EtatCommande.SERVIE);
        when(commandeRepo.findById(42L)).thenReturn(Optional.of(commande));
        when(paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(42L)).thenReturn(Optional.empty());
        when(paiementRepo.save(any(Paiement.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.enregistrerModePaiement(new PaiementRequestDto(42L, ModePaiement.ESPECES), 7L);

        assertEquals(EtatCommande.PAYEE, commande.getEtat());
    }

    @Test
    void hidesOrdersThatBelongToAnotherClient() {
        when(commandeRepo.findById(42L)).thenReturn(Optional.of(commande()));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.enregistrerModePaiement(
                        new PaiementRequestDto(42L, ModePaiement.ESPECES),
                        8L
                )
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verifyNoInteractions(paiementRepo);
    }

    @Test
    void refusesToCreateAnotherIntentAfterAnAcceptedPayment() {
        Commande commande = commande();
        Paiement paiement = new Paiement();
        paiement.setEtat(EtatPaiement.ACCEPTE);
        when(commandeRepo.findById(42L)).thenReturn(Optional.of(commande));
        when(paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(42L))
                .thenReturn(Optional.of(paiement));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.enregistrerModePaiement(
                        new PaiementRequestDto(42L, ModePaiement.CARTE),
                        7L
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(paiementRepo).findFirstByCommande_IdOrderByDatePaiementDesc(42L);
    }

    @Test
    void returnsExistingPaymentWhenIdempotencyKeyMatches() {
        Commande commande = commande();
        Paiement existing = new Paiement();
        existing.setId(55L);
        existing.setCommande(commande);
        existing.setMontant(new BigDecimal("125.50"));
        existing.setMode(ModePaiement.CARTE);
        existing.setEtat(EtatPaiement.EN_ATTENTE);
        existing.setIdempotencyKey("pay-xyz-999");

        when(paiementRepo.findByIdempotencyKeyAndCommande_Client_Id("pay-xyz-999", 7L))
                .thenReturn(Optional.of(existing));

        PaiementResponseDto result = service.enregistrerModePaiement(
                new PaiementRequestDto(42L, ModePaiement.CARTE),
                7L,
                "pay-xyz-999"
        );

        assertEquals(55L, result.id());
        verify(paiementRepo, org.mockito.Mockito.never()).save(any());
    }

    private Commande commande() {
        Client client = new Client();
        client.setId(7L);

        Commande commande = new Commande();
        commande.setId(42L);
        commande.setClient(client);
        commande.setEtat(EtatCommande.EN_ATTENTE);
        commande.setMontantTotal(new BigDecimal("125.50"));
        return commande;
    }
}
