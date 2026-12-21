package QuickOrder.Restauration.Config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.authentication.Http403ForbiddenEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfig {
    private final JwtAuthentificationFilter jwtAuthentificationFilter;
    private final ObjectProvider<GoogleLoginSuccessHandler> googleLoginSuccessHandler;

    public SecurityConfig(
            JwtAuthentificationFilter jwtAuthentificationFilter,
            ObjectProvider<GoogleLoginSuccessHandler> googleLoginSuccessHandler
    ) {
        this.jwtAuthentificationFilter = jwtAuthentificationFilter;
        this.googleLoginSuccessHandler = googleLoginSuccessHandler;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            @Value("${google.oauth.enabled:false}") boolean googleOauthEnabled,
            @Value("${frontend.base-url:http://localhost:4200}") String frontendBaseUrl
    ) throws Exception {
        http
                .csrf(csrf->csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .sessionManagement(session->session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        // Page d'erreur Spring : sinon un 401/404 est masqué en 403 ou en redirection OAuth.
                        .requestMatchers("/error").permitAll()

                        // Probes Kubernetes sur le port applicatif (statut UP/DOWN uniquement).
                        .requestMatchers(HttpMethod.GET, "/livez", "/readyz").permitAll()
                        // Port de management (8082) : non publié, non routé par l'Ingress.
                        .requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/**",
                                "/actuator/prometheus").permitAll()

                        // Espaces protégés par rôle : mêmes règles que les guards Angular
                        // (roleGuard('ADMIN') et managerGuard = ADMIN ou GERANT).
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/gerant/**").hasAnyRole("ADMIN", "GERANT")

                        .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/register").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/google/enabled").permitAll()
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/category", "/api/category/**",
                                "/api/plats", "/api/plats/**",
                                "/api/table/qr/**"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.POST, "/api/category", "/api/category/**",
                                "/api/plats", "/api/plats/**"
                        ).hasAnyRole("ADMIN", "GERANT")
                        .requestMatchers(
                                HttpMethod.PUT, "/api/category/**", "/api/plats/**"
                        ).hasAnyRole("ADMIN", "GERANT")
                        .requestMatchers(
                                HttpMethod.DELETE, "/api/category/**", "/api/plats/**"
                        ).hasAnyRole("ADMIN", "GERANT")
                        .anyRequest().authenticated()
                )
                // API pure : un appel non authentifié reçoit 403, jamais une redirection vers Google
                // (le flux OAuth est lancé explicitement par le frontend via /oauth2/authorization/google).
                .exceptionHandling(exceptions -> exceptions.authenticationEntryPoint(new Http403ForbiddenEntryPoint()))
                .formLogin(form->form.disable())
                .httpBasic(basic->basic.disable())
                .addFilterBefore(jwtAuthentificationFilter, UsernamePasswordAuthenticationFilter.class);

        if (googleOauthEnabled) {
            http.oauth2Login(oauth -> oauth
                    .successHandler(googleLoginSuccessHandler.getObject())
                    .failureHandler((request, response, exception) ->
                            response.sendRedirect(frontendBaseUrl + "/login?googleError=failed"))
            );
        }

        return http.build();

    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${cors.allowed-origins:http://localhost:*,http://127.0.0.1:*}") String allowedOrigins
    ) {

        CorsConfiguration configuration = new CorsConfiguration();

        // Origines autorisées (motifs acceptés), séparées par des virgules : variable CORS_ALLOWED_ORIGINS.
        configuration.setAllowedOriginPatterns(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList());

        // Méthodes HTTP autorisées
        configuration.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));

        // Autoriser tous les headers
        configuration.setAllowedHeaders(List.of("*"));

        // Autoriser l'en-tête Authorization et Idempotency-Key
        configuration.setExposedHeaders(List.of("Authorization", "Idempotency-Key"));

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
