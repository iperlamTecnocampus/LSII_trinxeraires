package com.tecnocampus.LS2.protube_back.persistence;

import com.tecnocampus.LS2.protube_back.model.User;
import com.tecnocampus.LS2.protube_back.model.Video;
import com.tecnocampus.LS2.protube_back.model.View;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
class ViewRepositoryTest {

    @Autowired
    private ViewRepository viewRepository;

    @Autowired
    private VideoRepository videoRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void countByVideoUuidCountsAuthenticatedAndAnonymousViews() {
        User author = userRepository.save(new User("view-author", "view-author@example.com"));
        User viewer = userRepository.save(new User("view-viewer", "view-viewer@example.com"));
        Video video = videoRepository.save(new Video("Viewed video", "Description", author));
        Video otherVideo = videoRepository.save(new Video("Other video", "Description", author));

        viewRepository.save(new View(viewer, video));
        viewRepository.save(new View(null, video));
        viewRepository.save(new View(viewer, otherVideo));
        viewRepository.flush();

        assertThat(viewRepository.countByVideoUuid(video.getUuid())).isEqualTo(2L);
        assertThat(viewRepository.countByVideoUuid(otherVideo.getUuid())).isEqualTo(1L);
    }
}
