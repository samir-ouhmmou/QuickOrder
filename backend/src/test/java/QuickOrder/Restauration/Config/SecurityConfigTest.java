package QuickOrder.Restauration.Config;

import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import QuickOrder.Restauration.Services.SecurityServ.JwtService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Vérifie les règles d'autorisation avec la vraie chaîne de filtres et de vrais JWT.
 * Les contrôleurs sont remplacés par des stubs : seule la sécurité est testée.
 */
class SecurityConfigTest {

    private static final String SECRET = Base64.getEncoder().encodeToString(new byte[32]);
    private static final JwtService JWT = new JwtService(SECRET, 60_000);
    private static final UtilisateurRepo USERS = mock(UtilisateurRepo.class);

    private static AnnotationConfigWebApplicationContext context;
    private static MockMvc mvc;

    @BeforeAll
    static void setUp() {
        when(USERS.findByEmail(anyString())).thenAnswer(invocation -> {
            String email = invocation.getArgument(0);
            return Optional.of(user(Role.valueOf(email.substring(0, email.indexOf('@')).toUpperCase())));
        });

        context = new AnnotationConfigWebApplicationContext();
        context.setServletContext(new MockServletContext());
        context.register(TestConfig.class);
        context.refresh();

        mvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(context.getBean("springSecurityFilterChain", Filter.class))
                .build();
    }

    @AfterAll
    static void tearDown() {
        context.close();
    }

    @Test
    void adminAreaIsReservedToAdmin() throws Exception {
        expect(get("/api/admin/clients"), null, 403);
        expect(get("/api/admin/clients"), Role.CLIENT, 403);
        expect(get("/api/admin/clients"), Role.GERANT, 403);
        expect(get("/api/admin/clients"), Role.ADMIN, 200);
    }

    @Test
    void managerAreaIsReservedToAdminAndGerant() throws Exception {
        List<Supplier<MockHttpServletRequestBuilder>> requests = List.of(
                () -> get("/api/gerant/commandes"),
                () -> patch("/api/gerant/commandes/1/confirmer"),
                () -> get("/api/gerant/dashboard"),
                () -> post("/api/gerant/tables"),
                () -> get("/api/gerant/stock")
        );
        for (Supplier<MockHttpServletRequestBuilder> request : requests) {
            expect(request.get(), null, 403);
            expect(request.get(), Role.CLIENT, 403);
            expect(request.get(), Role.SERVEUR, 403);
            expect(request.get(), Role.GERANT, 200);
            expect(request.get(), Role.ADMIN, 200);
        }
    }

    @Test
    void publicAndClientRoutesAreUnchanged() throws Exception {
        expect(get("/api/category"), null, 200);
        expect(post("/api/auth/login"), null, 200);
        expect(post("/api/auth/register"), null, 200);
        expect(post("/api/plats"), Role.CLIENT, 403);
        expect(post("/api/plats"), Role.GERANT, 200);
        expect(get("/api/commande/mes-commandes"), null, 403);
        expect(get("/api/commande/mes-commandes"), Role.CLIENT, 200);
    }

    @Test
    void healthProbesAndMetricsArePublicButOtherActuatorEndpointsAreNot() throws Exception {
        expect(get("/livez"), null, 200);
        expect(get("/readyz"), null, 200);
        expect(get("/actuator/health/liveness"), null, 200);
        expect(get("/actuator/prometheus"), null, 200);
        expect(get("/actuator/env"), null, 403);
        expect(post("/livez"), null, 403);
    }

    @Test
    void errorPageIsPublicSoRealStatusCodesReachTheClient() throws Exception {
        expect(get("/error"), null, 200);
    }

    @Test
    void invalidTokenIsRejected() throws Exception {
        mvc.perform(get("/api/gerant/commandes").header("Authorization", "Bearer pas-un-jwt"))
                .andExpect(status().is(403));
    }

    @Test
    void corsAllowsConfiguredLocalOrigins() throws Exception {
        mvc.perform(options("/api/category")
                        .header("Origin", "http://localhost:4200")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));
        mvc.perform(options("/api/category")
                        .header("Origin", "https://evil.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }

    private static void expect(MockHttpServletRequestBuilder request, Role role, int expectedStatus) throws Exception {
        if (role != null) {
            request.header("Authorization", "Bearer " + JWT.generateToken(user(role)));
        }
        mvc.perform(request).andExpect(status().is(expectedStatus));
    }

    private static Utilisateur user(Role role) {
        Utilisateur user = new Utilisateur();
        user.setId(1L);
        user.setEmail(role.name().toLowerCase() + "@quickorder.test");
        user.setRole(role);
        user.setActif(true);
        return user;
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    @Import(SecurityConfig.class)
    static class TestConfig {
        @Bean
        JwtAuthentificationFilter jwtAuthentificationFilter() {
            return new JwtAuthentificationFilter(JWT, USERS);
        }

        @Bean
        StubController stubController() {
            return new StubController();
        }
    }

    @RestController
    static class StubController {
        @GetMapping({"/api/admin/clients", "/api/gerant/commandes", "/api/gerant/dashboard",
                "/api/gerant/stock", "/api/category", "/api/commande/mes-commandes",
                "/livez", "/readyz", "/actuator/health/liveness", "/actuator/prometheus", "/actuator/env", "/error"})
        String read() { return "ok"; }

        @PostMapping({"/api/gerant/tables", "/api/auth/login", "/api/auth/register", "/api/plats", "/livez"})
        String write() { return "ok"; }

        @PatchMapping("/api/gerant/commandes/{id}/confirmer")
        String confirm() { return "ok"; }
    }
}
