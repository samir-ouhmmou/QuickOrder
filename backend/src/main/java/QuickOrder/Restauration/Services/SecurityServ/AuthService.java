package QuickOrder.Restauration.Services.SecurityServ;

import QuickOrder.Restauration.Dto.InscriptionRequestDto;
import QuickOrder.Restauration.Dto.LoginResponseDto;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import org.springframework.dao.DataIntegrityViolationException;
import java.util.Locale;
import QuickOrder.Restauration.Dto.LoginrequestDto;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@Service
@AllArgsConstructor
public class AuthService {
    private final UtilisateurRepo utilisateurRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
public LoginResponseDto login(LoginrequestDto loginrequestDto){
    // Les comptes sont enregistrés en minuscules (inscription, Google, initialiseurs).
    String email = loginrequestDto.getEmail() == null ? "" : normaliserEmail(loginrequestDto.getEmail());
    Utilisateur utilisateur=utilisateurRepo.findByEmail(email).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email ou mot de passe incorrect"));
      if(!Boolean.TRUE.equals(utilisateur.getActif())){
          throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email ou mot de passe incorrect");
      }
      if(!passwordMatches(utilisateur, loginrequestDto.getPassword())){
          throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email ou mot de passe incorrect");
      }
      String token=jwtService.generateToken(utilisateur);
    return new LoginResponseDto(
            token,
            "Bearer",
            utilisateur.getId(),
            utilisateur.getNom(),
            utilisateur.getPrenom(),
            utilisateur.getEmail(),
            utilisateur.getRole()
    );
   }

    public Client inscrire(InscriptionRequestDto demande) {
        String email = normaliserEmail(demande.email());
        if (utilisateurRepo.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Un compte existe déjà avec cet email.");
        }

        Client client = new Client();
        client.setEmail(email);
        client.setPrenom(demande.prenom().trim());
        client.setNom(demande.nom().trim());
        client.setMotDePass(passwordEncoder.encode(demande.motDePasse()));
        client.setRole(Role.CLIENT);
        client.setActif(true);
        try {
            return utilisateurRepo.saveAndFlush(client);
        } catch (DataIntegrityViolationException e) {
            // Deux inscriptions simultanées avec le même email : la contrainte unique tranche.
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Un compte existe déjà avec cet email.");
        }
    }

    private static String normaliserEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private boolean passwordMatches(Utilisateur utilisateur, String rawPassword) {
        String storedPassword = utilisateur.getMotDePass();
        if (storedPassword == null) {
            return false;
        }

        if (storedPassword.matches("^\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53}$")) {
            return passwordEncoder.matches(rawPassword, storedPassword);
        }

        if (!MessageDigest.isEqual(
                rawPassword.getBytes(StandardCharsets.UTF_8),
                storedPassword.getBytes(StandardCharsets.UTF_8)
        )) {
            return false;
        }

        utilisateur.setMotDePass(passwordEncoder.encode(rawPassword));
        utilisateurRepo.save(utilisateur);
        return true;
    }
}
