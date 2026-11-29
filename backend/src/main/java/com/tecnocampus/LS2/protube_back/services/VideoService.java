package com.tecnocampus.LS2.protube_back.services;

import com.tecnocampus.LS2.protube_back.model.Category;
import com.tecnocampus.LS2.protube_back.model.Comment;
import com.tecnocampus.LS2.protube_back.model.User;
import com.tecnocampus.LS2.protube_back.model.Video;
import com.tecnocampus.LS2.protube_back.model.View;
import com.tecnocampus.LS2.protube_back.persistence.CategoryRepository;
import com.tecnocampus.LS2.protube_back.persistence.CommentRepository;
import com.tecnocampus.LS2.protube_back.persistence.UserRepository;
import com.tecnocampus.LS2.protube_back.persistence.VideoRepository;
import com.tecnocampus.LS2.protube_back.persistence.ViewRepository;
import com.tecnocampus.LS2.protube_back.services.DTO.in.CreateVideoDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.in.EditVideoDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.CommentDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.StudioStatsDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.VideoInfoDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.VideoStatisticsDTO;
import com.tecnocampus.LS2.protube_back.services.exceptions.CategoryNotFoundException;
import com.tecnocampus.LS2.protube_back.services.exceptions.CommentNotFoundException;
import com.tecnocampus.LS2.protube_back.services.exceptions.UserNotFoundException;
import com.tecnocampus.LS2.protube_back.services.exceptions.VideoNotFoundException;
import com.tecnocampus.LS2.protube_back.services.mappers.CategoryMapper;
import com.tecnocampus.LS2.protube_back.services.mappers.CommentMapper;
import com.tecnocampus.LS2.protube_back.services.mappers.StudioStatsMapper;
import com.tecnocampus.LS2.protube_back.services.mappers.VideoMapper;
import com.tecnocampus.LS2.protube_back.services.mappers.VideoStatisticsMapper;
import com.tecnocampus.LS2.protube_back.services.mappers.VideoUserMapper;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class VideoService {

    private final VideoRepository videoRepository;
    private final UserRepository userRepository;
    private final CommentRepository commentRepository;
    private final CategoryRepository categoryRepository;
    private final ViewRepository viewRepository;

    private final VideoMapper videoMapper;
    private final CommentMapper commentMapper;
    private final StudioStatsMapper studioStatsMapper;
    private final VideoStatisticsMapper videoStatisticsMapper;

    public VideoService(VideoRepository videoRepository, UserRepository userRepository, CommentRepository commentRepository, CategoryRepository categoryRepository, ViewRepository viewRepository) {
        this.videoRepository = videoRepository;
        this.userRepository = userRepository;
        this.commentRepository = commentRepository;
        this.categoryRepository = categoryRepository;
        this.viewRepository = viewRepository;

        VideoUserMapper videoUserMapper = new VideoUserMapper();
        commentMapper = new CommentMapper(videoUserMapper);
        CategoryMapper categoryMapper = new CategoryMapper();
        this.videoMapper = new VideoMapper(videoUserMapper, commentMapper, categoryMapper);
        this.studioStatsMapper = new StudioStatsMapper();
        this.videoStatisticsMapper = new VideoStatisticsMapper();

    }
    public List<VideoInfoDTO> getVideos(String currentUsername) {
        return videoRepository.findAll().stream().map(video -> toDTO(video, currentUsername)).toList();
    }
    public List<VideoInfoDTO> getLikedVideos(String userName) {
    return userRepository.findLikedVideosByUsername(userName)
            .stream()
            .map(video -> videoMapper.toDTO(video))
            .toList();
    }

    public void deleteVideoById(UUID id, String currentUsername) {
        Video video = videoRepository.findById(id).orElseThrow(() -> new VideoNotFoundException("Video not found"));
        ensureOwner(video, currentUsername);
        videoRepository.delete(video);
    }

    //fetch info video
    public VideoInfoDTO getVideoInfo(UUID id, String currentUsername) {
        Video video = videoRepository.findById(id).orElseThrow(() -> new VideoNotFoundException("Video not found"));
        return toDTO(video, currentUsername);
    }

    public VideoInfoDTO createVideo(CreateVideoDTO dto, String currentUsername) {
        Video video = videoMapper.toEntity(dto);

        Set<Category> categories = new HashSet<>();
        List<String> categoryIds = dto.categories() == null ? List.of() : dto.categories();
        for (String cid : categoryIds) {
            categories.add(this.categoryRepository.findById(cid)
                    .orElseThrow(
                            () -> new CategoryNotFoundException("Category " + cid + " doesn't exist.")
                    ));
        }
        video.setCategories(categories);

        User author = userRepository.findById(currentUsername)
                .orElseThrow(() -> new UserNotFoundException("Author not found"));
        video.setAuthor(author);
        videoRepository.save(video);
        return toDTO(video, currentUsername);
    }

    //edit title and description
    public VideoInfoDTO editVideo(UUID id, EditVideoDTO dto, String currentUsername) {
        Video video = videoRepository.findById(id).orElseThrow(() -> new VideoNotFoundException("Video not found"));
        ensureOwner(video, currentUsername);
        video.setTitle(dto.title() != null ? dto.title() : video.getTitle());
        video.setDescription(dto.description() != null ? dto.description() : video.getDescription());
        videoRepository.save(video);
        return toDTO(video, currentUsername);
    }


    public boolean commentVideo(String userName, UUID videoId, String comment) {
        User user = userRepository.findById(userName).orElseThrow(() -> new UserNotFoundException("User not found"));
        Video video = videoRepository.findById(videoId).orElseThrow(() -> new VideoNotFoundException("Video not found"));
        Comment newComment = new Comment(comment, user, video);
        video.addComment(newComment);

        videoRepository.save(video);
        Comment savedComment = commentRepository.save(newComment);
        return videoRepository.existCommentByIdAndVideoId(savedComment.getId(), video.getUuid());
    }

    @Transactional
    public boolean replyToComment(String userName, Long commentId, String replyText) {
        if (replyText == null || replyText.isBlank()) {
            throw new IllegalArgumentException("Reply cannot be empty.");
        }

        User user = userRepository.findById(userName)
                .orElseThrow(() -> new UserNotFoundException("User not found"));
        Comment parentComment = commentRepository.findById(commentId)
                .orElseThrow(() -> new CommentNotFoundException("Comment not found"));
        if (parentComment.getParentComment() != null) {
            throw new IllegalArgumentException("Replies to replies are not allowed.");
        }

        Comment reply = new Comment(replyText.trim(), user, parentComment.getVideo());
        parentComment.addReply(reply);
        parentComment.getVideo().addComment(reply);
        commentRepository.save(reply);
        return true;
    }

    public List<CommentDTO> getCommentsByVideoId(UUID videoId) {
        Video video = videoRepository.findById(videoId).orElseThrow(() -> new VideoNotFoundException("Video not found"));
        return toCommentDTOs(video, null);
    }

    public List<VideoInfoDTO> searchVideo(String name, String currentUsername) {
        List<VideoInfoDTO> videos = videoRepository.findVideoByname(name).stream()
                .map(video -> toDTO(video, currentUsername)).toList();
        System.out.println(videos);
        return videos;
    }

    public boolean likeVideo(String userName, UUID videoId) {
        User user = userRepository.findById(userName).orElseThrow(() -> new UserNotFoundException("User not found"));
        Video video = videoRepository.findById(videoId).orElseThrow(() -> new VideoNotFoundException("Video not found"));

        if (userRepository.hasLiked(userName, videoId)) {
            return true;
        }

        user.addLikedVideo(video);

        userRepository.save(user);
        videoRepository.save(video);
        return userRepository.hasLiked(userName, videoId);
    }

    @Transactional
    public boolean unlikeVideo(String userName, UUID videoId) {
        User user = userRepository.findById(userName).orElseThrow(() -> new UserNotFoundException("User not found"));
        Video video = videoRepository.findById(videoId).orElseThrow(() -> new VideoNotFoundException("Video not found"));

        if (userRepository.hasLiked(userName, videoId)) {
            user.removeLikedVideo(video);
            userRepository.save(user);
            videoRepository.save(video);
        }

        return !userRepository.hasLiked(userName, videoId);
    }

    public boolean likeComment(String userName, Long commentId) {
        User user = userRepository.findById(userName)
                .orElseThrow(() -> new UserNotFoundException("User not found"));
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new CommentNotFoundException("Comment not found"));

        if (userRepository.hasLikedComment(userName, commentId)) {
            return true;
        }

        user.addLikedComment(comment);
        userRepository.save(user);
        commentRepository.save(comment);
        return userRepository.hasLikedComment(userName, commentId);
    }

    @Transactional
    public boolean unlikeComment(String userName, Long commentId) {
        User user = userRepository.findById(userName)
                .orElseThrow(() -> new UserNotFoundException("User not found"));
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new CommentNotFoundException("Comment not found"));

        if (userRepository.hasLikedComment(userName, commentId)) {
            user.removeLikedComment(comment);
            userRepository.save(user);
            commentRepository.save(comment);
        }

        return !userRepository.hasLikedComment(userName, commentId);
    }

    @Transactional
    public long addView(UUID videoId, String currentUsername) {
        Video video = videoRepository.findById(videoId)
                .orElseThrow(() -> new VideoNotFoundException("Video not found"));
        User user = currentUsername == null
                ? null
                : userRepository.findById(currentUsername)
                        .orElseThrow(() -> new UserNotFoundException("User not found"));

        View view = new View(user, video);
        video.addView(view);
        viewRepository.save(view);
        return viewRepository.countByVideoUuid(videoId);
    }

    @Transactional(readOnly = true)
    public StudioStatsDTO getStudioStats(String currentUsername) {
        userRepository.findById(currentUsername)
                .orElseThrow(() -> new UserNotFoundException("User not found"));

        List<Video> userVideos = videoRepository.findByAuthorUsername(currentUsername).stream()
                .sorted(Comparator.comparing(Video::getUploadedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();

        List<VideoInfoDTO> videoDTOs = userVideos.stream()
                .map(video -> toDTO(video, currentUsername))
                .toList();

        return studioStatsMapper.toDTO(userVideos, videoDTOs);
    }

    @Transactional(readOnly = true)
    public VideoStatisticsDTO getVideoStatistics(UUID videoId, String currentUsername) {
        Video video = videoRepository.findById(videoId)
                .orElseThrow(() -> new VideoNotFoundException("Video not found"));
        ensureOwner(video, currentUsername);

        List<View> views = viewRepository.findByVideoUuidOrderByTimestampAsc(videoId);
        return videoStatisticsMapper.toDTO(video, views);
    }

    private static void ensureOwner(Video video, String currentUsername) {
        if (video.getAuthor() == null || !video.getAuthor().getUsername().equals(currentUsername)) {
            throw new AccessDeniedException("Only the video owner can modify this video.");
        }
    }

    private VideoInfoDTO toDTO(Video video, String currentUsername) {
        boolean likedByCurrentUser = currentUsername != null
                && userRepository.hasLiked(currentUsername, video.getUuid());
        List<CommentDTO> comments = toCommentDTOs(video, currentUsername);
        return videoMapper.toDTO(video, likedByCurrentUser, comments);
    }

    private List<CommentDTO> toCommentDTOs(Video video, String currentUsername) {
        if (video.getComments() == null) {
            return List.of();
        }
        return video.getComments().stream()
                .filter(comment -> comment.getParentComment() == null)
                .map(comment -> toCommentDTO(comment, currentUsername))
                .toList();
    }

    private CommentDTO toCommentDTO(Comment comment, String currentUsername) {
        boolean likedByCurrentUser = currentUsername != null
                && userRepository.hasLikedComment(currentUsername, comment.getId());
        List<CommentDTO> replies = comment.getReplies() == null
                ? List.of()
                : comment.getReplies().stream()
                        .map(reply -> commentMapper.toDTO(
                                reply,
                                currentUsername != null
                                        && userRepository.hasLikedComment(currentUsername, reply.getId()),
                                List.of()))
                        .toList();
        return commentMapper.toDTO(comment, likedByCurrentUser, replies);
    }
}
