package QuickOrder.Restauration.Controller;

import QuickOrder.Restauration.Dto.InscriptionRequestDto;
import QuickOrder.Restauration.Dto.LoginResponseDto;
import QuickOrder.Restauration.Model.Client;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import java.util.Map;
import QuickOrder.Restauration.Dto.LoginrequestDto;
import QuickOrder.Restauration.Services.SecurityServ.AuthService;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

@RestController
@AllArgsConstructor
@RequestMapping("/api/auth")
@CrossOrigin("*")
public class AuthentiController {

    private final AuthService authService;

    @PostMapping("/login")
    public LoginResponseDto login(@RequestBody LoginrequestDto loginrequestDto) {
        return authService.login(loginrequestDto);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> register(@Valid @RequestBody InscriptionRequestDto demande) {
        Client client = authService.inscrire(demande);
        return Map.of("id", client.getId(), "email", client.getEmail());
    }

    @GetMapping("/google/enabled")
    public boolean googleLoginEnabled(@Value("${google.oauth.enabled:false}") boolean enabled) {
        return enabled;
    }
}