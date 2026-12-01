package com.tecnocampus.LS2.protube_back.services.mappers;

import com.tecnocampus.LS2.protube_back.model.Comment;
import com.tecnocampus.LS2.protube_back.model.Like;
import com.tecnocampus.LS2.protube_back.model.User;
import com.tecnocampus.LS2.protube_back.model.Video;
import com.tecnocampus.LS2.protube_back.model.View;
import com.tecnocampus.LS2.protube_back.services.DTO.out.VideoStatisticsDTO;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VideoStatisticsMapperTest {

    private final VideoStatisticsMapper mapper = new VideoStatisticsMapper();

    @Test
    void toDtoReturnsNullWhenVideoIsNull() {
        assertNull(mapper.toDTO(null, List.of()));
    }

    @Test
    void toDtoMapsBreakdownAndChronologicalViewsOverTime() {
        User author = new User("creator", "creator@example.com");
        Video video = new Video("Stats Video", "Description", author);
        video.setThumbnailFid("thumb-1");
        video.setUploadedAt(LocalDateTime.of(2026, 11, 25, 10, 0));
        video.addLike(new Like(author, video));
        video.addComment(new Comment("Comment 1", author, video));

        View day2Anon = new View(null, video);
        day2Anon.setTimestamp(LocalDateTime.of(2026, 11, 28, 12, 0));
        View day1Auth = new View(author, video);
        day1Auth.setTimestamp(LocalDateTime.of(2026, 11, 26, 9, 0));
        View day1Anon = new View(null, video);
        day1Anon.setTimestamp(LocalDateTime.of(2026, 11, 26, 14, 0));
        View noTimestampAuth = new View(author, video);

        VideoStatisticsDTO dto = mapper.toDTO(video, List.of(day2Anon, day1Auth, day1Anon, noTimestampAuth));

        assertNotNull(dto);
        assertEquals("Stats Video", dto.title());
        assertEquals("thumb-1", dto.thumbnailFid());
        assertEquals(4L, dto.totalViews());
        assertEquals(2L, dto.authenticatedViews());
        assertEquals(2L, dto.anonymousViews());
        assertEquals(1L, dto.likes());
        assertEquals(1L, dto.comments());
        assertEquals(2, dto.viewsOverTime().size());

        assertEquals(LocalDate.of(2026, 11, 26), dto.viewsOverTime().get(0).date());
        assertEquals(2L, dto.viewsOverTime().get(0).totalViews());
        assertEquals(1L, dto.viewsOverTime().get(0).authenticatedViews());
        assertEquals(1L, dto.viewsOverTime().get(0).anonymousViews());

        assertEquals(LocalDate.of(2026, 11, 28), dto.viewsOverTime().get(1).date());
        assertEquals(1L, dto.viewsOverTime().get(1).totalViews());
        assertEquals(0L, dto.viewsOverTime().get(1).authenticatedViews());
        assertEquals(1L, dto.viewsOverTime().get(1).anonymousViews());
    }

    @Test
    void toDtoHandlesNullViewsAndCollections() {
        User author = new User("creator", "creator@example.com");
        Video video = new Video("Empty Stats", "Description", author);
        video.setLikes(null);
        video.setComments(null);

        VideoStatisticsDTO dto = mapper.toDTO(video, null);

        assertNotNull(dto);
        assertEquals(0L, dto.totalViews());
        assertEquals(0L, dto.authenticatedViews());
        assertEquals(0L, dto.anonymousViews());
        assertEquals(0L, dto.likes());
        assertEquals(0L, dto.comments());
        assertTrue(dto.viewsOverTime().isEmpty());
    }
}
