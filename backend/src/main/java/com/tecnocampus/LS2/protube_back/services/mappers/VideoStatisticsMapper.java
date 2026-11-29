package com.tecnocampus.LS2.protube_back.services.mappers;

import com.tecnocampus.LS2.protube_back.model.Video;
import com.tecnocampus.LS2.protube_back.model.View;
import com.tecnocampus.LS2.protube_back.services.DTO.out.VideoStatisticsDTO;
import com.tecnocampus.LS2.protube_back.services.DTO.out.ViewsOverTimeDTO;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Component
public class VideoStatisticsMapper {

    public VideoStatisticsDTO toDTO(Video video, List<View> views) {
        if (video == null) {
            return null;
        }

        List<View> safeViews = views != null ? views : Collections.emptyList();
        long authenticatedViews = 0L;
        long anonymousViews = 0L;
        Map<LocalDate, long[]> dailyCounts = new TreeMap<>();

        for (View view : safeViews) {
            boolean isAuthenticatedView = view.getUser() != null;
            if (isAuthenticatedView) {
                authenticatedViews++;
            } else {
                anonymousViews++;
            }

            if (view.getTimestamp() != null) {
                LocalDate date = view.getTimestamp().toLocalDate();
                long[] counts = dailyCounts.computeIfAbsent(date, ignored -> new long[2]);
                if (isAuthenticatedView) {
                    counts[0]++;
                } else {
                    counts[1]++;
                }
            }
        }

        List<ViewsOverTimeDTO> viewsOverTime = dailyCounts.entrySet().stream()
                .map(entry -> toViewsOverTimeDTO(entry.getKey(), entry.getValue()[0], entry.getValue()[1]))
                .toList();

        return new VideoStatisticsDTO(
                video.getUuid(),
                video.getTitle(),
                video.getDescription(),
                video.getThumbnailFid(),
                video.getUploadedAt(),
                authenticatedViews + anonymousViews,
                authenticatedViews,
                anonymousViews,
                video.getLikes() != null ? video.getLikes().size() : 0L,
                video.getComments() != null ? video.getComments().size() : 0L,
                viewsOverTime
        );
    }

    public ViewsOverTimeDTO toViewsOverTimeDTO(LocalDate date, long authenticatedViews, long anonymousViews) {
        return new ViewsOverTimeDTO(
                date,
                authenticatedViews + anonymousViews,
                authenticatedViews,
                anonymousViews
        );
    }
}
