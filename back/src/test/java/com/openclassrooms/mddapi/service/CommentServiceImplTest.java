package com.openclassrooms.mddapi.service;

import com.openclassrooms.mddapi.dto.CommentResponse;
import com.openclassrooms.mddapi.dto.CreateCommentRequest;
import com.openclassrooms.mddapi.exception.NotFoundException;
import com.openclassrooms.mddapi.mapper.CommentMapper;
import com.openclassrooms.mddapi.model.Comment;
import com.openclassrooms.mddapi.model.Post;
import com.openclassrooms.mddapi.model.User;
import com.openclassrooms.mddapi.repository.CommentRepository;
import com.openclassrooms.mddapi.repository.PostRepository;
import com.openclassrooms.mddapi.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CommentServiceImplTest {

    @Mock
    private CommentRepository commentRepository;

    @Mock
    private PostRepository postRepository;

    @Mock
    private UserRepository userRepository;

    // Vrai mapper (pas de dépendance) : on vérifie le DTO réellement renvoyé
    @Spy
    private CommentMapper commentMapper = new CommentMapper();

    @InjectMocks
    private CommentServiceImpl commentService;

    // ---------- Liste des commentaires ----------

    @Test
    @DisplayName("Commentaires d'un article existant : renvoyés dans l'ordre fourni par le repository")
    void listeCommentaires_articleExistant_renvoieLesCommentaires() {
        // Arrange
        User alice = creerUtilisateur(10L, "alice");
        User bob = creerUtilisateur(11L, "bob");
        Post article = creerArticle(100L);
        Comment premier = creerCommentaire(1L, "Premier", alice, article);
        Comment second = creerCommentaire(2L, "Second", bob, article);

        when(postRepository.existsById(100L)).thenReturn(true);
        when(commentRepository.findByPostIdOrderByCreatedAtAscIdAsc(100L)).thenReturn(List.of(premier, second));

        // Act
        List<CommentResponse> commentaires = commentService.findByPost(100L);

        // Assert
        assertThat(commentaires).hasSize(2);
        assertThat(commentaires.get(0).content()).isEqualTo("Premier");
        assertThat(commentaires.get(0).authorUsername()).isEqualTo("alice");
        assertThat(commentaires.get(1).content()).isEqualTo("Second");
        assertThat(commentaires.get(1).authorUsername()).isEqualTo("bob");
    }

    @Test
    @DisplayName("Commentaires d'un article sans commentaire : liste vide (et non une erreur)")
    void listeCommentaires_articleSansCommentaire_renvoieUneListeVide() {
        // Arrange
        when(postRepository.existsById(100L)).thenReturn(true);
        when(commentRepository.findByPostIdOrderByCreatedAtAscIdAsc(100L)).thenReturn(List.of());

        // Act
        List<CommentResponse> commentaires = commentService.findByPost(100L);

        // Assert
        assertThat(commentaires).isEmpty();
    }

    @Test
    @DisplayName("Commentaires d'un article inexistant : NotFoundException, sans chercher les commentaires")
    void listeCommentaires_articleInexistant_leveNotFoundException() {
        // Arrange
        when(postRepository.existsById(999L)).thenReturn(false);

        // Act + Assert
        assertThatThrownBy(() -> commentService.findByPost(999L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Article introuvable");
        verifyNoInteractions(commentRepository);
    }

    // ---------- Ajout d'un commentaire ----------

    @Test
    @DisplayName("Ajout valide : le commentaire est enregistré nettoyé, avec l'auteur du token et l'article de l'URL")
    void ajout_avecDonneesValides_enregistreLeCommentaire() {
        // Arrange
        User auteur = creerUtilisateur(10L, "alice");
        Post article = creerArticle(100L);
        CreateCommentRequest requete = new CreateCommentRequest("  Très bon article  ");

        when(postRepository.findById(100L)).thenReturn(Optional.of(article));
        when(userRepository.findById(10L)).thenReturn(Optional.of(auteur));
        when(commentRepository.save(any(Comment.class))).thenAnswer(invocation -> {
            Comment commentaire = invocation.getArgument(0);
            commentaire.setId(1L);
            commentaire.setCreatedAt(LocalDateTime.of(2026, 12, 4, 10, 0));
            return commentaire;
        });

        // Act
        CommentResponse reponse = commentService.create(100L, 10L, requete);

        // Assert
        ArgumentCaptor<Comment> captor = ArgumentCaptor.forClass(Comment.class);
        verify(commentRepository).save(captor.capture());
        Comment enregistre = captor.getValue();
        assertThat(enregistre.getContent()).isEqualTo("Très bon article");
        assertThat(enregistre.getAuthor()).isSameAs(auteur);
        assertThat(enregistre.getPost()).isSameAs(article);

        assertThat(reponse.id()).isEqualTo(1L);
        assertThat(reponse.authorUsername()).isEqualTo("alice");
    }

    @Test
    @DisplayName("Ajout sur un article inexistant : NotFoundException et rien n'est enregistré")
    void ajout_surArticleInexistant_leveNotFoundException() {
        // Arrange
        CreateCommentRequest requete = new CreateCommentRequest("Commentaire");
        when(postRepository.findById(999L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThatThrownBy(() -> commentService.create(999L, 10L, requete))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Article introuvable");
        verify(commentRepository, never()).save(any(Comment.class));
    }

    @Test
    @DisplayName("Ajout par un utilisateur inconnu : NotFoundException et rien n'est enregistré")
    void ajout_parUtilisateurInconnu_leveNotFoundException() {
        // Arrange
        Post article = creerArticle(100L);
        CreateCommentRequest requete = new CreateCommentRequest("Commentaire");
        when(postRepository.findById(100L)).thenReturn(Optional.of(article));
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThatThrownBy(() -> commentService.create(100L, 99L, requete))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Utilisateur introuvable");
        verify(commentRepository, never()).save(any(Comment.class));
    }

    // ---------- Outils ----------

    private User creerUtilisateur(Long id, String nom) {
        User utilisateur = new User();
        utilisateur.setId(id);
        utilisateur.setEmail(nom + "@mail.com");
        utilisateur.setUsername(nom);
        utilisateur.setPassword("mot-de-passe-hache");
        return utilisateur;
    }

    private Post creerArticle(Long id) {
        Post article = new Post();
        article.setId(id);
        article.setTitle("Un article");
        article.setContent("Un contenu");
        return article;
    }

    private Comment creerCommentaire(Long id, String contenu, User auteur, Post article) {
        Comment commentaire = new Comment();
        commentaire.setId(id);
        commentaire.setContent(contenu);
        commentaire.setAuthor(auteur);
        commentaire.setPost(article);
        commentaire.setCreatedAt(LocalDateTime.of(2026, 12, 4, 10, 0));
        return commentaire;
    }
}