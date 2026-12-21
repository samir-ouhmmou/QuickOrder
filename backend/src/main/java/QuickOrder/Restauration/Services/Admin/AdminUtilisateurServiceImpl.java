package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Admin.PersonnelRequestDTO;
import QuickOrder.Restauration.Dto.Admin.PersonnelResponseDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.MouvementStockRepo;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AdminUtilisateurServiceImpl implements AdminUtilisateurService {

    public static final Set<Role> ROLES_PERSONNEL = EnumSet.of(
            Role.GERANT,
            Role.CUISINIER,
            Role.SERVEUR,
            Role.CAISSIER
    );

    private static final int MAX_PAGE_SIZE = 100;

    private final UtilisateurRepo utilisateurRepo;
    private final MouvementStockRepo mouvementStockRepo;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional(readOnly = true)
    public List<PersonnelResponseDTO> getAllPersonnel() {
        return utilisateurRepo.findByRoleInOrderByNomAscPrenomAsc(ROLES_PERSONNEL)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<PersonnelResponseDTO> getPersonnelPage(int page, int size, String keyword, Role role) {
        if (role != null && !ROLES_PERSONNEL.contains(role)) {
            throw new IllegalArgumentException("Rôle de personnel invalide : " + role);
        }
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        String safeKeyword = keyword == null ? "" : keyword.trim();

        Page<Utilisateur> result = utilisateurRepo.searchPersonnelPage(
                ROLES_PERSONNEL,
                role,
                safeKeyword,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Order.asc("nom"), Sort.Order.asc("prenom")))
        );
        return PageResponseDto.from(result, this::toDTO);
    }

    @Override
    @Transactional(readOnly = true)
    public PersonnelResponseDTO getPersonnelById(Long id) {
        return toDTO(trouverEmploye(id));
    }

    @Override
    @Transactional
    public PersonnelResponseDTO ajouterPersonnel(PersonnelRequestDTO request) {
        validerChampsCommuns(request);
        if (request.motDePasse() == null || request.motDePasse().isBlank()) {
            throw new IllegalArgumentException("Le mot de passe est obligatoire.");
        }
        if (request.motDePasse().length() < 8) {
            throw new IllegalArgumentException("Le mot de passe doit contenir au moins 8 caractères.");
        }

        String email = normaliserEmail(request.email());
        if (utilisateurRepo.existsByEmailIgnoreCase(email)) {
            throw new IllegalStateException("Un compte utilise déjà cette adresse email.");
        }

        Utilisateur employe = new Utilisateur();
        employe.setNom(request.nom().trim());
        employe.setPrenom(request.prenom().trim());
        employe.setEmail(email);
        employe.setMotDePass(passwordEncoder.encode(request.motDePasse()));
        employe.setRole(request.role());
        employe.setActif(true);

        return toDTO(utilisateurRepo.save(employe));
    }

    @Override
    @Transactional
    public PersonnelResponseDTO modifierPersonnel(Long id, PersonnelRequestDTO request) {
        validerChampsCommuns(request);
        Utilisateur employe = trouverEmploye(id);

        String email = normaliserEmail(request.email());
        utilisateurRepo.findByEmailIgnoreCase(email)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new IllegalStateException("Un autre compte utilise déjà cette adresse email.");
                });

        employe.setNom(request.nom().trim());
        employe.setPrenom(request.prenom().trim());
        employe.setEmail(email);
        employe.setRole(request.role());

        if (request.motDePasse() != null && !request.motDePasse().isBlank()) {
            if (request.motDePasse().length() < 8) {
                throw new IllegalArgumentException("Le mot de passe doit contenir au moins 8 caractères.");
            }
            employe.setMotDePass(passwordEncoder.encode(request.motDePasse()));
        }

        return toDTO(utilisateurRepo.save(employe));
    }

    @Override
    @Transactional
    public PersonnelResponseDTO changerStatut(Long id, Boolean actif) {
        if (actif == null) {
            throw new IllegalArgumentException("Le statut actif est obligatoire.");
        }
        Utilisateur employe = trouverEmploye(id);
        employe.setActif(actif);
        return toDTO(utilisateurRepo.save(employe));
    }

    @Override
    @Transactional
    public void supprimerPersonnel(Long id) {
        Utilisateur employe = trouverEmploye(id);
        if (mouvementStockRepo.existsByUtilisateur_Id(id)) {
            throw new IllegalStateException(
                    "Suppression impossible : cet employé est associé à des mouvements de stock. Désactivez plutôt son compte."
            );
        }
        utilisateurRepo.delete(employe);
    }

    private Utilisateur trouverEmploye(Long id) {
        if (id == null) {
            throw new IllegalArgumentException("L'identifiant de l'employé est obligatoire.");
        }
        Utilisateur utilisateur = utilisateurRepo.findById(id)
                .orElseThrow(() -> new RousourceNNotFound("Employé introuvable avec l'id : " + id));
        if (!ROLES_PERSONNEL.contains(utilisateur.getRole())) {
            throw new RousourceNNotFound("Employé introuvable avec l'id : " + id);
        }
        return utilisateur;
    }

    private void validerChampsCommuns(PersonnelRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("Les informations de l'employé sont obligatoires.");
        }
        if (request.nom() == null || request.nom().isBlank()
                || request.prenom() == null || request.prenom().isBlank()
                || request.email() == null || request.email().isBlank()) {
            throw new IllegalArgumentException("Veuillez remplir tous les champs obligatoires.");
        }
        if (request.role() == null || !ROLES_PERSONNEL.contains(request.role())) {
            throw new IllegalArgumentException(
                    "Le rôle doit être GERANT, CUISINIER, SERVEUR ou CAISSIER."
            );
        }
    }

    private String normaliserEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private PersonnelResponseDTO toDTO(Utilisateur user) {
        return new PersonnelResponseDTO(
                user.getId(),
                user.getNom(),
                user.getPrenom(),
                user.getEmail(),
                user.getRole(),
                Boolean.TRUE.equals(user.getActif())
        );
    }
}
