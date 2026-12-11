package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.model.User;
import com.tecnocampus.LS2.protube_back.model.Video;
import com.tecnocampus.LS2.protube_back.model.Comment;
import com.tecnocampus.LS2.protube_back.model.Like;
import com.tecnocampus.LS2.protube_back.model.View;
import com.tecnocampus.LS2.protube_back.persistence.CommentRepository;
import com.tecnocampus.LS2.protube_back.persistence.CategoryRepository;
import com.tecnocampus.LS2.protube_back.persistence.UserRepository;
import com.tecnocampus.LS2.protube_back.persistence.VideoRepository;
import com.tecnocampus.LS2.protube_back.persistence.ViewRepository;
import com.tecnocampus.LS2.protube_back.services.DTO.in.EditVideoDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.StudioStatsDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.VideoInfoDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.VideoStatisticsDTO;
import com.tecnocampus.LS2.protube_back.services.exceptions.VideoNotFoundException;
import com.tecnocampus.LS2.protube_back.services.exceptions.CommentNotFoundException;
import com.tecnocampus.LS2.protube_back.services.exceptions.UserNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VideoServiceTest {

    @Mock
    private VideoRepository videoRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private CommentRepository commentRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ViewRepository viewRepository;

    private VideoService videoService;

    private UUID videoId;
    private String username;
    private User author;
    private Video sampleVideo;
    private Comment sampleComment;
    private Long commentId;

    @BeforeEach
    void setUp() {
        videoService = new VideoService(videoRepository, userRepository, commentRepository, categoryRepository, viewRepository);
        videoId = UUID.randomUUID();
        username = "john_doe";

        author = new User(username, "john.doe@example.com");
        author.setDisplayName("John Doe");
        author.setPictureFid("pic_fid_1");

        sampleVideo = new Video("Tutorial de Java", "Descripción del tutorial", author);
        sampleVideo.setVideoFid("vid_fid_1");
        sampleVideo.setThumbnailFid("thumb_fid_1");
        sampleVideo.setUploadedAt(LocalDateTime.now());
        ReflectionTestUtils.setField(sampleVideo, "uuid", videoId);
        sampleComment = new Comment("Nice video", author, sampleVideo);
        commentId = 1L;
        ReflectionTestUtils.setField(sampleComment, "id", commentId);
    }

    // =========================================================================
    // METHOD: searchVideo
    // =========================================================================
    @Nested
    @DisplayName("Tests para searchVideo en VideoService")
    class SearchVideoServiceTests {

        @Test
        @DisplayName("Debe devolver una lista de VideoInfoDTO cuando existen vídeos que coinciden")
        void searchVideo_WhenMatchesExist_ReturnsDTOList() {
            String searchQuery = "Tutorial";

            when(videoRepository.findVideoByname(searchQuery)).thenReturn(List.of(sampleVideo));

            List<VideoInfoDTO> result = videoService.searchVideo(searchQuery, username);

            assertNotNull(result);
            assertEquals(1, result.size());
            assertEquals(videoId, result.get(0).videoId());
            assertEquals("Tutorial de Java", result.get(0).title());
            assertEquals("Descripción del tutorial", result.get(0).description());
            assertEquals(username, result.get(0).author().userName());

            verify(videoRepository, times(1)).findVideoByname(searchQuery);
        }

        @Test
        @DisplayName("Debe devolver una lista vacía cuando ningún vídeo coincide con la búsqueda")
        void searchVideo_WhenNoMatches_ReturnsEmptyList() {
            String searchQuery = "SinResultados";

            when(videoRepository.findVideoByname(searchQuery)).thenReturn(Collections.emptyList());

            List<VideoInfoDTO> result = videoService.searchVideo(searchQuery, username);

            assertNotNull(result);
            assertTrue(result.isEmpty());

            verify(videoRepository, times(1)).findVideoByname(searchQuery);
        }
    }

    // =========================================================================
    // METHOD: getVideos & getVideoInfo & deleteVideoById
    // =========================================================================
    @Nested
    @DisplayName("Tests para consulta y borrado de vídeos en VideoService")
    class GetAndDeleteVideoServiceTests {

        @Test
        @DisplayName("getVideos debe devolver todos los vídeos mapeados a DTO")
        void getVideos_ReturnsList() {
            when(videoRepository.findAll()).thenReturn(List.of(sampleVideo));

            List<VideoInfoDTO> result = videoService.getVideos(username);

            assertEquals(1, result.size());
            assertEquals(videoId, result.get(0).videoId());
            verify(videoRepository, times(1)).findAll();
        }
        @Test
        @DisplayName("getLikedVideos debe devolver los vídeos con like del usuario")
        void getLikedVideos_ReturnsLikedVideos() {
            when(userRepository.findLikedVideosByUsername(username))
                    .thenReturn(List.of(sampleVideo));

            List<VideoInfoDTO> result = videoService.getLikedVideos(username);

            assertEquals(1, result.size());
            assertEquals(videoId, result.get(0).videoId());
            assertEquals("Tutorial de Java", result.get(0).title());

            verify(userRepository, times(1))
                    .findLikedVideosByUsername(username);
        }

        @Test
        @DisplayName("getVideoInfo debe devolver el DTO si el vídeo existe")
        void getVideoInfo_Success() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));

            when(userRepository.hasLiked(username, videoId)).thenReturn(true);

            VideoInfoDTO result = videoService.getVideoInfo(videoId, username);

            assertNotNull(result);
            assertEquals(videoId, result.videoId());
            assertTrue(result.likedByCurrentUser());
            verify(videoRepository, times(1)).findById(videoId);
            verify(userRepository).hasLiked(username, videoId);
        }

        @Test
        void getVideoInfoMapsCommentLikeCountAndCurrentUserState() {
            sampleVideo.addComment(sampleComment);
            author.addLikedComment(sampleComment);
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(userRepository.hasLiked(username, videoId)).thenReturn(false);
            when(userRepository.hasLikedComment(username, commentId)).thenReturn(true);

            VideoInfoDTO result = videoService.getVideoInfo(videoId, username);

            assertEquals(1L, result.comments().get(0).likes());
            assertTrue(result.comments().get(0).likedByCurrentUser());
            verify(userRepository).hasLikedComment(username, commentId);
        }

        @Test
        @DisplayName("getVideoInfo debe lanzar VideoNotFoundException si no existe")
        void getVideoInfo_NotFound_ThrowsException() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.empty());

            assertThrows(VideoNotFoundException.class, () -> videoService.getVideoInfo(videoId, username));
        }

        @Test
        @DisplayName("deleteVideoById debe llamar al repositorio")
        void deleteVideoById_Success() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));

            videoService.deleteVideoById(videoId, username);

            verify(videoRepository, times(1)).delete(sampleVideo);
        }

        @Test
        void deleteVideoByIdThrowsWhenNotFoundOrOwnerIsNull() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.empty());
            assertThrows(VideoNotFoundException.class, () -> videoService.deleteVideoById(videoId, username));

            Video orphanVideo = new Video("Orphan", "No author", null);
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(orphanVideo));
            assertThrows(AccessDeniedException.class, () -> videoService.deleteVideoById(videoId, username));
        }

        @Test
        void getVideoInfoHandlesAnonymousUserNullCommentsNullRepliesAndReplyLikes() {
            // Anonymous user with reply liked state and null comments/replies branches
            Comment reply = new Comment("A reply", author, sampleVideo);
            ReflectionTestUtils.setField(reply, "id", 2L);
            sampleComment.addReply(reply);
            sampleVideo.addComment(sampleComment);
            sampleVideo.addComment(reply);

            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(userRepository.hasLiked(username, videoId)).thenReturn(false);
            when(userRepository.hasLikedComment(username, commentId)).thenReturn(false);
            when(userRepository.hasLikedComment(username, 2L)).thenReturn(true);

            VideoInfoDTO authDto = videoService.getVideoInfo(videoId, username);
            assertEquals(1, authDto.comments().size());
            assertEquals(1, authDto.comments().get(0).replies().size());
            assertTrue(authDto.comments().get(0).replies().get(0).likedByCurrentUser());

            VideoInfoDTO anonDto = videoService.getVideoInfo(videoId, null);
            assertFalse(anonDto.likedByCurrentUser());
            assertFalse(anonDto.comments().get(0).replies().get(0).likedByCurrentUser());

            // Null replies on comment
            ReflectionTestUtils.setField(sampleComment, "replies", null);
            VideoInfoDTO nullRepliesDto = videoService.getVideoInfo(videoId, null);
            assertTrue(nullRepliesDto.comments().get(0).replies().isEmpty());

            // Null comments on video
            ReflectionTestUtils.setField(sampleVideo, "comments", null);
            VideoInfoDTO nullCommentsDto = videoService.getVideoInfo(videoId, null);
            assertTrue(nullCommentsDto.comments().isEmpty());
        }

        @Test
        void getCommentsByVideoIdThrowsWhenVideoNotFound() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.empty());
            assertThrows(VideoNotFoundException.class, () -> videoService.getCommentsByVideoId(videoId));
        }

        @Test
        void replyToCommentRejectsNullReplyText() {
            assertThrows(IllegalArgumentException.class, () -> videoService.replyToComment(username, commentId, null));
        }
    }

    // =========================================================================
    // METHOD: editVideo & likeVideo
    // =========================================================================
    @Nested
    @DisplayName("Tests para editar y dar like en VideoService")
    class EditAndLikeVideoServiceTests {

        @Test
        @DisplayName("editVideo debe actualizar título y descripción")
        void editVideo_Success() {
            EditVideoDTO editDto = new EditVideoDTO("Nuevo Título", "Nueva Descripción");
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(videoRepository.save(any(Video.class))).thenReturn(sampleVideo);

            VideoInfoDTO result = videoService.editVideo(videoId, editDto, username);

            assertEquals("Nuevo Título", result.title());
            assertEquals("Nueva Descripción", result.description());
            verify(videoRepository, times(1)).save(sampleVideo);
        }

        @Test
        @DisplayName("edit and delete reject users who do not own the video")
        void modificationsRequireVideoOwnership() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));

            assertThrows(AccessDeniedException.class,
                    () -> videoService.editVideo(videoId, new EditVideoDTO("New", null), "another-user"));
            assertThrows(AccessDeniedException.class,
                    () -> videoService.deleteVideoById(videoId, "another-user"));

            verify(videoRepository, never()).save(any(Video.class));
            verify(videoRepository, never()).delete(any(Video.class));
        }

        @Test
        @DisplayName("likeVideo debe añadir el like y devolver true")
        void likeVideo_Success() {
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(userRepository.hasLiked(username, videoId)).thenReturn(false, true);

            boolean liked = videoService.likeVideo(username, videoId);

            assertTrue(liked);
            verify(userRepository, times(1)).save(author);
            verify(videoRepository, times(1)).save(sampleVideo);
            verify(userRepository, times(2)).hasLiked(username, videoId);
        }

        @Test
        @DisplayName("likeVideo no debe guardar un like que ya existe")
        void likeVideo_AlreadyLiked() {
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(userRepository.hasLiked(username, videoId)).thenReturn(true);

            boolean liked = videoService.likeVideo(username, videoId);

            assertTrue(liked);
            verify(userRepository, never()).save(any(User.class));
            verify(videoRepository, never()).save(any(Video.class));
        }

        @Test
        void unlikeVideoRemovesLikeFromBothCollections() {
            author.addLikedVideo(sampleVideo);
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(userRepository.hasLiked(username, videoId)).thenReturn(true, false);

            assertTrue(videoService.unlikeVideo(username, videoId));

            assertTrue(author.getLikedVideos().isEmpty());
            assertTrue(sampleVideo.getLikes().isEmpty());
            verify(userRepository).save(author);
            verify(videoRepository).save(sampleVideo);
            verify(userRepository, times(2)).hasLiked(username, videoId);
        }

        @Test
        void unlikeVideoIsIdempotentWhenVideoIsNotLiked() {
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(userRepository.hasLiked(username, videoId)).thenReturn(false);

            assertTrue(videoService.unlikeVideo(username, videoId));

            verify(userRepository, never()).save(any(User.class));
            verify(videoRepository, never()).save(any(Video.class));
        }

        @Test
        void editVideoHandlesNullFieldsAndMissingVideo() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.empty());
            assertThrows(VideoNotFoundException.class,
                    () -> videoService.editVideo(videoId, new EditVideoDTO("T", "D"), username));

            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(videoRepository.save(any(Video.class))).thenReturn(sampleVideo);

            VideoInfoDTO unchanged = videoService.editVideo(videoId, new EditVideoDTO(null, null), username);
            assertEquals("Tutorial de Java", unchanged.title());
            assertEquals("Descripción del tutorial", unchanged.description());
        }

        @Test
        void likeAndUnlikeVideoHandleMissingEntitiesAndStillLikedReturnValue() {
            when(userRepository.findById(username)).thenReturn(Optional.empty());
            assertThrows(UserNotFoundException.class, () -> videoService.likeVideo(username, videoId));
            assertThrows(UserNotFoundException.class, () -> videoService.unlikeVideo(username, videoId));

            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(videoRepository.findById(videoId)).thenReturn(Optional.empty());
            assertThrows(VideoNotFoundException.class, () -> videoService.likeVideo(username, videoId));
            assertThrows(VideoNotFoundException.class, () -> videoService.unlikeVideo(username, videoId));

            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(userRepository.hasLiked(username, videoId)).thenReturn(true, true);
            assertFalse(videoService.unlikeVideo(username, videoId));
        }
    }

    @Nested
    @DisplayName("Tests para dar like a comentarios")
    class LikeCommentServiceTests {

        @Test
        void likeCommentAddsLikeAndReturnsTrue() {
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(commentRepository.findById(commentId)).thenReturn(Optional.of(sampleComment));
            when(userRepository.hasLikedComment(username, commentId)).thenReturn(false, true);

            assertTrue(videoService.likeComment(username, commentId));

            assertEquals(1, author.getLikedComments().size());
            assertEquals(1, sampleComment.getLikes().size());
            verify(userRepository).save(author);
            verify(commentRepository).save(sampleComment);
            verify(userRepository, times(2)).hasLikedComment(username, commentId);
        }

        @Test
        void likeCommentDoesNotAddDuplicateLike() {
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(commentRepository.findById(commentId)).thenReturn(Optional.of(sampleComment));
            when(userRepository.hasLikedComment(username, commentId)).thenReturn(true);

            assertTrue(videoService.likeComment(username, commentId));

            assertTrue(author.getLikedComments().isEmpty());
            assertTrue(sampleComment.getLikes().isEmpty());
            verify(userRepository, never()).save(any(User.class));
            verify(commentRepository, never()).save(any(Comment.class));
        }

        @Test
        void unlikeCommentRemovesLikeFromBothCollections() {
            author.addLikedComment(sampleComment);
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(commentRepository.findById(commentId)).thenReturn(Optional.of(sampleComment));
            when(userRepository.hasLikedComment(username, commentId)).thenReturn(true, false);

            assertTrue(videoService.unlikeComment(username, commentId));

            assertTrue(author.getLikedComments().isEmpty());
            assertTrue(sampleComment.getLikes().isEmpty());
            verify(userRepository).save(author);
            verify(commentRepository).save(sampleComment);
            verify(userRepository, times(2)).hasLikedComment(username, commentId);
        }

        @Test
        void unlikeCommentIsIdempotentWhenCommentIsNotLiked() {
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(commentRepository.findById(commentId)).thenReturn(Optional.of(sampleComment));
            when(userRepository.hasLikedComment(username, commentId)).thenReturn(false);

            assertTrue(videoService.unlikeComment(username, commentId));

            verify(userRepository, never()).save(any(User.class));
            verify(commentRepository, never()).save(any(Comment.class));
        }

        @Test
        void likeCommentThrowsIfUserDoesNotExist() {
            when(userRepository.findById(username)).thenReturn(Optional.empty());

            assertThrows(UserNotFoundException.class, () -> videoService.likeComment(username, commentId));
            verifyNoInteractions(commentRepository);
        }

        @Test
        void likeCommentThrowsIfCommentDoesNotExist() {
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(commentRepository.findById(commentId)).thenReturn(Optional.empty());

            assertThrows(CommentNotFoundException.class, () -> videoService.likeComment(username, commentId));
            verify(userRepository, never()).hasLikedComment(anyString(), anyLong());
        }

        @Test
        void unlikeCommentThrowsOnMissingUserOrCommentAndReturnsFalseIfStillLiked() {
            when(userRepository.findById(username)).thenReturn(Optional.empty());
            assertThrows(UserNotFoundException.class, () -> videoService.unlikeComment(username, commentId));

            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(commentRepository.findById(commentId)).thenReturn(Optional.empty());
            assertThrows(CommentNotFoundException.class, () -> videoService.unlikeComment(username, commentId));

            when(commentRepository.findById(commentId)).thenReturn(Optional.of(sampleComment));
            when(userRepository.hasLikedComment(username, commentId)).thenReturn(true, true);
            assertFalse(videoService.unlikeComment(username, commentId));
        }
    }

    @Nested
    @DisplayName("Tests para registrar visualizaciones de vídeos")
    class AddViewServiceTests {

        @Test
        void addViewRecordsAuthenticatedViewAndReturnsUpdatedCount() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(viewRepository.countByVideoUuid(videoId)).thenReturn(1L);

            long views = videoService.addView(videoId, username);

            assertEquals(1L, views);
            assertEquals(1, sampleVideo.getViews().size());
            View recordedView = sampleVideo.getViews().iterator().next();
            assertSame(author, recordedView.getUser());
            assertSame(sampleVideo, recordedView.getVideo());
            verify(viewRepository).save(recordedView);
            verify(viewRepository).countByVideoUuid(videoId);
        }

        @Test
        void addViewRecordsAnonymousViewWhenUsernameIsNull() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(viewRepository.countByVideoUuid(videoId)).thenReturn(2L);

            long views = videoService.addView(videoId, null);

            assertEquals(2L, views);
            assertEquals(1, sampleVideo.getViews().size());
            View recordedView = sampleVideo.getViews().iterator().next();
            assertNull(recordedView.getUser());
            assertSame(sampleVideo, recordedView.getVideo());
            verify(userRepository, never()).findById(anyString());
            verify(viewRepository).save(recordedView);
        }

        @Test
        void addViewThrowsWhenVideoOrUserDoesNotExist() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.empty());
            assertThrows(VideoNotFoundException.class, () -> videoService.addView(videoId, username));
            verifyNoInteractions(viewRepository);

            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(userRepository.findById(username)).thenReturn(Optional.empty());
            assertThrows(UserNotFoundException.class, () -> videoService.addView(videoId, username));
            verify(viewRepository, never()).save(any(View.class));
        }
    }

    @Nested
    @DisplayName("Tests para estadísticas de Studio y vídeo")
    class StudioAndStatisticsTests {

        @Test
        void getStudioStatsAggregatesTotalsAcrossAllAccountVideos() {
            Video secondVideo = new Video("Segundo vídeo", "Otra descripción", author);
            UUID secondVideoId = UUID.randomUUID();
            ReflectionTestUtils.setField(secondVideo, "uuid", secondVideoId);
            secondVideo.setUploadedAt(LocalDateTime.now().plusHours(1));

            sampleVideo.addView(new View(author, sampleVideo));
            sampleVideo.addView(new View(null, sampleVideo));
            sampleVideo.addLike(new Like(author, sampleVideo));
            sampleVideo.addComment(sampleComment);

            secondVideo.addView(new View(null, secondVideo));
            secondVideo.addComment(new Comment("Another comment", author, secondVideo));

            when(userRepository.findById(username)).thenReturn(Optional.of(author));
            when(videoRepository.findByAuthorUsername(username)).thenReturn(List.of(sampleVideo, secondVideo));

            StudioStatsDTO stats = videoService.getStudioStats(username);

            assertEquals(2L, stats.totalVideos());
            assertEquals(3L, stats.totalViews());
            assertEquals(1L, stats.totalLikes());
            assertEquals(2L, stats.totalComments());
            assertEquals(2, stats.videos().size());
            assertEquals(secondVideoId, stats.videos().get(0).videoId());
            assertEquals(videoId, stats.videos().get(1).videoId());
        }

        @Test
        void getStudioStatsThrowsWhenUserDoesNotExist() {
            when(userRepository.findById(username)).thenReturn(Optional.empty());

            assertThrows(UserNotFoundException.class, () -> videoService.getStudioStats(username));
            verifyNoInteractions(videoRepository);
        }

        @Test
        void getVideoStatisticsReturnsBreakdownByUserTypeAndViewsOverTime() {
            sampleVideo.addLike(new Like(author, sampleVideo));
            sampleVideo.addComment(sampleComment);

            View day1Auth = new View(author, sampleVideo);
            day1Auth.setTimestamp(LocalDateTime.of(2026, 11, 26, 10, 0));
            View day1Anon = new View(null, sampleVideo);
            day1Anon.setTimestamp(LocalDateTime.of(2026, 11, 26, 15, 30));
            View day2Anon = new View(null, sampleVideo);
            day2Anon.setTimestamp(LocalDateTime.of(2026, 11, 28, 11, 0));

            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            when(viewRepository.findByVideoUuidOrderByTimestampAsc(videoId))
                    .thenReturn(List.of(day1Auth, day1Anon, day2Anon));

            VideoStatisticsDTO stats = videoService.getVideoStatistics(videoId, username);

            assertEquals(videoId, stats.videoId());
            assertEquals("Tutorial de Java", stats.title());
            assertEquals(3L, stats.totalViews());
            assertEquals(1L, stats.authenticatedViews());
            assertEquals(2L, stats.anonymousViews());
            assertEquals(1L, stats.likes());
            assertEquals(1L, stats.comments());
            assertEquals(2, stats.viewsOverTime().size());

            assertEquals(LocalDate.of(2026, 11, 26), stats.viewsOverTime().get(0).date());
            assertEquals(2L, stats.viewsOverTime().get(0).totalViews());
            assertEquals(1L, stats.viewsOverTime().get(0).authenticatedViews());
            assertEquals(1L, stats.viewsOverTime().get(0).anonymousViews());

            assertEquals(LocalDate.of(2026, 11, 28), stats.viewsOverTime().get(1).date());
            assertEquals(1L, stats.viewsOverTime().get(1).totalViews());
            assertEquals(0L, stats.viewsOverTime().get(1).authenticatedViews());
            assertEquals(1L, stats.viewsOverTime().get(1).anonymousViews());
        }

        @Test
        void getVideoStatisticsRejectsMissingVideoOrNonOwner() {
            when(videoRepository.findById(videoId)).thenReturn(Optional.empty());
            assertThrows(VideoNotFoundException.class, () -> videoService.getVideoStatistics(videoId, username));

            when(videoRepository.findById(videoId)).thenReturn(Optional.of(sampleVideo));
            assertThrows(AccessDeniedException.class,
                    () -> videoService.getVideoStatistics(videoId, "another-user"));
            verifyNoInteractions(viewRepository);
        }
    }
}
