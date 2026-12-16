package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Dto.InscriptionRequestDto;
import QuickOrder.Restauration.Dto.LoginResponseDto;
import QuickOrder.Restauration.Dto.LoginrequestDto;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import QuickOrder.Restauration.Services.SecurityServ.AuthService;
import QuickOrder.Restauration.Services.SecurityServ.JwtService;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthInscriptionTest {

    @Mock
    private UtilisateurRepo utilisateurRepo;

    @Mock
    private JwtService jwtService;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private AuthService service() {
        return new AuthService(utilisateurRepo, passwordEncoder, jwtService);
    }

    @Test
    void inscriptionCreeUnClientActifAvecEmailNormaliseEtMotDePasseHache() {
        when(utilisateurRepo.existsByEmail("sara@exemple.ma")).thenReturn(false);
        when(utilisateurRepo.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        service().inscrire(new InscriptionRequestDto(" Sara ", " Alaoui ", "  Sara@Exemple.MA ", "motdepasse1"));

        ArgumentCaptor<Utilisateur> captor = ArgumentCaptor.forClass(Utilisateur.class);
        verify(utilisateurRepo).saveAndFlush(captor.capture());
        Utilisateur cree = captor.getValue();
        assertTrue(cree instanceof Client);
        assertEquals(Role.CLIENT, cree.getRole());
        assertTrue(cree.getActif());
        assertEquals("sara@exemple.ma", cree.getEmail());
        assertEquals("Sara", cree.getPrenom());
        assertEquals("Alaoui", cree.getNom());
        assertFalse(cree.getMotDePass().contains("motdepasse1"));
        assertTrue(passwordEncoder.matches("motdepasse1", cree.getMotDePass()));
    }

    @Test
    void inscriptionAvecUnEmailDejaUtiliseRenvoie409() {
        when(utilisateurRepo.existsByEmail("sara@exemple.ma")).thenReturn(true);

        ResponseStatusException erreur = assertThrows(ResponseStatusException.class, () ->
                service().inscrire(new InscriptionRequestDto("Sara", "Alaoui", "SARA@exemple.ma", "motdepasse1")));

        assertEquals(HttpStatus.CONFLICT, erreur.getStatusCode());
        verify(utilisateurRepo, never()).saveAndFlush(any());
    }

    @Test
    void inscriptionsSimultaneesBloqueesParLaContrainteUniqueRenvoient409() {
        when(utilisateurRepo.existsByEmail("sara@exemple.ma")).thenReturn(false);
        when(utilisateurRepo.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("unique"));

        ResponseStatusException erreur = assertThrows(ResponseStatusException.class, () ->
                service().inscrire(new InscriptionRequestDto("Sara", "Alaoui", "sara@exemple.ma", "motdepasse1")));

        assertEquals(HttpStatus.CONFLICT, erreur.getStatusCode());
    }

    @Test
    void connexionInsensibleALaCasseDeLEmail() {
        Client client = new Client();
        client.setEmail("sara@exemple.ma");
        client.setMotDePass(passwordEncoder.encode("motdepasse1"));
        client.setRole(Role.CLIENT);
        client.setActif(true);
        when(utilisateurRepo.findByEmail("sara@exemple.ma")).thenReturn(Optional.of(client));
        when(jwtService.generateToken(client)).thenReturn("jeton");

        LoginResponseDto reponse = service().login(new LoginrequestDto(" Sara@Exemple.MA ", "motdepasse1"));

        assertEquals("jeton", reponse.getToken());
    }

    @Test
    void validationRefuseLesDonneesInvalides() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            Validator validator = factory.getValidator();
            assertTrue(validator.validate(new InscriptionRequestDto("Sara", "Alaoui", "sara@exemple.ma", "motdepasse1")).isEmpty());
            assertFalse(validator.validate(new InscriptionRequestDto("Sara", "Alaoui", "pas-un-email", "motdepasse1")).isEmpty());
            assertFalse(validator.validate(new InscriptionRequestDto("Sara", "Alaoui", "sara@exemple.ma", "court")).isEmpty());
            assertFalse(validator.validate(new InscriptionRequestDto(" ", "Alaoui", "sara@exemple.ma", "motdepasse1")).isEmpty());
        }
    }
}
