package com.tecnocampus.LS2.protube_back.services.DTO.out;

import java.util.List;

public record StudioStatsDTO(
        long totalVideos,
        long totalViews,
        long totalLikes,
        long totalComments,
        List<VideoInfoDTO> videos
) {
}
