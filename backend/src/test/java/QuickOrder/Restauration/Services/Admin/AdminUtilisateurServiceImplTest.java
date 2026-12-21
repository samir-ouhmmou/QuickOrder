package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Admin.PersonnelRequestDTO;
import QuickOrder.Restauration.Dto.Admin.PersonnelResponseDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.MouvementStockRepo;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminUtilisateurServiceImplTest {

    @Mock
    private UtilisateurRepo utilisateurRepo;

    @Mock
    private MouvementStockRepo mouvementStockRepo;

    @Mock
    private PasswordEncoder passwordEncoder;

    private AdminUtilisateurServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new AdminUtilisateurServiceImpl(utilisateurRepo, mouvementStockRepo, passwordEncoder);
    }

    @Test
    void addsNewStaffMemberWithEncodedPasswordAndNormalizedEmail() {
        PersonnelRequestDTO request = new PersonnelRequestDTO(
                "Alami", "Youssef", "  Youssef.Alami@QuickOrder.ma ", "Secret123!", Role.SERVEUR
        );
        when(utilisateurRepo.existsByEmailIgnoreCase("youssef.alami@quickorder.ma")).thenReturn(false);
        when(passwordEncoder.encode("Secret123!")).thenReturn("hashed");
        when(utilisateurRepo.save(any(Utilisateur.class))).thenAnswer(inv -> {
            Utilisateur u = inv.getArgument(0);
            u.setId(11L);
            return u;
        });

        PersonnelResponseDTO created = service.ajouterPersonnel(request);

        assertEquals(11L, created.id());
        assertEquals("youssef.alami@quickorder.ma", created.email());
        assertEquals(Role.SERVEUR, created.role());
        assertTrue(created.actif());
        verify(passwordEncoder).encode("Secret123!");
    }

    @Test
    void rejectsAdminOrClientRolesInStaffCreation() {
        PersonnelRequestDTO request = new PersonnelRequestDTO(
                "Test", "User", "test@quickorder.ma", "Secret123!", Role.ADMIN
        );

        assertThrows(IllegalArgumentException.class, () -> service.ajouterPersonnel(request));
        verify(utilisateurRepo, never()).save(any());
    }

    @Test
    void rejectsDuplicateEmailOnCreation() {
        PersonnelRequestDTO request = new PersonnelRequestDTO(
                "Alami", "Youssef", "youssef@quickorder.ma", "Secret123!", Role.CUISINIER
        );
        when(utilisateurRepo.existsByEmailIgnoreCase("youssef@quickorder.ma")).thenReturn(true);

        assertThrows(IllegalStateException.class, () -> service.ajouterPersonnel(request));
        verify(utilisateurRepo, never()).save(any());
    }

    @Test
    void keepsExistingPasswordWhenBlankOnUpdate() {
        Utilisateur existing = staff(4L, Role.SERVEUR, true);
        existing.setMotDePass("old-hash");
        when(utilisateurRepo.findById(4L)).thenReturn(Optional.of(existing));
        when(utilisateurRepo.findByEmailIgnoreCase("sara@quickorder.ma")).thenReturn(Optional.of(existing));
        when(utilisateurRepo.save(existing)).thenReturn(existing);

        PersonnelResponseDTO updated = service.modifierPersonnel(
                4L,
                new PersonnelRequestDTO("Bennani", "Sara", "sara@quickorder.ma", "", Role.CAISSIER)
        );

        assertEquals(Role.CAISSIER, updated.role());
        assertEquals("old-hash", existing.getMotDePass());
        verify(passwordEncoder, never()).encode(any());
    }

    @Test
    void blocksDeletionWhenEmployeeHasStockMovements() {
        Utilisateur existing = staff(6L, Role.GERANT, true);
        when(utilisateurRepo.findById(6L)).thenReturn(Optional.of(existing));
        when(mouvementStockRepo.existsByUtilisateur_Id(6L)).thenReturn(true);

        assertThrows(IllegalStateException.class, () -> service.supprimerPersonnel(6L));
        verify(utilisateurRepo, never()).delete(any());
    }

    @Test
    void hidesClientAccountsFromStaffLookup() {
        Utilisateur client = staff(9L, Role.CLIENT, true);
        when(utilisateurRepo.findById(9L)).thenReturn(Optional.of(client));

        assertThrows(RousourceNNotFound.class, () -> service.getPersonnelById(9L));
    }

    @Test
    void returnsPaginatedPersonnelResponse() {
        Utilisateur existing = staff(2L, Role.CUISINIER, true);
        when(utilisateurRepo.searchPersonnelPage(
                eq(AdminUtilisateurServiceImpl.ROLES_PERSONNEL),
                eq(Role.CUISINIER),
                eq("sara"),
                any(PageRequest.class)
        )).thenReturn(new PageImpl<>(List.of(existing)));

        PageResponseDto<PersonnelResponseDTO> page = service.getPersonnelPage(0, 10, "  sara ", Role.CUISINIER);

        assertEquals(1, page.content().size());
        assertEquals(1, page.totalElements());
        assertEquals(Role.CUISINIER, page.content().get(0).role());
    }

    private static Utilisateur staff(Long id, Role role, boolean actif) {
        Utilisateur u = new Utilisateur();
        u.setId(id);
        u.setNom("Bennani");
        u.setPrenom("Sara");
        u.setEmail("sara@quickorder.ma");
        u.setRole(role);
        u.setActif(actif);
        return u;
    }
}
