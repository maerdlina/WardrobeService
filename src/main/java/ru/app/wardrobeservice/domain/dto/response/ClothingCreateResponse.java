
package ru.app.wardrobeservice.domain.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import ru.app.wardrobeservice.domain.model.ClothingItemModel;

@Schema(description = "Созданный предмет одежды и изображение QR-кода")
public record ClothingCreateResponse(

        @Schema(description = "Данные созданного предмета одежды")
        ClothingItemModel item,

        @Schema(description = "Ссылка на пользовательскую страницу предмета")
        String qrUrl,

        @Schema(
                description = "Само изображение QR-кода в формате PNG, закодированное в Base64 Data URI",
                example = "data:image/png;base64,iVBORw0KGgo..."
        )
        String qrCode
) {
}
