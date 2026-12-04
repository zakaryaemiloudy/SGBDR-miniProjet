package ma.enset.para.config;

import lombok.RequiredArgsConstructor;
import ma.enset.para.repository.UtilisateurRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.demo.user-password:}")
    private String demoUserPassword;

    @Override
    public void run(String... args) {
        if (demoUserPassword == null || demoUserPassword.isBlank()) {
            return;
        }
        utilisateurRepository.findAll().forEach(user -> {
            if ("!DISABLED!".equals(user.getMotDePasse())) {
                user.setMotDePasse(passwordEncoder.encode(demoUserPassword));
                utilisateurRepository.save(user);
            }
        });
    }
}