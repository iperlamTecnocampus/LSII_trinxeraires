package com.tecnocampus.LS2.protube_back.services.mappers;

import com.tecnocampus.LS2.protube_back.model.Video;
import com.tecnocampus.LS2.protube_back.services.DTO.out.StudioStatsDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.VideoInfoDTO;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

@Component
public class StudioStatsMapper {

    public StudioStatsDTO toDTO(List<Video> videos, List<VideoInfoDTO> videoDTOs) {
        if (videos == null) {
            return null;
        }

        long totalViews = videos.stream()
                .mapToLong(video -> video.getViews() != null ? video.getViews().size() : 0L)
                .sum();
        long totalLikes = videos.stream()
                .mapToLong(video -> video.getLikes() != null ? video.getLikes().size() : 0L)
                .sum();
        long totalComments = videos.stream()
                .mapToLong(video -> video.getComments() != null ? video.getComments().size() : 0L)
                .sum();

        return new StudioStatsDTO(
                videos.size(),
                totalViews,
                totalLikes,
                totalComments,
                videoDTOs != null ? videoDTOs : Collections.emptyList()
        );
    }
}
