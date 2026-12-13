package com.openclassrooms.mddapi.service;

import com.openclassrooms.mddapi.dto.AuthResponse;
import com.openclassrooms.mddapi.dto.LoginRequest;
import com.openclassrooms.mddapi.dto.RegisterRequest;
import com.openclassrooms.mddapi.exception.ConflictException;
import com.openclassrooms.mddapi.model.User;
import com.openclassrooms.mddapi.repository.UserRepository;
import com.openclassrooms.mddapi.security.JwtService;
import com.openclassrooms.mddapi.security.UserPrincipal;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthServiceImpl authService;

    // ---------- Inscription ----------

    @Test
    @DisplayName("Inscription valide : l'utilisateur est enregistré normalisé et un token est renvoyé")
    void inscription_avecDonneesValides_enregistreLUtilisateurEtRenvoieUnToken() {
        // Arrange
        RegisterRequest requete = new RegisterRequest("  Alice@Mail.COM ", " alice ", "Motdepasse1!");
        when(userRepository.existsByEmail("alice@mail.com")).thenReturn(false);
        when(userRepository.existsByUsername("alice")).thenReturn(false);
        when(passwordEncoder.encode("Motdepasse1!")).thenReturn("mot-de-passe-hache");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User utilisateur = invocation.getArgument(0);
            utilisateur.setId(1L);
            return utilisateur;
        });
        when(jwtService.generateToken(1L)).thenReturn("token-jwt");

        // Act
        AuthResponse reponse = authService.register(requete);

        // Assert
        assertThat(reponse.token()).isEqualTo("token-jwt");

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User enregistre = captor.getValue();
        assertThat(enregistre.getEmail()).isEqualTo("alice@mail.com");
        assertThat(enregistre.getUsername()).isEqualTo("alice");
        assertThat(enregistre.getPassword()).isEqualTo("mot-de-passe-hache");
    }

    @Test
    @DisplayName("Inscription avec un e-mail déjà utilisé : ConflictException et rien n'est enregistré")
    void inscription_avecEmailDejaUtilise_leveConflictException() {
        // Arrange
        RegisterRequest requete = new RegisterRequest("alice@mail.com", "alice", "Motdepasse1!");
        when(userRepository.existsByEmail("alice@mail.com")).thenReturn(true);

        // Act + Assert
        assertThatThrownBy(() -> authService.register(requete))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Cet e-mail est déjà utilisé");
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    @DisplayName("Inscription avec un nom d'utilisateur déjà utilisé : ConflictException et rien n'est enregistré")
    void inscription_avecNomUtilisateurDejaUtilise_leveConflictException() {
        // Arrange
        RegisterRequest requete = new RegisterRequest("alice@mail.com", "alice", "Motdepasse1!");
        when(userRepository.existsByEmail("alice@mail.com")).thenReturn(false);
        when(userRepository.existsByUsername("alice")).thenReturn(true);

        // Act + Assert
        assertThatThrownBy(() -> authService.register(requete))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Ce nom d'utilisateur est déjà utilisé");
        verify(userRepository, never()).save(any(User.class));
    }

    // ---------- Connexion ----------

    @Test
    @DisplayName("Connexion valide : un token est généré pour l'id de l'utilisateur authentifié")
    void connexion_avecIdentifiantsValides_renvoieUnToken() {
        // Arrange
        LoginRequest requete = new LoginRequest(" alice ", "Motdepasse1!");
        UserPrincipal principal = new UserPrincipal(1L, "alice@mail.com", "mot-de-passe-hache");
        Authentication authentification =
                new UsernamePasswordAuthenticationToken(principal, null, List.of());
        when(authenticationManager.authenticate(any(Authentication.class))).thenReturn(authentification);
        when(jwtService.generateToken(1L)).thenReturn("token-jwt");

        // Act
        AuthResponse reponse = authService.login(requete);

        // Assert
        assertThat(reponse.token()).isEqualTo("token-jwt");

        ArgumentCaptor<Authentication> captor = ArgumentCaptor.forClass(Authentication.class);
        verify(authenticationManager).authenticate(captor.capture());
        assertThat(captor.getValue().getPrincipal()).isEqualTo("alice");
        assertThat(captor.getValue().getCredentials()).isEqualTo("Motdepasse1!");
    }

    @Test
    @DisplayName("Connexion avec un mauvais mot de passe : BadCredentialsException et aucun token")
    void connexion_avecMauvaisMotDePasse_leveBadCredentialsException() {
        // Arrange
        LoginRequest requete = new LoginRequest("alice", "MauvaisMdp1!");
        when(authenticationManager.authenticate(any(Authentication.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        // Act + Assert
        assertThatThrownBy(() -> authService.login(requete))
                .isInstanceOf(BadCredentialsException.class);
        verify(jwtService, never()).generateToken(anyLong());
    }

    @Test
    @DisplayName("Connexion avec un e-mail en majuscules : l'e-mail est transmis en minuscules, comme à l'inscription")
    void connexion_avecEmailEnMajuscules_transmetLEmailEnMinuscules() {
        // Arrange
        LoginRequest requete = new LoginRequest("Alice@Mail.COM", "Motdepasse1!");
        UserPrincipal principal = new UserPrincipal(1L, "alice@mail.com", "mot-de-passe-hache");
        Authentication authentification =
                new UsernamePasswordAuthenticationToken(principal, null, List.of());
        when(authenticationManager.authenticate(any(Authentication.class))).thenReturn(authentification);
        when(jwtService.generateToken(1L)).thenReturn("token-jwt");

        // Act
        authService.login(requete);

        // Assert
        ArgumentCaptor<Authentication> captor = ArgumentCaptor.forClass(Authentication.class);
        verify(authenticationManager).authenticate(captor.capture());
        assertThat(captor.getValue().getPrincipal()).isEqualTo("alice@mail.com");
    }
}