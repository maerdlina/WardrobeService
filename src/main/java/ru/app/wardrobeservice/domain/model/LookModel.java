package ru.app.wardrobeservice.domain.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class LookModel {

    @Schema(
            description = "Уникальный идентификатор образа. Генерируется сервером.",
            accessMode = Schema.AccessMode.READ_ONLY
    )
    private String id;

    private String name;

    private String event;

    private String eventDate;

    private String createdAt;

    // Основные ячейки образа
    private String topId;

    private String bottomId;

    private String shoesId;

    private String bagId;

    private String outerwearId;

    // Несколько аксессуаров
    private List<String> accessoryIds = new ArrayList<>();

    // Дополнительные вещи
    private List<String> otherIds = new ArrayList<>();

    // Общий список вещей для совместимости со старыми образами
    private List<String> clothingIds = new ArrayList<>();

    private String notes;
}