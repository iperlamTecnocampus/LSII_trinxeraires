package com.tecnocampus.LS2.protube_back.services.DTO.out;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record VideoStatisticsDTO(
        UUID videoId,
        String title,
        String description,
        String thumbnailFid,
        @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
        LocalDateTime uploadedAt,
        long totalViews,
        long authenticatedViews,
        long anonymousViews,
        long likes,
        long comments,
        List<ViewsOverTimeDTO> viewsOverTime
) {
}
