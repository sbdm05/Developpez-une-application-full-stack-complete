package com.openclassrooms.mddapi.service;

import com.openclassrooms.mddapi.dto.ProfileResponse;
import com.openclassrooms.mddapi.dto.UpdateProfileRequest;
import com.openclassrooms.mddapi.exception.ConflictException;
import com.openclassrooms.mddapi.exception.NotFoundException;
import com.openclassrooms.mddapi.mapper.TopicMapper;
import com.openclassrooms.mddapi.mapper.UserMapper;
import com.openclassrooms.mddapi.model.Topic;
import com.openclassrooms.mddapi.model.User;
import com.openclassrooms.mddapi.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    // Vrais mappers (pas de base ni de Spring) : on vérifie le profil réellement renvoyé
    @Spy
    private UserMapper userMapper = new UserMapper(new TopicMapper());

    @InjectMocks
    private UserServiceImpl userService;

    // ---------- Consultation du profil ----------

    @Test
    @DisplayName("Profil d'un utilisateur existant : infos sans mot de passe et abonnements triés par nom")
    void profil_utilisateurExistant_renvoieLeProfilAvecAbonnementsTries() {
        // Arrange
        User alice = creerUtilisateur(10L, "alice@mail.com", "alice");
        alice.getSubscriptions().add(creerTheme(1L, "Java"));
        alice.getSubscriptions().add(creerTheme(2L, "Angular"));
        when(userRepository.findById(10L)).thenReturn(Optional.of(alice));

        // Act
        ProfileResponse profil = userService.getProfile(10L);

        // Assert
        assertThat(profil.id()).isEqualTo(10L);
        assertThat(profil.email()).isEqualTo("alice@mail.com");
        assertThat(profil.username()).isEqualTo("alice");
        assertThat(profil.subscriptions()).hasSize(2);
        assertThat(profil.subscriptions().get(0).name()).isEqualTo("Angular");
        assertThat(profil.subscriptions().get(1).name()).isEqualTo("Java");
        assertThat(profil.subscriptions()).allMatch(theme -> theme.subscribed());
    }

    @Test
    @DisplayName("Profil d'un utilisateur inconnu : NotFoundException")
    void profil_utilisateurInconnu_leveNotFoundException() {
        // Arrange
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThatThrownBy(() -> userService.getProfile(99L))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Utilisateur introuvable");
    }

    // ---------- Modification du profil ----------

    @Test
    @DisplayName("Modification valide sans mot de passe : e-mail et nom mis à jour, mot de passe inchangé")
    void modification_avecNouvelEmailEtNom_metAJourLeProfil() {
        // Arrange
        User alice = creerUtilisateur(10L, "alice@mail.com", "alice");
        UpdateProfileRequest requete = new UpdateProfileRequest("  Alicia@Mail.COM ", " alicia ", null);
        when(userRepository.findById(10L)).thenReturn(Optional.of(alice));
        when(userRepository.existsByEmail("alicia@mail.com")).thenReturn(false);
        when(userRepository.existsByUsername("alicia")).thenReturn(false);

        // Act
        ProfileResponse profil = userService.updateProfile(10L, requete);

        // Assert
        assertThat(alice.getEmail()).isEqualTo("alicia@mail.com");
        assertThat(alice.getUsername()).isEqualTo("alicia");
        assertThat(alice.getPassword()).isEqualTo("ancien-hash");
        assertThat(profil.email()).isEqualTo("alicia@mail.com");
        assertThat(profil.username()).isEqualTo("alicia");
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    @DisplayName("Modification avec un nouveau mot de passe : il est enregistré haché")
    void modification_avecNouveauMotDePasse_enregistreLeMotDePasseHache() {
        // Arrange
        User alice = creerUtilisateur(10L, "alice@mail.com", "alice");
        UpdateProfileRequest requete = new UpdateProfileRequest("alice@mail.com", "alice", "Nouveau1!");
        when(userRepository.findById(10L)).thenReturn(Optional.of(alice));
        when(passwordEncoder.encode("Nouveau1!")).thenReturn("nouveau-hash");

        // Act
        userService.updateProfile(10L, requete);

        // Assert
        assertThat(alice.getPassword()).isEqualTo("nouveau-hash");
    }

    @Test
    @DisplayName("Modification avec un mot de passe vide : l'ancien mot de passe est conservé")
    void modification_avecMotDePasseVide_conserveLAncienMotDePasse() {
        // Arrange
        User alice = creerUtilisateur(10L, "alice@mail.com", "alice");
        UpdateProfileRequest requete = new UpdateProfileRequest("alice@mail.com", "alice", "");
        when(userRepository.findById(10L)).thenReturn(Optional.of(alice));

        // Act
        userService.updateProfile(10L, requete);

        // Assert
        assertThat(alice.getPassword()).isEqualTo("ancien-hash");
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    @DisplayName("Modification en gardant son e-mail et son nom : pas de conflit avec soi-même")
    void modification_avecSesPropresEmailEtNom_neVerifiePasLUnicite() {
        // Arrange
        User alice = creerUtilisateur(10L, "alice@mail.com", "alice");
        UpdateProfileRequest requete = new UpdateProfileRequest("alice@mail.com", "alice", null);
        when(userRepository.findById(10L)).thenReturn(Optional.of(alice));

        // Act
        ProfileResponse profil = userService.updateProfile(10L, requete);

        // Assert
        assertThat(profil.email()).isEqualTo("alice@mail.com");
        verify(userRepository, never()).existsByEmail(anyString());
        verify(userRepository, never()).existsByUsername(anyString());
    }

    @Test
    @DisplayName("Modification avec un e-mail déjà pris par un autre compte : ConflictException et profil inchangé")
    void modification_avecEmailDejaUtilise_leveConflictException() {
        // Arrange
        User alice = creerUtilisateur(10L, "alice@mail.com", "alice");
        UpdateProfileRequest requete = new UpdateProfileRequest("bob@mail.com", "alice", null);
        when(userRepository.findById(10L)).thenReturn(Optional.of(alice));
        when(userRepository.existsByEmail("bob@mail.com")).thenReturn(true);

        // Act + Assert
        assertThatThrownBy(() -> userService.updateProfile(10L, requete))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Cet e-mail est déjà utilisé");
        assertThat(alice.getEmail()).isEqualTo("alice@mail.com");
    }

    @Test
    @DisplayName("Modification avec un nom déjà pris par un autre compte : ConflictException et profil inchangé")
    void modification_avecNomUtilisateurDejaUtilise_leveConflictException() {
        // Arrange
        User alice = creerUtilisateur(10L, "alice@mail.com", "alice");
        UpdateProfileRequest requete = new UpdateProfileRequest("alice@mail.com", "bob", null);
        when(userRepository.findById(10L)).thenReturn(Optional.of(alice));
        when(userRepository.existsByUsername("bob")).thenReturn(true);

        // Act + Assert
        assertThatThrownBy(() -> userService.updateProfile(10L, requete))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Ce nom d'utilisateur est déjà utilisé");
        assertThat(alice.getUsername()).isEqualTo("alice");
    }

    // ---------- Outils ----------

    private User creerUtilisateur(Long id, String email, String nom) {
        User utilisateur = new User();
        utilisateur.setId(id);
        utilisateur.setEmail(email);
        utilisateur.setUsername(nom);
        utilisateur.setPassword("ancien-hash");
        return utilisateur;
    }

    private Topic creerTheme(Long id, String nom) {
        Topic theme = new Topic();
        theme.setId(id);
        theme.setName(nom);
        return theme;
    }
}