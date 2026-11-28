package com.tecnocampus.LS2.protube_back.persistence;

import com.tecnocampus.LS2.protube_back.model.User;
import com.tecnocampus.LS2.protube_back.model.Video;
import com.tecnocampus.LS2.protube_back.model.View;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

import java.time.LocalDateTime;
import java.util.List;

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

    @Test
    void findByVideoUuidOrderByTimestampAscReturnsChronologicalViewsForVideo() {
        User author = userRepository.save(new User("chrono-author", "chrono-author@example.com"));
        User viewer = userRepository.save(new User("chrono-viewer", "chrono-viewer@example.com"));
        Video video = videoRepository.save(new Video("Chrono video", "Description", author));
        Video otherVideo = videoRepository.save(new Video("Other video", "Description", author));

        View laterView = new View(null, video);
        laterView.setTimestamp(LocalDateTime.of(2026, 11, 28, 12, 0));
        View earlierView = new View(viewer, video);
        earlierView.setTimestamp(LocalDateTime.of(2026, 11, 27, 9, 0));
        View otherView = new View(viewer, otherVideo);
        otherView.setTimestamp(LocalDateTime.of(2026, 11, 26, 8, 0));

        viewRepository.saveAll(List.of(laterView, earlierView, otherView));
        viewRepository.flush();

        List<View> views = viewRepository.findByVideoUuidOrderByTimestampAsc(video.getUuid());
        assertThat(views).hasSize(2);
        assertThat(views.get(0).getTimestamp()).isEqualTo(LocalDateTime.of(2026, 11, 27, 9, 0));
        assertThat(views.get(0).getUser()).isEqualTo(viewer);
        assertThat(views.get(1).getTimestamp()).isEqualTo(LocalDateTime.of(2026, 11, 28, 12, 0));
        assertThat(views.get(1).getUser()).isNull();
    }
}
