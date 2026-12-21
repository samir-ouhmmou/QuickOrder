package QuickOrder.Restauration.Model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(
        name = "commande",
        indexes = {
                @Index(name = "idx_commande_client_date", columnList = "client_id, date_creation DESC"),
                @Index(name = "idx_commande_etat_date", columnList = "etat, date_creation DESC"),
                @Index(name = "idx_commande_date", columnList = "date_creation DESC")
        }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Commande {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "date_creation")
    private LocalDateTime dateCreation;

    @Column(name = "date_mise_a_jour")
    private LocalDateTime dateMiseAJour;

    @Enumerated(EnumType.STRING)
    private EtatCommande etat;

    @Enumerated(EnumType.STRING)
    @Column(name = "mode_commande")
    private ModeCommande modeCommande;

    private BigDecimal montantTotal;
    private String commentaire;

    @Column(length = 500)
    private String adresseLivraison;

    @Column(name = "idempotency_key", length = 128, unique = true)
    private String idempotencyKey;

    @Transient
    private Long platOffertId;

    private Integer pointsFideliteUtilises;

    @ManyToOne
    @JoinColumn(name = "table_restaurant_id")
    private TableRestaurant tableRestaurant;

    @ManyToOne
    @JoinColumn(name = "client_id")
    private Client client;

    @OneToMany(mappedBy = "commande")
    private List<Paiement> paiements;

    @OneToMany(mappedBy = "commande")
    private List<LigneCommande> ligneCommandes;

    @PrePersist
    public void initialiser() {
        LocalDateTime now = LocalDateTime.now();
        if (dateCreation == null) {
            dateCreation = now;
        }
        if (dateMiseAJour == null) {
            dateMiseAJour = dateCreation;
        }
        if (etat == null) {
            etat = EtatCommande.EN_ATTENTE;
        }
        if (montantTotal == null) {
            montantTotal = BigDecimal.ZERO;
        }
        if (pointsFideliteUtilises == null) {
            pointsFideliteUtilises = 0;
        }
    }

    @PreUpdate
    public void mettreAJourDate() {
        dateMiseAJour = LocalDateTime.now();
    }

    public void ajouterPlat() {
        // Méthode métier à compléter si nécessaire.
    }

    public void ajouterPlat(Plat plat) {
        if (plat != null && plat.getPrix() != null) {
            if (montantTotal == null) {
                montantTotal = BigDecimal.ZERO;
            }
            montantTotal = montantTotal.add(plat.getPrix());
        }
    }

    public BigDecimal calculerTotal() {
        return montantTotal != null ? montantTotal : BigDecimal.ZERO;
    }

    public void changerEtat() {
        // Méthode métier à compléter si nécessaire.
    }

    public void changerEtat(EtatCommande nouvelEtat) {
        this.etat = nouvelEtat;
        this.dateMiseAJour = LocalDateTime.now();
    }

    public void annuler() {
        this.etat = EtatCommande.ANNULEE;
        this.dateMiseAJour = LocalDateTime.now();
    }
}