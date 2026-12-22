#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"
COMPOSE=(docker compose -f docker-compose.yml -f docker-compose.ec2.yml)

if [[ ! -f .env ]]; then
  echo "Erreur : .env absent. Copiez .env.example vers .env et configurez les secrets d'abord." >&2
  exit 1
fi
if [[ ! -f docker-compose.ec2.yml ]]; then
  echo "Erreur : docker-compose.ec2.yml absent. Faites git pull pour récupérer la configuration EC2." >&2
  exit 1
fi

for name in POSTGRES_PASSWORD JWT_SECRET ADMIN_EMAIL ADMIN_PASSWORD ADMIN_FIRST_NAME ADMIN_LAST_NAME; do
  if ! grep -Eq "^${name}=.+" .env; then
    echo "Erreur : ${name} est vide ou absent dans .env." >&2
    exit 1
  fi
done

if ! command -v docker >/dev/null 2>&1; then
  echo "Erreur : Docker n'est pas installé." >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  echo "Erreur : Docker n'est pas accessible. Relancez avec sudo : sudo ./scripts/deploy-ec2.sh" >&2
  exit 1
fi

# Detect the current public address from EC2 metadata so replacements/new instances work
# without editing .env or the Compose files.
IMDS_TOKEN="$(curl -fsS --max-time 3 -X PUT 'http://169.254.169.254/latest/api/token' \
  -H 'X-aws-ec2-metadata-token-ttl-seconds: 60' 2>/dev/null || true)"
if [[ -n "$IMDS_TOKEN" ]]; then
  EC2_PUBLIC_IP="$(curl -fsS --max-time 3 \
    -H "X-aws-ec2-metadata-token: $IMDS_TOKEN" \
    'http://169.254.169.254/latest/meta-data/public-ipv4' 2>/dev/null || true)"
fi
if [[ -z "${EC2_PUBLIC_IP:-}" ]]; then
  echo "Erreur : impossible de détecter l'IP publique EC2 via les métadonnées." >&2
  echo "Activez l'accès aux métadonnées EC2 (IMDSv2), puis relancez." >&2
  exit 1
fi
export EC2_PUBLIC_IP
export FRONTEND_BASE_URL="http://${EC2_PUBLIC_IP}:4000"
export CORS_ALLOWED_ORIGINS="http://${EC2_PUBLIC_IP}:4000"
echo "IP publique EC2 détectée : ${EC2_PUBLIC_IP}"

# Les builds Maven et Angular demandent plus de mémoire que les petites instances EC2 n'en ont.
if ! awk 'NR > 1 { if ($2 > 0) found=1 } END { exit !found }' /proc/swaps; then
  SWAP_FILE=/swapfile-quickorder
  if [[ ! -e "$SWAP_FILE" ]]; then
    echo "Création d'un swap de 2 Go pour éviter que Linux tue le build..."
    sudo fallocate -l 2G "$SWAP_FILE" || sudo dd if=/dev/zero of="$SWAP_FILE" bs=1M count=2048 status=progress
  fi
  sudo chmod 600 "$SWAP_FILE"
  sudo mkswap "$SWAP_FILE" >/dev/null
  sudo swapon "$SWAP_FILE"
  if ! grep -qF "$SWAP_FILE" /etc/fstab; then
    echo "$SWAP_FILE none swap sw 0 0" | sudo tee -a /etc/fstab >/dev/null
  fi
fi

"${COMPOSE[@]}" config -q
echo "Construction backend (étape séparée pour limiter la mémoire)..."
"${COMPOSE[@]}" build backend
echo "Construction frontend..."
"${COMPOSE[@]}" build frontend
echo "Démarrage des services..."
"${COMPOSE[@]}" up -d
"${COMPOSE[@]}" ps

echo "Déploiement terminé. Ouvrez http://${EC2_PUBLIC_IP}:4000"
