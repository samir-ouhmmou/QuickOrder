# syntax=docker/dockerfile:1

# ---------- Étape 1 : build Maven (JDK 21) ----------
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /workspace

# Dépendances d'abord : cette couche n'est reconstruite que si pom.xml change.
COPY mvnw pom.xml ./
COPY .mvn/ .mvn/
RUN chmod +x mvnw
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -q dependency:go-offline

# Sources, puis package. Les tests tournent dans la CI, pas dans l'image.
COPY src/ src/
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -q -DskipTests package \
 && java -Djarmode=tools -jar target/Restauration-*.jar extract --layers --launcher --destination extracted

# ---------- Étape 2 : runtime (JRE 21 seul, Alpine) ----------
FROM eclipse-temurin:21-jre-alpine AS runtime

# Correctifs de sécurité Alpine publiés après l'image de base (openssl, busybox, sqlite...).
RUN apk upgrade --no-cache

# Utilisateur non-root à UID fixe (compatible runAsNonRoot de Kubernetes).
RUN addgroup -S -g 10001 quickorder && adduser -S -u 10001 -G quickorder -h /app quickorder
WORKDIR /app

# Couches Spring Boot, de la moins à la plus souvent modifiée (meilleur cache).
COPY --from=build --chown=10001:10001 /workspace/extracted/dependencies/ ./
COPY --from=build --chown=10001:10001 /workspace/extracted/spring-boot-loader/ ./
COPY --from=build --chown=10001:10001 /workspace/extracted/snapshot-dependencies/ ./
COPY --from=build --chown=10001:10001 /workspace/extracted/application/ ./

USER 10001

# Valeurs non sensibles uniquement. Les secrets (JWT_SECRET, DB_PASSWORD, ...) sont
# injectés au lancement (docker compose / Kubernetes), jamais dans l'image.
ENV SPRING_PROFILES_ACTIVE=prod \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

# 8081 : API. 8082 : management (health, métriques) — à ne jamais publier.
EXPOSE 8081 8082

# Prêt = HTTP applicatif OK et base joignable (readiness Actuator sur le port 8081).
HEALTHCHECK --interval=15s --timeout=3s --start-period=90s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8081/readyz > /dev/null || exit 1

ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
