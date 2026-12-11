package com.tecnocampus.LS2.protube_back.controller;

import com.tecnocampus.LS2.protube_back.configuration.E2eSecurityConfig;
import com.tecnocampus.LS2.protube_back.configuration.SecurityConfig;
import com.tecnocampus.LS2.protube_back.controller.exceptionHandler.DomainExceptionHandler;
import com.tecnocampus.LS2.protube_back.model.User;
import com.tecnocampus.LS2.protube_back.persistence.UserRepository;
import com.tecnocampus.LS2.protube_back.services.DTO.out.UserDTO;
import com.tecnocampus.LS2.protube_back.services.ProTubeOAuth2UserService;
import com.tecnocampus.LS2.protube_back.services.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        value = {E2eAuthController.class, AuthController.class},
        properties = "pro_tube.frontend.url=http://localhost:8080"
)
@Import({E2eSecurityConfig.class, SecurityConfig.class, DomainExceptionHandler.class})
@ActiveProfiles("e2e")
class E2eAuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private UserRepository userRepository;

    @MockBean
    private UserService userService;

    @MockBean
    private ProTubeOAuth2UserService oauth2UserService;

    @Test
    void loginCreatesDefaultUserAndAuthenticatesSession() throws Exception {
        when(userRepository.findById("e2e_user")).thenReturn(Optional.empty());
        when(userRepository.findByEmailIgnoreCase("e2e_user@protube.test")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(userService.getUser("e2e_user")).thenReturn(new UserDTO(
                null, null, "e2e_user", "E2E Test User", null, "e2e_user@protube.test",
                LocalDate.of(2026, 1, 1), List.of(), 0L, List.of()
        ));

        MvcResult loginResult = mockMvc.perform(post("/api/e2e/login"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userName").value("e2e_user"))
                .andExpect(jsonPath("$.displayName").value("E2E Test User"))
                .andExpect(jsonPath("$.email").value("e2e_user@protube.test"))
                .andReturn();

        verify(userRepository).save(any(User.class));

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userName").value("e2e_user"))
                .andExpect(jsonPath("$.email").value("e2e_user@protube.test"));
    }

    @Test
    void loginReusesExistingCustomUser() throws Exception {
        User existing = new User("reviewer", "reviewer@protube.test");
        existing.setDisplayName("Reviewer Account");
        when(userRepository.findById("reviewer")).thenReturn(Optional.of(existing));

        mockMvc.perform(post("/api/e2e/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"reviewer","email":"reviewer@protube.test","displayName":"Reviewer Account"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userName").value("reviewer"))
                .andExpect(jsonPath("$.displayName").value("Reviewer Account"))
                .andExpect(jsonPath("$.email").value("reviewer@protube.test"));
    }

    @Test
    void loginFallsBackToDefaultsWhenRequestFieldsAreBlank() throws Exception {
        User existing = new User("e2e_user", "e2e_user@protube.test");
        when(userRepository.findById("e2e_user")).thenReturn(Optional.of(existing));

        mockMvc.perform(post("/api/e2e/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"   ","email":"","displayName":" "}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userName").value("e2e_user"))
                .andExpect(jsonPath("$.email").value("e2e_user@protube.test"));
    }
}
