package com.tecnocampus.LS2.protube_back.controller;

import com.tecnocampus.LS2.protube_back.model.User;
import com.tecnocampus.LS2.protube_back.persistence.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@Profile("e2e")
@RequestMapping("/api/e2e")
public class E2eAuthController {

    private static final String DEFAULT_USERNAME = "e2e_user";
    private static final String DEFAULT_DISPLAY_NAME = "E2E Test User";

    private final UserRepository userRepository;
    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();

    public E2eAuthController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<E2eLoginResponse> login(
            @RequestBody(required = false) E2eLoginRequest body,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        String username = normalize(body != null ? body.username() : null, DEFAULT_USERNAME);
        String email = normalize(body != null ? body.email() : null, username + "@protube.test");
        String displayName = normalize(body != null ? body.displayName() : null, DEFAULT_DISPLAY_NAME);

        User user = userRepository.findById(username)
                .or(() -> userRepository.findByEmailIgnoreCase(email))
                .orElseGet(() -> {
                    User created = new User(username, email);
                    created.setDisplayName(displayName);
                    return userRepository.save(created);
                });

        Map<String, Object> attributes = new LinkedHashMap<>();
        attributes.put("username", user.getUsername());
        attributes.put("email", user.getEmail());
        attributes.put("name", user.getDisplayName() != null ? user.getDisplayName() : user.getUsername());

        DefaultOAuth2User principal = new DefaultOAuth2User(
                List.of(new SimpleGrantedAuthority("ROLE_USER")),
                attributes,
                "username"
        );
        OAuth2AuthenticationToken authentication =
                new OAuth2AuthenticationToken(principal, principal.getAuthorities(), "google");

        request.getSession(true);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);

        return ResponseEntity.ok(new E2eLoginResponse(
                user.getUsername(),
                user.getDisplayName(),
                user.getEmail()
        ));
    }

    private static String normalize(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return value.trim();
    }

    public record E2eLoginRequest(String username, String email, String displayName) {
    }

    public record E2eLoginResponse(String userName, String displayName, String email) {
    }
}
