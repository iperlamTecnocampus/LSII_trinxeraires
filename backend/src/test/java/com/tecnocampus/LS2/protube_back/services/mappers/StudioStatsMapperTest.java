package com.tecnocampus.LS2.protube_back.services.mappers;

import com.tecnocampus.LS2.protube_back.model.Comment;
import com.tecnocampus.LS2.protube_back.model.Like;
import com.tecnocampus.LS2.protube_back.model.User;
import com.tecnocampus.LS2.protube_back.model.Video;
import com.tecnocampus.LS2.protube_back.model.View;
import com.tecnocampus.LS2.protube_back.services.DTO.out.StudioStatsDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.VideoInfoDTO;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StudioStatsMapperTest {

    private final StudioStatsMapper mapper = new StudioStatsMapper();

    @Test
    void toDtoReturnsNullWhenVideosIsNull() {
        assertNull(mapper.toDTO(null, List.of()));
    }

    @Test
    void toDtoAggregatesTotalsAndHandlesNullCollections() {
        User author = new User("creator", "creator@example.com");
        Video first = new Video("First", "Desc 1", author);
        first.addView(new View(author, first));
        first.addView(new View(null, first));
        first.addLike(new Like(author, first));
        first.addComment(new Comment("Nice", author, first));

        Video second = new Video("Second", "Desc 2", author);
        second.setViews(null);
        second.setLikes(null);
        second.setComments(null);

        VideoInfoDTO dto = new VideoInfoDTO(
                UUID.randomUUID(), null, null, "First", "Desc 1", null, null,
                List.of(), List.of(), 1L, 2L, false
        );

        StudioStatsDTO stats = mapper.toDTO(List.of(first, second), List.of(dto));

        assertNotNull(stats);
        assertEquals(2L, stats.totalVideos());
        assertEquals(2L, stats.totalViews());
        assertEquals(1L, stats.totalLikes());
        assertEquals(1L, stats.totalComments());
        assertEquals(1, stats.videos().size());

        StudioStatsDTO withNullDtos = mapper.toDTO(List.of(second), null);
        assertNotNull(withNullDtos);
        assertTrue(withNullDtos.videos().isEmpty());
    }
}
