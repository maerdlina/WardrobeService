package ru.app.wardrobeservice.domain.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class LookModel {

    @Schema(
            description = "Уникальный идентификатор предмета одежды. Генерируется сервером.",
            accessMode = Schema.AccessMode.READ_ONLY
    )
    private String id;

    private String name;

    private String event;

    private String eventDate;

    private String createdAt;

    private List<String> clothingIds = new ArrayList<>();

    private String notes;
}