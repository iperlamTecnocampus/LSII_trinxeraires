package com.tecnocampus.LS2.protube_back.services.mappers;

import com.tecnocampus.LS2.protube_back.model.Comment;
import com.tecnocampus.LS2.protube_back.model.User;
import com.tecnocampus.LS2.protube_back.model.Video;
import com.tecnocampus.LS2.protube_back.services.DTO.out.CommentDTO;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

class CommentMapperTest {

    private final VideoUserMapper videoUserMapper = new VideoUserMapper();
    private final CommentMapper mapper = new CommentMapper(videoUserMapper);

    @Test
    void toDtoMapsCommentFieldsCorrectly() throws Exception {
        User user = new User("johndoe", "john@example.com");
        user.setDisplayName("John Doe");
        user.setPictureFid("pic123");
        Video video = new Video();
        Comment comment = new Comment("Great video!", user, video);

        CommentDTO dto = mapper.toDTO(comment);

        assertNotNull(dto);
        assertEquals("Great video!", dto.comment());
        assertNotNull(dto.author());
        assertEquals("johndoe", dto.author().userName());
        assertEquals(0L, dto.likes());
        assertEquals(false, dto.likedByCurrentUser());
    }

    @Test
    void toDtoMapsCommentLikeCountAndCurrentUserState() {
        User user = new User("johndoe", "john@example.com");
        Comment comment = new Comment("Great video!", user, new Video());
        comment.addLike(new com.tecnocampus.LS2.protube_back.model.LikeComment(user, comment));

        CommentDTO dto = mapper.toDTO(comment, true);

        assertEquals(1L, dto.likes());
        assertEquals(true, dto.likedByCurrentUser());
    }

    @Test
    void toDtoReturnsNullWhenCommentIsNull() {
        assertNull(mapper.toDTO(null));
    }

    @Test
    void toDtoHandlesNullLikesAndNullReplies() throws Exception {
        User user = new User("johndoe", "john@example.com");
        Comment comment = new Comment("No likes set", user, new Video());
        Field likesField = Comment.class.getDeclaredField("likes");
        likesField.setAccessible(true);
        likesField.set(comment, null);

        CommentDTO dto = mapper.toDTO(comment, false, null);

        assertNotNull(dto);
        assertEquals(0L, dto.likes());
        assertEquals(java.util.List.of(), dto.replies());
    }

    @Test
    void toEntityHandlesAllNullAndPartialNullArguments() {
        User user = new User("johndoe", "john@example.com");
        Video video = new Video();

        assertNull(mapper.toEntity(null, null, null));
        assertNotNull(mapper.toEntity(null, user, null));
        assertNotNull(mapper.toEntity(null, null, video));
        assertNotNull(mapper.toEntity("only text", null, null));
    }

    @Test
    void toEntityCreatesCommentCorrectly() throws Exception {
        User user = new User("johndoe", "john@example.com");
        Video video = new Video();

        Comment comment = mapper.toEntity("Great video!", user, video);

        assertNotNull(comment);
        assertEquals("Great video!", fieldValue(comment, "comment"));
        assertEquals(user, fieldValue(comment, "user"));
        assertEquals(video, fieldValue(comment, "video"));
    }

    private Object fieldValue(Object target, String fieldName) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        return field.get(target);
    }
}
