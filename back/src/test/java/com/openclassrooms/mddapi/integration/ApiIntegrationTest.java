package com.openclassrooms.mddapi.integration;

import com.jayway.jsonpath.JsonPath;
import com.openclassrooms.mddapi.model.Topic;
import com.openclassrooms.mddapi.repository.TopicRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests d'intégration : l'application complète démarre sur H2,
 * et chaque requête traverse la sécurité JWT, le contrôleur, le service et la base.
 * @Transactional annule les données de chaque test à la fin : les tests restent indépendants.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ApiIntegrationTest {

    private static final String MOT_DE_PASSE = "Motdepasse1!";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private TopicRepository topicRepository;

    // ---------- Authentification ----------

    @Test
    @DisplayName("POST /api/auth/register valide : 201 et un token")
    void inscription_avecDonneesValides_renvoie201EtUnToken() throws Exception {
        // Arrange
        String corps = corpsInscription("alice@mail.com", "alice");

        // Act + Assert
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corps))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    @DisplayName("POST /api/auth/register invalide : 400 avec le détail de l'erreur par champ")
    void inscription_avecEmailInvalide_renvoie400() throws Exception {
        // Arrange
        String corps = corpsInscription("pas-un-email", "alice");

        // Act + Assert
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corps))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Données invalides"))
                .andExpect(jsonPath("$.errors.email").value("L'e-mail n'est pas valide"));
    }

    @Test
    @DisplayName("POST /api/auth/login valide : 200 et un token")
    void connexion_avecIdentifiantsValides_renvoie200EtUnToken() throws Exception {
        // Arrange
        inscrire("alice@mail.com", "alice");
        String corps = """
                {"identifier": "alice", "password": "%s"}
                """.formatted(MOT_DE_PASSE);

        // Act + Assert
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corps))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    @DisplayName("POST /api/auth/login avec un mauvais mot de passe : 401 et message générique")
    void connexion_avecMauvaisMotDePasse_renvoie401() throws Exception {
        // Arrange
        inscrire("alice@mail.com", "alice");
        String corps = """
                {"identifier": "alice", "password": "MauvaisMdp1!"}
                """;

        // Act + Assert
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corps))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Identifiant ou mot de passe incorrect"));
    }

    // ---------- Sécurité ----------

    @Test
    @DisplayName("Route protégée sans token : 401")
    void routeProtegee_sansToken_renvoie401() throws Exception {
        // Arrange : aucun en-tête Authorization

        // Act + Assert
        mockMvc.perform(get("/api/feed"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Article inexistant avec un token valide : 404 et message d'erreur")
    void detailArticle_inexistant_renvoie404() throws Exception {
        // Arrange
        String token = inscrire("alice@mail.com", "alice");

        // Act + Assert
        mockMvc.perform(get("/api/posts/{id}", 999)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Article introuvable"));
    }

    // ---------- Parcours complet ----------

    @Test
    @DisplayName("Parcours complet : abonnement, article, fil d'actualité, commentaire et profil")
    void parcoursComplet_utilisateurConnecte_fonctionneDeBoutEnBout() throws Exception {
        // Arrange
        String token = inscrire("alice@mail.com", "alice");
        String bearer = "Bearer " + token;
        Topic java = new Topic();
        java.setName("Java");
        java.setDescription("Le langage du back-end");
        java = topicRepository.save(java);

        // Act + Assert 1 : abonnement au thème
        mockMvc.perform(post("/api/topics/{id}/subscribe", java.getId())
                        .header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());

        // Act + Assert 2 : création d'un article
        String corpsArticle = """
                {"topicId": %d, "title": "Les records", "content": "Un contenu"}
                """.formatted(java.getId());
        String reponseArticle = mockMvc.perform(post("/api/posts")
                        .header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpsArticle))
                .andExpect(status().isCreated())
                .andExpect(header().exists(HttpHeaders.LOCATION))
                .andExpect(jsonPath("$.authorUsername").value("alice"))
                .andReturn().getResponse().getContentAsString();
        Integer articleId = JsonPath.read(reponseArticle, "$.id");

        // Act + Assert 3 : l'article apparaît dans le fil d'actualité
        mockMvc.perform(get("/api/feed")
                        .header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Les records"))
                .andExpect(jsonPath("$[0].topicName").value("Java"));

        // Act + Assert 4 : ajout puis lecture d'un commentaire
        mockMvc.perform(post("/api/posts/{id}/comments", articleId)
                        .header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content": "Très bon article"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorUsername").value("alice"));

        mockMvc.perform(get("/api/posts/{id}/comments", articleId)
                        .header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].content").value("Très bon article"));

        // Act + Assert 5 : le profil liste l'abonnement
        mockMvc.perform(get("/api/me")
                        .header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("alice"))
                .andExpect(jsonPath("$.subscriptions[0].name").value("Java"));
    }

    // ---------- Outils ----------

    /** Inscrit un utilisateur via l'API et renvoie son token JWT. */
    private String inscrire(String email, String nom) throws Exception {
        String reponse = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpsInscription(email, nom)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(reponse, "$.token");
    }

    private String corpsInscription(String email, String nom) {
        return """
                {"email": "%s", "username": "%s", "password": "%s"}
                """.formatted(email, nom, MOT_DE_PASSE);
    }
}