package ru.app.wardrobeservice.domain.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class ClothingItemModel {

    @Schema(
            description = "Уникальный идентификатор предмета одежды. Генерируется сервером.",
            accessMode = Schema.AccessMode.READ_ONLY
    )
    private String id;

    private String name;

    private String category;

    private String color;

    private List<String> season = new ArrayList<>();

    private List<String> style = new ArrayList<>();

    private String brand;

    private String image;

    private String createdAt;

    private String lastWorn;

    private int wearCount;

    private List<String> compatibleWith = new ArrayList<>();

    private String notes;
}
