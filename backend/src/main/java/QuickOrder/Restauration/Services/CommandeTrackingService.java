package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Dto.CommandeTrackingEventDto;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Diffusion temps réel du suivi de commande via SSE (Server-Sent Events)
 * et journalisation des notifications client (confirmation / commande prête).
 * Adapté à un monolithe Spring Boot sans broker externe (Redis/Kafka).
 */
@Service
@Slf4j
public class CommandeTrackingService {

    private static final long EMITTER_TIMEOUT_MS = 30L * 60L * 1000L;

    private final Map<Long, CopyOnWriteArrayList<SseEmitter>> subscribers = new ConcurrentHashMap<>();

    public SseEmitter subscribe(Commande commande) {
        Long commandeId = commande.getId();
        SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);

        subscribers.computeIfAbsent(commandeId, id -> new CopyOnWriteArrayList<>()).add(emitter);

        Runnable cleanup = () -> removeEmitter(commandeId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(ex -> cleanup.run());

        sendEvent(commandeId, emitter, toEvent(commande));
        return emitter;
    }

    public void notifyOrderConfirmed(Commande commande) {
        if (commande == null || commande.getId() == null) {
            return;
        }
        String email = commande.getClient() != null ? commande.getClient().getEmail() : "client";
        log.info(
                "NOTIFICATION [CONFIRMATION] commandeId={} client={} mode={} montant={}",
                commande.getId(),
                email,
                commande.getModeCommande(),
                commande.getMontantTotal()
        );
        broadcast(commande);
    }

    public void notifyStatusChanged(Commande commande) {
        if (commande == null || commande.getId() == null) {
            return;
        }
        if (commande.getEtat() == EtatCommande.PRETE) {
            String email = commande.getClient() != null ? commande.getClient().getEmail() : "client";
            log.info(
                    "NOTIFICATION [COMMANDE_PRETE] commandeId={} client={} mode={} table={}",
                    commande.getId(),
                    email,
                    commande.getModeCommande(),
                    commande.getTableRestaurant() != null ? commande.getTableRestaurant().getNumero() : null
            );
        }
        broadcast(commande);
    }

    public CommandeTrackingEventDto toEvent(Commande commande) {
        EtatCommande etat = commande.getEtat() == null ? EtatCommande.EN_ATTENTE : commande.getEtat();
        String etapeClient;
        int progression;
        String message;
        boolean estPrete = false;
        boolean estTerminee = false;

        switch (etat) {
            case EN_ATTENTE -> {
                etapeClient = "RECUE";
                progression = 25;
                message = "Commande n°" + commande.getId() + " reçue et confirmée.";
            }
            case EN_PREPARATION -> {
                etapeClient = "EN_PREPARATION";
                progression = 50;
                message = "Votre commande n°" + commande.getId() + " est en cours de préparation.";
            }
            case PRETE -> {
                etapeClient = "PRETE";
                progression = 75;
                estPrete = true;
                message = "Votre commande n°" + commande.getId() + " est prête !";
            }
            case SERVIE -> {
                etapeClient = "TERMINEE";
                progression = 100;
                estTerminee = true;
                message = "Votre commande n°" + commande.getId() + " a été servie. Bon appétit !";
            }
            case PAYEE -> {
                etapeClient = "TERMINEE";
                progression = 100;
                estTerminee = true;
                message = "Votre commande n°" + commande.getId() + " est terminée et payée. Merci !";
            }
            case ANNULEE -> {
                etapeClient = "ANNULEE";
                progression = 0;
                estTerminee = true;
                message = "Votre commande n°" + commande.getId() + " a été annulée.";
            }
            default -> {
                etapeClient = "RECUE";
                progression = 25;
                message = "Suivi de la commande n°" + commande.getId() + ".";
            }
        }

        LocalDateTime maj = commande.getDateMiseAJour() != null
                ? commande.getDateMiseAJour()
                : commande.getDateCreation();

        return new CommandeTrackingEventDto(
                commande.getId(),
                etat,
                etapeClient,
                progression,
                commande.getModeCommande(),
                commande.getTableRestaurant() != null ? commande.getTableRestaurant().getNumero() : null,
                commande.getAdresseLivraison(),
                commande.getDateCreation(),
                maj,
                commande.getMontantTotal(),
                message,
                estPrete,
                estTerminee
        );
    }

    int activeSubscriberCount(Long commandeId) {
        List<SseEmitter> list = subscribers.get(commandeId);
        return list == null ? 0 : list.size();
    }

    private void broadcast(Commande commande) {
        Long commandeId = commande.getId();
        List<SseEmitter> emitters = subscribers.get(commandeId);
        if (emitters == null || emitters.isEmpty()) {
            return;
        }
        CommandeTrackingEventDto event = toEvent(commande);
        for (SseEmitter emitter : emitters) {
            sendEvent(commandeId, emitter, event);
        }
    }

    private void sendEvent(Long commandeId, SseEmitter emitter, CommandeTrackingEventDto event) {
        try {
            emitter.send(SseEmitter.event().name("statut").data(event));
            if (event.estTerminee()) {
                emitter.complete();
                removeEmitter(commandeId, emitter);
            }
        } catch (IOException | IllegalStateException ex) {
            removeEmitter(commandeId, emitter);
        }
    }

    private void removeEmitter(Long commandeId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> list = subscribers.get(commandeId);
        if (list == null) {
            return;
        }
        list.remove(emitter);
        if (list.isEmpty()) {
            subscribers.remove(commandeId, list);
        }
    }
}
