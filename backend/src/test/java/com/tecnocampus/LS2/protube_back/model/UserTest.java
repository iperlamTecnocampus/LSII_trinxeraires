package com.tecnocampus.LS2.protube_back.model;

import jakarta.persistence.CascadeType;
import jakarta.persistence.OneToMany;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UserTest {

    @Test
    void constructorSetsUsernameAndEmailAndInitializesRelations() throws Exception {
        User user = new User("alice", "alice@example.com");

        assertEquals("alice", fieldValue(user, "username"));
        assertEquals("alice@example.com", fieldValue(user, "email"));
        assertEmptyRelation(user, "subscribedTo");
        assertEmptyRelation(user, "subscribers");
        assertEmptyRelation(user, "videos");
        assertEmptyRelation(user, "likedComments");
    }

    @Test
    void onCreateDefaultsJoinDateAndDisplayName() throws Exception {
        User user = new User("alice", "alice@example.com");

        user.onCreate();

        assertEquals(LocalDate.now(), fieldValue(user, "joinDate"));
        assertEquals("alice", fieldValue(user, "displayName"));
    }

    @Test
    void onCreatePreservesExistingJoinDateAndDisplayName() throws Exception {
        User user = new User("alice", "alice@example.com");
        LocalDate joinDate = LocalDate.of(2020, 1, 2);
        setFieldValue(user, "joinDate", joinDate);
        setFieldValue(user, "displayName", "Alice A.");

        user.onCreate();

        assertSame(joinDate, fieldValue(user, "joinDate"));
        assertEquals("Alice A.", fieldValue(user, "displayName"));
    }

    @Test
    void likedVideosCascadePersistAndMerge() throws Exception {
        OneToMany mapping = User.class.getDeclaredField("likedVideos").getAnnotation(OneToMany.class);

        assertTrue(Arrays.asList(mapping.cascade()).contains(CascadeType.PERSIST));
        assertTrue(Arrays.asList(mapping.cascade()).contains(CascadeType.MERGE));
    }

    @Test
    void settersAndSelectiveLikeRemovalPreserveOtherLikes() {
        User user = new User("alice", "alice@example.com");
        user.setEmail("new@example.com");
        user.setJoinDate(LocalDate.of(2025, 5, 1));
        user.setSubscribers(new java.util.HashSet<>());
        user.setVideos(new java.util.HashSet<>());
        user.setLikedVideos(new java.util.HashSet<>());
        user.setLikedComments(new java.util.HashSet<>());

        assertEquals("new@example.com", user.getEmail());
        assertEquals(LocalDate.of(2025, 5, 1), user.getJoinDate());

        Video video1 = new Video("V1", "D1", user);
        Video video2 = new Video("V2", "D2", user);
        user.addLikedVideo(video1);
        user.addLikedVideo(video2);
        user.removeLikedVideo(video1);
        assertEquals(1, user.getLikedVideos().size());
        assertTrue(video1.getLikes().isEmpty());
        assertEquals(1, video2.getLikes().size());

        Comment comment1 = new Comment("C1", user, video1);
        Comment comment2 = new Comment("C2", user, video1);
        user.addLikedComment(comment1);
        user.addLikedComment(comment2);
        user.removeLikedComment(comment1);
        assertEquals(1, user.getLikedComments().size());
        assertTrue(comment1.getLikes().isEmpty());
        assertEquals(1, comment2.getLikes().size());
    }

    private void assertEmptyRelation(User user, String fieldName) throws Exception {
        Object value = fieldValue(user, fieldName);
        assertNotNull(value);
        assertTrue(((Set<?>) value).isEmpty());
    }

    private Object fieldValue(Object target, String fieldName) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        return field.get(target);
    }

    private void setFieldValue(Object target, String fieldName, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }
}
