package com.openclassrooms.mddapi;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import javax.sql.DataSource;
import java.sql.Connection;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class MddApiApplicationTests {

    @Autowired
    private DataSource dataSource;

    @Test
    @DisplayName("Le contexte Spring démarre sur la base H2 de test, sans MySQL")
    void contexteSpring_demarreSurH2_sansMySQL() throws Exception {
        // Arrange : le contexte et la DataSource sont injectés par Spring

        // Act
        String nomDeLaBase;
        try (Connection connexion = dataSource.getConnection()) {
            nomDeLaBase = connexion.getMetaData().getDatabaseProductName();
        }

        // Assert
        assertThat(nomDeLaBase).isEqualTo("H2");
    }
}