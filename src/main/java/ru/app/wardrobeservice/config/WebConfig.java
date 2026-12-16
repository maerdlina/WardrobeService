package ru.app.wardrobeservice.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.*;

import java.nio.file.Path;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${wardrobe.storage}")
    private String storage;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        String location = Path.of(storage)
                .toAbsolutePath()
                .normalize()
                .toUri()
                .toString();

        registry.addResourceHandler("/files/**")
                .addResourceLocations(location);
    }
}