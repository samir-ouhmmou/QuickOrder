# Déploiement QuickOrder sur AWS EC2

Cette configuration expose le frontend Angular sur le port TCP 4000. Le backend et PostgreSQL restent privés dans Docker. L'accès se fait avec `http://16.171.19.23:4000`.

## 1. Préparer l'instance EC2

Utilisez une instance Ubuntu 24.04 LTS. Dans son groupe de sécurité AWS, ajoutez une règle entrante TCP 4000 depuis votre adresse IP (ou `0.0.0.0/0` pour rendre le site accessible à tous). Gardez SSH (TCP 22) limité à votre adresse IP. Aucun port PostgreSQL ou backend n'est à ouvrir.

Connectez-vous depuis PowerShell, en remplaçant le chemin de la clé par le vôtre :

```powershell
ssh -i "$HOME\Downloads\quickorder.pem" ubuntu@16.171.19.23
```

## 2. Installer Docker sur Ubuntu

À exécuter dans la session SSH :

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $VERSION_CODENAME stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
```

## 3. Copier le projet

Remplacez l'URL ci-dessous par l'URL Git du dépôt auquel vous avez accès :

```bash
sudo mkdir -p /opt/quickorder
sudo chown "$USER":"$USER" /opt/quickorder
git clone <URL_GIT_DU_PROJET> /opt/quickorder
cd /opt/quickorder
```

Si le dépôt est privé, configurez l'accès Git avant `git clone`. Ne mettez pas de secrets dans l'URL.

## 4. Configurer les secrets et l'administrateur

```bash
cp .env.example .env
nano .env
```

Renseignez les secrets PostgreSQL et JWT. Les variables d'administrateur sont facultatives; sans elles, le backend démarre sans créer de nouvel administrateur.

```dotenv
POSTGRES_PASSWORD=UN_MOT_DE_PASSE_LONG_ET_UNIQUE
JWT_SECRET=COLLER_ICI_LA_CLE_GENEREE
FRONTEND_BASE_URL=http://16.171.19.23:4000
CORS_ALLOWED_ORIGINS=http://16.171.19.23:4000
```

Générez `JWT_SECRET` sur l'instance :

```bash
openssl rand -base64 32
```

Copiez la sortie dans `.env`. Enregistrez puis quittez nano (`Ctrl+O`, Entrée, `Ctrl+X`), et protégez le fichier :

```bash
chmod 600 .env
```

Si les quatre variables `ADMIN_*` sont définies et qu'aucun administrateur n'existe dans la base, l'application crée ce compte au démarrage. Si elles ne sont pas définies, le démarrage continue sans créer d'administrateur.

## 5. Construire et démarrer

```bash
cd /opt/quickorder
docker compose -f docker-compose.yml -f docker-compose.ec2.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.ec2.yml ps
```

Ouvrez ensuite : `http://16.171.19.23:4000`.

## Commandes utiles

```bash
cd /opt/quickorder
docker compose -f docker-compose.yml -f docker-compose.ec2.yml logs -f
docker compose -f docker-compose.yml -f docker-compose.ec2.yml ps
docker compose -f docker-compose.yml -f docker-compose.ec2.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.ec2.yml down
```

`down` conserve les données. N'ajoutez pas `-v`, car cela supprimerait le volume PostgreSQL.

## Connexion Google optionnelle

Si Google OAuth est activé, ajoutez cette URL autorisée dans Google Cloud Console :

`http://16.171.19.23:4000/login/oauth2/code/google`

Puis renseignez `GOOGLE_OAUTH_ENABLED=true`, `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` dans `.env`, et redémarrez les services.

Cette configuration utilise HTTP. Pour un déploiement public avec HTTPS, associez un nom de domaine à l'instance et placez un proxy TLS devant le frontend.
