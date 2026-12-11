package com.tecnocampus.LS2.protube_back.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class IndexController {

    @GetMapping({
            "/",
            "/login",
            "/about",
            "/search",
            "/studio",
            "/studio/videos/{videoId}/stats",
            "/studio/videos/{videoId}/edit",
            "/liked",
            "/profile",
            "/profile/{username}",
            "/upload",
            "/category/{categoryId}",
            "/watch/{videoId}"
    })
    public String frontend() {
        return "forward:/index.html";
    }
}
