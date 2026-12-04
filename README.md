# ENSET Para-Activities

Projet académique du cycle ingénieur, module SGBDR, réalisé pour l'École Normale Supérieure de l'Enseignement Technique de Mohammedia, Université Hassan II de Casablanca.

Cette application centralise la planification et le suivi des activités parauniversitaires, la gestion des clubs et des adhésions, les réservations de salles, les validations et les bilans après événement.

## Présentation

La plateforme prend en charge les rôles suivants :

| Rôle | Responsabilités principales |
| --- | --- |
| Responsable de la Vie Estudiantine | Créer et superviser les clubs, désigner les parrains et marraines, examiner les activités, prendre les décisions finales, imprimer les autorisations et archiver les activités |
| Administration | Gérer les salles et espaces, puis confirmer ou refuser les réservations |
| Président de l'ADE | Gérer le bureau et les membres de l'ADE et proposer ses activités |
| Président de club | Gérer son club, son bureau et ses membres, traiter les demandes d'adhésion et proposer des activités |
| Parrain / Marraine | Consulter les clubs parrainés et donner un avis sur leurs activités soumises |
| Étudiant | Consulter les clubs actifs, demander à les rejoindre et s'inscrire aux activités validées |

Les principales fonctionnalités sont les trombinoscopes imprimables, les affiches d'activités, les demandes de révision, les avis des parrains et marraines, la vérification des disponibilités des salles, la validation des activités, les bilans après événement, l'historique des statuts, les statistiques et les autorisations imprimables.

## Technologies

- Base de données : MariaDB, InnoDB, contraintes, déclencheurs, procédures stockées et vues
- Backend : Java 27, Spring Boot 4.2, Spring Data JPA, Spring Security et JWT
- Frontend : React 19, TypeScript, Vite, Tailwind CSS, FullCalendar, Recharts et Lucide

## Organisation du projet

```text
enset-para-activities/
├── backend/       API REST Spring Boot
├── database/      Schéma, déclencheurs, vues et données de démonstration
├── frontend/      Application React monopage
└── uploads/       Stockage local des photos et affiches
```

## Prérequis

- JDK 27
- Node.js 20 ou version ultérieure et npm
- MariaDB 11 ou version ultérieure

## Installation de la base de données

Créez une base et un utilisateur local MariaDB. Choisissez un mot de passe privé et ne l'ajoutez pas au dépôt :

```sql
CREATE DATABASE enset_para_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'enset_admin'@'localhost' IDENTIFIED BY 'choisir-un-mot-de-passe-local';
GRANT ALL PRIVILEGES ON enset_para_db.* TO 'enset_admin'@'localhost';
FLUSH PRIVILEGES;
```

Depuis la racine du projet, exécutez les scripts SQL dans l'ordre. MariaDB demandera le mot de passe de l'utilisateur :

```sh
mariadb -u enset_admin -p enset_para_db < database/01_schema.sql
mariadb -u enset_admin -p enset_para_db < database/02_triggers_procs.sql
mariadb -u enset_admin -p enset_para_db < database/03_views.sql
mariadb -u enset_admin -p enset_para_db < database/04_seed.sql
mariadb -u enset_admin -p enset_para_db < database/05_rbac_scoping.sql
```

La dernière migration ajoute les avis des parrains et marraines, les demandes d'adhésion et les inscriptions aux activités. Exécutez-la après les scripts précédents. Ne la relancez pas sur la même base sans vérifier que les modifications sont idempotentes.

## Configuration du backend

Le backend lit les identifiants et la clé de signature depuis les variables d'environnement. Copiez `.env.example` vers `.env`, renseignez les valeurs locales et chargez le fichier dans le terminal qui lancera Spring Boot. Le fichier `.env` est ignoré par Git : ne le commitez jamais.

```sh
cp .env.example .env
# Renseigner DB_PASSWORD, JWT_SECRET et, facultativement, DEMO_USER_PASSWORD dans .env.
# Générer une clé JWT avec : openssl rand -base64 48
set -a
. ./.env
set +a
```

`DEMO_USER_PASSWORD` est facultatif. S'il est renseigné, l'initialiseur de développement l'applique aux comptes de démonstration dont le mot de passe est désactivé. Sinon, ces comptes ne peuvent pas se connecter avant qu'un mot de passe leur soit attribué de manière sécurisée.

Ce fonctionnement concerne une base fraîche créée avec le script de données actuel. Les bases locales existantes conservent leurs empreintes de mots de passe actuelles ; réinitialisez ces comptes séparément avant d'utiliser une telle base hors du développement local.

Par défaut, les fichiers téléversés sont enregistrés dans `../uploads`, relativement au processus backend. Ce chemin peut être remplacé avec `APP_UPLOAD_DIR`.

## Démarrage

Depuis la racine du projet, démarrez le backend :

```sh
cd backend
./mvnw spring-boot:run
```

L'API est disponible sur `http://localhost:8080`.

Dans un autre terminal, installez les dépendances et démarrez Vite :

```sh
cd frontend
npm install
npm run dev
```

L'application frontend est disponible sur `http://localhost:5173`. Vite redirige les requêtes `/api` et `/uploads` vers le backend sur le port 8080.

Vérifications frontend disponibles :

```sh
npm run lint
npm run build
```

## Comptes de démonstration

Le script de données crée un compte pour chacun des rôles ci-dessous. Le mot de passe local est défini par `DEMO_USER_PASSWORD` lorsque l'initialiseur de développement est activé. Utilisez des identifiants différents en dehors d'une démonstration locale.

| Rôle | Adresse électronique | Nom d'exemple | Périmètre |
| --- | --- | --- | --- |
| Responsable de la Vie Estudiantine | `vie.estudiantine@enset-media.ac.ma` | Salma Bennani | Supervision globale et décisions finales |
| Administration | `admin@enset-media.ac.ma` | Nadia Chraibi | Salles et réservations |
| Président de l'ADE | `y.elidrissi@enset-media.ac.ma` | Youssef El Idrissi | ADE uniquement |
| Président de club | `h.tazi@enset-media.ac.ma` | Hiba Tazi | N7-TECH uniquement |
| Parrain / Marraine | `k.alami@enset-media.ac.ma` | Pr. Karim Alami | Clubs parrainés |
| Étudiant | `o.mansouri@enset-media.ac.ma` | Omar Mansouri | Consultation des clubs, demandes d'adhésion et inscriptions |

## Fonctionnalités de la base de données

- Les déclencheurs de réservation empêchent les chevauchements de créneaux dans une même salle.
- Les déclencheurs d'audit enregistrent les changements de statut dans `historique_statuts`.
- Les déclencheurs de validation synchronisent les décisions et les statuts des réservations.
- La procédure `sp_archiver_activites_passees` archive les activités réalisées depuis un nombre de jours donné.
- Les vues fournissent le trombinoscope, le calendrier global et les statistiques par club.

## Sécurité et fichiers locaux

- Ne versionnez pas les identifiants de base de données, les clés JWT ni les fichiers d'environnement locaux.
- Générez une clé JWT aléatoire et distincte pour chaque environnement.
- Le dossier `uploads/` contient des données locales et ne doit pas être commité. Sauvegardez-le séparément si son contenu doit être conservé.
- N'utilisez pas les comptes de démonstration en production.
