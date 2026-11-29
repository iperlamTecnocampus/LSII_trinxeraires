package com.tecnocampus.LS2.protube_back.services.DTO.out;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.LocalDate;

public record ViewsOverTimeDTO(
        @JsonFormat(pattern = "yyyy-MM-dd")
        LocalDate date,
        long totalViews,
        long authenticatedViews,
        long anonymousViews
) {
}
