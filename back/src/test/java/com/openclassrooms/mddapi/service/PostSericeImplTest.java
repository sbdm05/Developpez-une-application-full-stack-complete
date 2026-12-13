package com.openclassrooms.mddapi.service;

import com.openclassrooms.mddapi.dto.CreatePostRequest;
import com.openclassrooms.mddapi.dto.PostResponse;
import com.openclassrooms.mddapi.exception.NotFoundException;
import com.openclassrooms.mddapi.mapper.PostMapper;
import com.openclassrooms.mddapi.model.Post;
import com.openclassrooms.mddapi.model.Topic;
import com.openclassrooms.mddapi.model.User;
import com.openclassrooms.mddapi.repository.PostRepository;
import com.openclassrooms.mddapi.repository.TopicRepository;
import com.openclassrooms.mddapi.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PostServiceImplTest {

    @Mock
    private PostRepository postRepository;

    @Mock
    private TopicRepository topicRepository;

    @Mock
    private UserRepository userRepository;

    // Vrai mapper (pas de dépendance) : on vérifie le DTO réellement renvoyé
    @Spy
    private PostMapper postMapper = new PostMapper();

    @InjectMocks
    private PostServiceImpl postService;

    // ---------- Fil d'actualité ----------

    @Test
    @DisplayName("Fil d'actualité sans abonnement : liste vide, sans interroger les articles")
    void filActualite_sansAbonnement_renvoieUneListeVide() {
        // Arrange
        User utilisateur = creerUtilisateur(10L, "alice");
        when(userRepository.findById(10L)).thenReturn(Optional.of(utilisateur));

        // Act
        List<PostResponse> fil = postService.getFeed(10L, Sort.Direction.DESC);

        // Assert
        assertThat(fil).isEmpty();
        verifyNoInteractions(postRepository);
    }

    @Test
    @DisplayName("Fil d'actualité : articles des thèmes suivis, triés par date puis par id décroissants")
    void filActualite_avecAbonnements_renvoieLesArticlesTriesDuPlusRecentAuPlusAncien() {
        // Arrange
        Topic java = creerTheme(1L, "Java");
        User utilisateur = creerUtilisateur(10L, "alice");
        utilisateur.getSubscriptions().add(java);
        Post article = creerArticle(100L, "Les records", utilisateur, java);

        when(userRepository.findById(10L)).thenReturn(Optional.of(utilisateur));
        when(postRepository.findByTopicIn(anyCollection(), any(Sort.class))).thenReturn(List.of(article));

        // Act
        List<PostResponse> fil = postService.getFeed(10L, Sort.Direction.DESC);

        // Assert
        assertThat(fil).hasSize(1);
        assertThat(fil.get(0).id()).isEqualTo(100L);
        assertThat(fil.get(0).title()).isEqualTo("Les records");
        assertThat(fil.get(0).authorUsername()).isEqualTo("alice");
        assertThat(fil.get(0).topicName()).isEqualTo("Java");

        ArgumentCaptor<Sort> captorTri = ArgumentCaptor.forClass(Sort.class);
        verify(postRepository).findByTopicIn(anyCollection(), captorTri.capture());
        assertThat(captorTri.getValue())
                .isEqualTo(Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
    }

    @Test
    @DisplayName("Fil d'actualité en tri croissant : le tri demandé est transmis au repository")
    void filActualite_avecTriCroissant_transmetLeTriCroissant() {
        // Arrange
        Topic java = creerTheme(1L, "Java");
        User utilisateur = creerUtilisateur(10L, "alice");
        utilisateur.getSubscriptions().add(java);

        when(userRepository.findById(10L)).thenReturn(Optional.of(utilisateur));
        when(postRepository.findByTopicIn(anyCollection(), any(Sort.class))).thenReturn(List.of());

        // Act
        postService.getFeed(10L, Sort.Direction.ASC);

        // Assert
        ArgumentCaptor<Sort> captorTri = ArgumentCaptor.forClass(Sort.class);
        verify(postRepository).findByTopicIn(anyCollection(), captorTri.capture());
        assertThat(captorTri.getValue())
                .isEqualTo(Sort.by(Sort.Direction.ASC, "createdAt").and(Sort.by(Sort.Direction.ASC, "id")));
    }

    @Test
    @DisplayName("Fil d'actualité avec un utilisateur inconnu : NotFoundException")
    void filActualite_avecUtilisateurInconnu_leveNotFoundException() {
        // Arrange
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThatThrownBy(() -> postService.getFeed(99L, Sort.Direction.DESC))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Utilisateur introuvable");
    }

    // ---------- Création ----------

    @Test
    @DisplayName("Création valide : l'article est enregistré nettoyé, avec l'auteur du token et le thème choisi")
    void creation_avecDonneesValides_enregistreLArticle() {
        // Arrange
        Topic java = creerTheme(1L, "Java");
        User auteur = creerUtilisateur(10L, "alice");
        CreatePostRequest requete = new CreatePostRequest(1L, "  Les records  ", "  Un contenu  ");

        when(userRepository.findById(10L)).thenReturn(Optional.of(auteur));
        when(topicRepository.findById(1L)).thenReturn(Optional.of(java));
        when(postRepository.save(any(Post.class))).thenAnswer(invocation -> {
            Post article = invocation.getArgument(0);
            article.setId(100L);
            article.setCreatedAt(LocalDateTime.of(2026, 12, 4, 10, 0));
            return article;
        });

        // Act
        PostResponse reponse = postService.create(10L, requete);

        // Assert
        ArgumentCaptor<Post> captor = ArgumentCaptor.forClass(Post.class);
        verify(postRepository).save(captor.capture());
        Post enregistre = captor.getValue();
        assertThat(enregistre.getTitle()).isEqualTo("Les records");
        assertThat(enregistre.getContent()).isEqualTo("Un contenu");
        assertThat(enregistre.getAuthor()).isSameAs(auteur);
        assertThat(enregistre.getTopic()).isSameAs(java);

        assertThat(reponse.id()).isEqualTo(100L);
        assertThat(reponse.authorUsername()).isEqualTo("alice");
        assertThat(reponse.topicId()).isEqualTo(1L);
    }

    @Test
    @DisplayName("Création avec un thème inconnu : NotFoundException et rien n'est enregistré")
    void creation_avecThemeInconnu_leveNotFoundException() {
        // Arrange
        User auteur = creerUtilisateur(10L, "alice");
        CreatePostRequest requete = new CreatePostRequest(99L, "Titre", "Contenu");
        when(userRepository.findById(10L)).thenReturn(Optional.of(auteur));
        when(topicRepository.findById(99L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThatThrownBy(() -> postService.create(10L, requete))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Thème introuvable");
        verify(postRepository, never()).save(any(Post.class));
    }

    // ---------- Détail ----------

    @Test
    @DisplayName("Détail d'un article existant : l'article est renvoyé avec son auteur et son thème")
    void detail_articleExistant_renvoieLArticle() {
        // Arrange
        Topic java = creerTheme(1L, "Java");
        User auteur = creerUtilisateur(10L, "alice");
        Post article = creerArticle(100L, "Les records", auteur, java);
        when(postRepository.findWithAuthorAndTopicById(100L)).thenReturn(Optional.of(article));

        // Act
        PostResponse reponse = postService.getById(100L);

        // Assert
        assertThat(reponse.id()).isEqualTo(100L);
        assertThat(reponse.title()).isEqualTo("Les records");
        assertThat(reponse.authorUsername()).isEqualTo("alice");
        assertThat(reponse.topicName()).isEqualTo("Java");
    }

    @Test
    @DisplayName("Détail d'un article inexistant : NotFoundException")
    void detail_articleInexistant_leveNotFoundException() {
        // Arrange
        when(postRepository.findWithAuthorAndTopicById(999L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThatThrownBy(() -> postService.getById(999L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Article introuvable");
    }

    // ---------- Outils ----------

    private Topic creerTheme(Long id, String nom) {
        Topic theme = new Topic();
        theme.setId(id);
        theme.setName(nom);
        return theme;
    }

    private User creerUtilisateur(Long id, String nom) {
        User utilisateur = new User();
        utilisateur.setId(id);
        utilisateur.setEmail(nom + "@mail.com");
        utilisateur.setUsername(nom);
        utilisateur.setPassword("mot-de-passe-hache");
        return utilisateur;
    }

    private Post creerArticle(Long id, String titre, User auteur, Topic theme) {
        Post article = new Post();
        article.setId(id);
        article.setTitle(titre);
        article.setContent("Contenu de " + titre);
        article.setAuthor(auteur);
        article.setTopic(theme);
        article.setCreatedAt(LocalDateTime.of(2026, 12, 4, 10, 0));
        return article;
    }
}