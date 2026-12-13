package com.openclassrooms.mddapi.service;

import com.openclassrooms.mddapi.dto.TopicResponse;
import com.openclassrooms.mddapi.exception.NotFoundException;
import com.openclassrooms.mddapi.mapper.TopicMapper;
import com.openclassrooms.mddapi.model.Topic;
import com.openclassrooms.mddapi.model.User;
import com.openclassrooms.mddapi.repository.TopicRepository;
import com.openclassrooms.mddapi.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TopicServiceImplTest {

    @Mock
    private TopicRepository topicRepository;

    @Mock
    private UserRepository userRepository;

    // Vrai mapper (pas de dépendance) : on vérifie ainsi le DTO réellement renvoyé
    @Spy
    private TopicMapper topicMapper = new TopicMapper();

    @InjectMocks
    private TopicServiceImpl topicService;

    // ---------- Liste des thèmes ----------

    @Test
    @DisplayName("Liste des thèmes : chaque thème indique si l'utilisateur y est abonné")
    void listeDesThemes_indiqueLesAbonnementsDeLUtilisateur() {
        // Arrange
        Topic java = creerTheme(1L, "Java");
        Topic angular = creerTheme(2L, "Angular");
        User utilisateur = creerUtilisateur(10L);
        utilisateur.getSubscriptions().add(java);

        when(userRepository.findById(10L)).thenReturn(Optional.of(utilisateur));
        when(topicRepository.findAll(Sort.by("name"))).thenReturn(List.of(angular, java));

        // Act
        List<TopicResponse> themes = topicService.findAll(10L);

        // Assert
        assertThat(themes).hasSize(2);
        assertThat(themes.get(0).name()).isEqualTo("Angular");
        assertThat(themes.get(0).subscribed()).isFalse();
        assertThat(themes.get(1).name()).isEqualTo("Java");
        assertThat(themes.get(1).subscribed()).isTrue();
    }

    @Test
    @DisplayName("Liste des thèmes avec un utilisateur inconnu : NotFoundException")
    void listeDesThemes_avecUtilisateurInconnu_leveNotFoundException() {
        // Arrange
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThatThrownBy(() -> topicService.findAll(99L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Utilisateur introuvable");
    }

    // ---------- Abonnement ----------

    @Test
    @DisplayName("Abonnement : le thème est ajouté aux abonnements de l'utilisateur")
    void abonnement_ajouteLeThemeAuxAbonnements() {
        // Arrange
        Topic java = creerTheme(1L, "Java");
        User utilisateur = creerUtilisateur(10L);
        when(userRepository.findById(10L)).thenReturn(Optional.of(utilisateur));
        when(topicRepository.findById(1L)).thenReturn(Optional.of(java));

        // Act
        topicService.subscribe(10L, 1L);

        // Assert
        assertThat(utilisateur.getSubscriptions()).containsExactly(java);
    }

    @Test
    @DisplayName("Abonnement à un thème inconnu : NotFoundException et aucun abonnement ajouté")
    void abonnement_avecThemeInconnu_leveNotFoundException() {
        // Arrange
        User utilisateur = creerUtilisateur(10L);
        when(userRepository.findById(10L)).thenReturn(Optional.of(utilisateur));
        when(topicRepository.findById(99L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThatThrownBy(() -> topicService.subscribe(10L, 99L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Thème introuvable");
        assertThat(utilisateur.getSubscriptions()).isEmpty();
    }

    // ---------- Désabonnement ----------

    @Test
    @DisplayName("Désabonnement : le thème est retiré des abonnements de l'utilisateur")
    void desabonnement_retireLeThemeDesAbonnements() {
        // Arrange
        Topic java = creerTheme(1L, "Java");
        User utilisateur = creerUtilisateur(10L);
        utilisateur.getSubscriptions().add(java);
        when(userRepository.findById(10L)).thenReturn(Optional.of(utilisateur));
        when(topicRepository.findById(1L)).thenReturn(Optional.of(java));

        // Act
        topicService.unsubscribe(10L, 1L);

        // Assert
        assertThat(utilisateur.getSubscriptions()).isEmpty();
    }

    @Test
    @DisplayName("Désabonnement avec un utilisateur inconnu : NotFoundException")
    void desabonnement_avecUtilisateurInconnu_leveNotFoundException() {
        // Arrange
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThatThrownBy(() -> topicService.unsubscribe(99L, 1L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Utilisateur introuvable");
    }

    // ---------- Outils ----------

    private Topic creerTheme(Long id, String nom) {
        Topic theme = new Topic();
        theme.setId(id);
        theme.setName(nom);
        theme.setDescription("Description de " + nom);
        return theme;
    }

    private User creerUtilisateur(Long id) {
        User utilisateur = new User();
        utilisateur.setId(id);
        utilisateur.setEmail("alice@mail.com");
        utilisateur.setUsername("alice");
        utilisateur.setPassword("mot-de-passe-hache");
        return utilisateur;
    }
}