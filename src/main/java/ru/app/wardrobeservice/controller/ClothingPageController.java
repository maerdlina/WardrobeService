
package ru.app.wardrobeservice.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import ru.app.wardrobeservice.domain.model.ClothingItemModel;
import ru.app.wardrobeservice.service.WardrobeService;

@Controller
@RequiredArgsConstructor
public class ClothingPageController {

    private final WardrobeService wardrobeService;

    @GetMapping("/clothing/{id}")
    public String getClothingPage(
            @PathVariable String id,
            Model model
    ) throws Exception {

        ClothingItemModel item = wardrobeService.getClothing(id);

        model.addAttribute("item", item);
        model.addAttribute("imageUrl", "/api/clothing/" + id + "/image");

        return "clothing";
    }
}
