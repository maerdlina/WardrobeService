package ru.app.wardrobeservice.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ru.app.wardrobeservice.domain.dto.response.ClothingCreateResponse;
import ru.app.wardrobeservice.domain.model.ClothingItemModel;
import ru.app.wardrobeservice.domain.model.LookModel;
import ru.app.wardrobeservice.service.WardrobeService;

import java.util.Base64;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(
        name = "Wardrobe",
        description = "Управление гардеробом: одежда, фотографии, QR-коды и образы"
)
public class WardrobeController {

    private final WardrobeService wardrobeService;

    @Value("${wardrobe.public-base-url}")
    private String publicBaseUrl;

    @GetMapping("/clothing")
    @Operation(summary = "Получить весь гардероб")
    public List<ClothingItemModel> getAllClothing() throws Exception {
        return wardrobeService.getAllClothing();
    }

    @GetMapping("/clothing/{id}")
    @Operation(summary = "Получить предмет одежды по ID")
    public ClothingItemModel getClothing(
            @PathVariable String id
    ) throws Exception {
        return wardrobeService.getClothing(id);
    }

    @PostMapping(
            value = "/clothing",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @Operation(
            summary = "Добавить предмет одежды",
            description = "Принимает JSON и фотографию. Создаёт предмет, сохраняет фотографию и QR-код."
    )
    public ClothingCreateResponse createClothing(

            @RequestPart("data")
            @Parameter(
                    description = "Характеристики предмета одежды в формате JSON",
                    required = true,
                    content = @Content(
                            mediaType = MediaType.APPLICATION_JSON_VALUE,
                            schema = @Schema(
                                    implementation = ClothingItemModel.class
                            )
                    )
            )
            ClothingItemModel item,

            @RequestPart("image")
            @Parameter(
                    description = "Фотография предмета одежды",
                    required = true
            )
            MultipartFile image

    ) throws Exception {

        ClothingItemModel createdItem =
                wardrobeService.createClothing(item, image);

        byte[] qrBytes = wardrobeService.getQr(createdItem.getId());

        String qrCode = "data:image/png;base64,"
                + Base64.getEncoder().encodeToString(qrBytes);

        String qrUrl = publicBaseUrl.replaceAll("/+$", "")
                + "/clothing/"
                + createdItem.getId();

        return new ClothingCreateResponse(
                createdItem,
                qrUrl,
                qrCode
        );
    }

    @PutMapping("/clothing/{id}")
    @Operation(summary = "Изменить предмет одежды")
    public ClothingItemModel updateClothing(
            @PathVariable String id,
            @RequestBody ClothingItemModel item
    ) throws Exception {
        return wardrobeService.updateClothing(id, item);
    }

    @PostMapping(
            value = "/clothing/{id}/image",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @Operation(summary = "Обновить фотографию предмета одежды")
    public ResponseEntity<Void> updateImage(
            @PathVariable String id,
            @RequestPart("image") MultipartFile image
    ) throws Exception {

        wardrobeService.updateImage(id, image);

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/clothing/{id}/image")
    @Operation(summary = "Получить фотографию предмета одежды")
    public ResponseEntity<byte[]> getClothingImage(
            @PathVariable String id
    ) throws Exception {

        byte[] image = wardrobeService.getClothingImage(id);
        String contentType = wardrobeService.getClothingImageContentType(id);

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .body(image);
    }

    @DeleteMapping("/clothing/{id}")
    @Operation(summary = "Удалить предмет одежды")
    public ResponseEntity<Void> deleteClothing(
            @PathVariable String id
    ) throws Exception {

        wardrobeService.deleteClothing(id);

        return ResponseEntity.noContent().build();
    }

    @GetMapping(
            value = "/clothing/{id}/qr",
            produces = MediaType.IMAGE_PNG_VALUE
    )
    @Operation(summary = "Получить QR-код")
    public ResponseEntity<byte[]> getQr(
            @PathVariable String id
    ) throws Exception {

        byte[] qr = wardrobeService.getQr(id);

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"" + id + ".png\""
                )
                .body(qr);
    }

    // LOOKS

    @GetMapping("/looks")
    @Operation(summary = "Получить все образы")
    public List<LookModel> getAllLooks() throws Exception {
        return wardrobeService.getAllLooks();
    }

    @GetMapping("/looks/{id}")
    @Operation(summary = "Получить образ по ID")
    public LookModel getLook(
            @PathVariable String id
    ) throws Exception {
        return wardrobeService.getLook(id);
    }

    @PostMapping("/looks")
    @Operation(summary = "Создать образ")
    public LookModel createLook(
            @RequestBody LookModel look
    ) throws Exception {
        return wardrobeService.createLook(look);
    }

    @PutMapping("/looks/{id}")
    @Operation(summary = "Изменить образ")
    public LookModel updateLook(
            @PathVariable String id,
            @RequestBody LookModel look
    ) throws Exception {
        return wardrobeService.updateLook(id, look);
    }

    @DeleteMapping("/looks/{id}")
    @Operation(summary = "Удалить образ")
    public ResponseEntity<Void> deleteLook(
            @PathVariable String id
    ) throws Exception {

        wardrobeService.deleteLook(id);

        return ResponseEntity.noContent().build();
    }
}