# MDD – Monde de Dév

Réseau social destiné aux développeurs (projet 5 du parcours Développeur Full-Stack Java / Angular d'OpenClassrooms).
Ce dépôt contient le **MVP** : création de compte, abonnement à des thèmes, fil d'actualité personnalisé, publication et commentaire d'articles, gestion du profil.

| Partie | Technologies |
|---|---|
| Back-end (`back/`) | Java 21, Spring Boot 3.5.6, Spring Security + JWT, Spring Data JPA, MySQL 8, Lombok, Maven |
| Front-end (`front/`) | Angular 22, Angular Material, RxJS + Signals, Vitest |
| Tests | JUnit 5, Mockito, MockMvc, H2, JaCoCo (back) ; Vitest + coverage-v8 (front) ; collection Postman |

---

## 1. Prérequis

- **Java 21** (JDK)
- **MySQL 8**
- **Node.js et npm**, dans une version prise en charge par Angular 22
- Maven n'est pas nécessaire : le projet fournit le wrapper `mvnw` / `mvnw.cmd`.

---

## 2. Base de données

Créer la base et l'utilisateur de l'application, par exemple dans MySQL Workbench ou avec le client `mysql` connecté en `root` :

```sql
CREATE DATABASE mdd;
CREATE USER 'mdd_admin'@'localhost' IDENTIFIED BY 'choisir-un-mot-de-passe';
GRANT ALL PRIVILEGES ON mdd.* TO 'mdd_admin'@'localhost';
```

Les tables sont créées automatiquement au démarrage du back (`spring.jpa.hibernate.ddl-auto=update`), puis le fichier `data.sql` insère les 10 thèmes de départ.

---

## 3. Configuration

Le back lit sa configuration dans des variables d'environnement :

| Variable | Rôle | Valeur par défaut (développement uniquement) |
|---|---|---|
| `DB_USER` | Utilisateur MySQL | `mdd_admin` |
| `DB_PASSWORD` | Mot de passe MySQL | valeur de développement |
| `JWT_SECRET` | Clé de signature des tokens JWT (32 caractères minimum) | valeur de développement |
| `CORS_ALLOWED_ORIGIN` | Origine autorisée à appeler l'API | `http://localhost:4200` |

Exemple sous Windows PowerShell, dans le terminal qui lancera le back :

```powershell
$env:DB_USER = "mdd_admin"
$env:DB_PASSWORD = "choisir-un-mot-de-passe"
$env:JWT_SECRET = "une-cle-secrete-longue-d-au-moins-32-caracteres"
```

> Les valeurs par défaut de `application.properties` servent uniquement au développement local. Elles doivent être remplacées par des variables d'environnement dans tout autre environnement.

---

## 4. Lancer l'application

**Back-end** (API sur `http://localhost:8080`), depuis le dossier `back` :

```powershell
.\mvnw.cmd spring-boot:run
```

Sous macOS / Linux : `./mvnw spring-boot:run`.

**Front-end** (application sur `http://localhost:4200`), depuis le dossier `front` :

```powershell
npm install
npm start
```

---

## 5. Tests

### Back-end

Les tests utilisent un profil `test` avec une **base H2 en mémoire** : ils ne nécessitent pas MySQL.

Depuis le dossier `back` :

```powershell
# Tests seuls
.\mvnw.cmd clean test

# Tests + rapport de couverture + contrôle du seuil de 70 %
.\mvnw.cmd clean verify

# Ouvrir le rapport de couverture
Invoke-Item .\target\site\jacoco\index.html
```

- **34 tests unitaires** (JUnit 5 + Mockito) sur les 5 services
- **7 tests d'intégration** (`@SpringBootTest` + MockMvc) qui traversent la sécurité JWT, les contrôleurs, les services et la base
- **1 test de démarrage** du contexte Spring
- Couverture JaCoCo : **95,9 % des lignes**. `mvn verify` échoue si elle passe sous 70 %.

### Front-end

Depuis le dossier `front` :

```powershell
npx ng test --coverage --watch=false
```

- **91 tests** (Vitest) ; couverture : **99,5 % des instructions**, avec un seuil minimal de 70 % configuré dans `angular.json`
- Rapport HTML généré dans le dossier `front/coverage/`

### Collection Postman

La collection `back/postman/MDD-API.postman_collection` contient 20 requêtes réparties en 5 dossiers (Auth, Topics, Profil, Posts, Comments), avec les cas nominaux et les cas d'erreur.
Pour l'utiliser : dans Postman, **Import**, puis sélectionner le fichier. Le back doit être lancé. Pour un résultat reproductible, lancer la collection avec le **Collection Runner** sur une base vide.

---

## 6. Organisation du code

```
back/src/main/java/com/openclassrooms/mddapi/
├── controller/   Points d'entrée REST (/api/...)
├── service/      Logique métier (une interface + une implémentation par domaine)
├── repository/   Accès aux données (Spring Data JPA)
├── model/        Entités JPA
├── dto/          Objets échangés avec le front (records Java)
├── mapper/       Conversion entité → DTO
├── security/     Configuration Spring Security, filtre et service JWT
└── exception/    Exceptions métier et gestionnaire global des erreurs

front/src/app/
├── core/         Services HTTP, guards, intercepteur JWT, modèles, validateurs
├── pages/        Un dossier par écran (accueil, connexion, fil, thèmes, profil…)
├── layout/       Mise en page principale et menu mobile
└── shared/       Composants réutilisables
```

---

## 7. Documentation

Le document **« MDD – Justification des choix techniques »** détaille l'architecture, les choix techniques, les endpoints de l'API, la stratégie de test, la revue technique et la FAQ utilisateur.