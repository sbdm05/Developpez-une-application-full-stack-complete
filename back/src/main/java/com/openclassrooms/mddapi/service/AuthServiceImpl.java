package com.openclassrooms.mddapi.service;

import com.openclassrooms.mddapi.dto.AuthResponse;
import com.openclassrooms.mddapi.dto.LoginRequest;
import com.openclassrooms.mddapi.dto.RegisterRequest;
import com.openclassrooms.mddapi.exception.ConflictException;
import com.openclassrooms.mddapi.model.User;
import com.openclassrooms.mddapi.repository.UserRepository;
import com.openclassrooms.mddapi.security.JwtService;
import com.openclassrooms.mddapi.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        String username = request.username().trim();

        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("Cet e-mail est déjà utilisé");
        }
        if (userRepository.existsByUsername(username)) {
            throw new ConflictException("Ce nom d'utilisateur est déjà utilisé");
        }

        User user = new User();
        user.setEmail(email);
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(request.password()));

        User saved = userRepository.save(user);
        return new AuthResponse(jwtService.generateToken(saved.getId()));
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        String identifier = normalizeIdentifier(request.identifier());

        // Vérifie identifiant + mot de passe ; lève BadCredentialsException (-> 401) si incorrect
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(identifier, request.password())
        );

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return new AuthResponse(jwtService.generateToken(principal.id()));
    }

    /**
     * Un e-mail est enregistré en minuscules à l'inscription : on le met donc aussi en minuscules
     * à la connexion, sinon la recherche dépend de la collation de la base (MySQL l'ignore, H2 non).
     * Un nom d'utilisateur garde sa casse d'origine.
     * collation = règle de tri et de comparaison des chaines de caractères 
     */
    private String normalizeIdentifier(String identifier) {
        String trimmed = identifier.trim();
        return trimmed.contains("@") ? trimmed.toLowerCase() : trimmed;
    }
}