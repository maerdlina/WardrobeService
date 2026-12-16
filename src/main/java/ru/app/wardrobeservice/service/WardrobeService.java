package ru.app.wardrobeservice.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import ru.app.wardrobeservice.domain.model.ClothingItemModel;
import ru.app.wardrobeservice.domain.model.LookModel;

import java.io.FileNotFoundException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class WardrobeService {

    @Value("${wardrobe.storage}")
    private String storage;

    @Value("${wardrobe.public-base-url}")
    private String publicBaseUrl;

    private final QrService qrService;

    private final ObjectMapper yamlMapper =
            new ObjectMapper(new YAMLFactory());

    private Path root;
    private Path clothingDir;
    private Path looksDir;
    private Path imagesDir;
    private Path qrDir;

    @PostConstruct
    public void init() throws Exception {

        root = Path.of(storage).toAbsolutePath().normalize();

        clothingDir = root.resolve("clothing");
        looksDir = root.resolve("looks");
        imagesDir = root.resolve("attachments/clothing");
        qrDir = root.resolve("attachments/qr");

        Files.createDirectories(clothingDir);
        Files.createDirectories(looksDir);
        Files.createDirectories(imagesDir);
        Files.createDirectories(qrDir);
        Files.createDirectories(root.resolve("attachments/looks"));
        Files.createDirectories(root.resolve("settings"));
    }

    // CLOTHING

    public List<ClothingItemModel> getAllClothing() throws Exception {

        try (Stream<Path> files = Files.list(clothingDir)) {
            return files
                    .filter(path -> path.toString().endsWith(".md"))
                    .map(this::readClothing)
                    .toList();
        }
    }

    public ClothingItemModel getClothing(String id) throws Exception {

        Path file = clothingDir.resolve(id + ".md").normalize();

        if (!file.startsWith(clothingDir) || !Files.exists(file)) {
            throw new IllegalArgumentException("Clothing not found");
        }

        return readClothing(file);
    }

    public ClothingItemModel createClothing(
            ClothingItemModel item,
            MultipartFile image
    ) throws Exception {

        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("Image is required");
        }

        String id = UUID.randomUUID().toString();

        item.setId(id);
        item.setCreatedAt(LocalDate.now().toString());

        Path imagePath = null;
        Path qrPath = qrDir.resolve(id + ".png");
        Path markdownPath = clothingDir.resolve(id + ".md");

        try {

            saveImage(item, image);
            imagePath = root.resolve(item.getImage()).normalize();

            String clothingUrl = publicBaseUrl.replaceAll("/+$", "")
                    + "/clothing/"
                    + id;

            byte[] qrCode = qrService.generate(clothingUrl);

            Files.createDirectories(qrDir);
            Files.write(qrPath, qrCode);

            saveClothing(item);

            return item;

        } catch (Exception e) {

            Files.deleteIfExists(markdownPath);
            Files.deleteIfExists(qrPath);

            if (imagePath != null) {
                Files.deleteIfExists(imagePath);
            }

            throw e;
        }
    }

    public byte[] getQr(String id) throws Exception {

        getClothing(id);

        Path qrPath = qrDir.resolve(id + ".png").normalize();

        if (!qrPath.startsWith(qrDir) || !Files.exists(qrPath)) {
            throw new IllegalArgumentException("QR code not found");
        }

        return Files.readAllBytes(qrPath);
    }

    public ClothingItemModel updateClothing(
            String id,
            ClothingItemModel updated
    ) throws Exception {

        ClothingItemModel existing = getClothing(id);

        existing.setName(updated.getName());
        existing.setCategory(updated.getCategory());
        existing.setColor(updated.getColor());
        existing.setSeason(updated.getSeason());
        existing.setStyle(updated.getStyle());
        existing.setBrand(updated.getBrand());
        existing.setCompatibleWith(updated.getCompatibleWith());
        existing.setNotes(updated.getNotes());

        saveClothing(existing);

        return existing;
    }

    public void updateImage(
            String id,
            MultipartFile image
    ) throws Exception {

        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("Image is required");
        }

        ClothingItemModel item = getClothing(id);
        String oldImage = item.getImage();

        saveImage(item, image);

        if (oldImage != null && !oldImage.equals(item.getImage())) {
            Path oldImagePath = root.resolve(oldImage).normalize();

            if (oldImagePath.startsWith(root)) {
                Files.deleteIfExists(oldImagePath);
            }
        }

        saveClothing(item);
    }

    public void deleteClothing(String id) throws Exception {

        ClothingItemModel item = getClothing(id);

        Files.deleteIfExists(clothingDir.resolve(id + ".md"));

        if (item.getImage() != null) {
            Path imagePath = root.resolve(item.getImage()).normalize();

            if (imagePath.startsWith(root)) {
                Files.deleteIfExists(imagePath);
            }
        }

        Files.deleteIfExists(qrDir.resolve(id + ".png"));
    }

    public void saveClothing(ClothingItemModel item) throws Exception {

        Files.createDirectories(clothingDir);

        String yaml = yamlMapper.writeValueAsString(item);

        String markdown = "---\n" + yaml + "---\n\n"
                + (item.getNotes() == null ? "" : item.getNotes());

        Files.writeString(
                clothingDir.resolve(item.getId() + ".md"),
                markdown
        );
    }

    private ClothingItemModel readClothing(Path file) {

        try {

            String content = Files.readString(file);

            if (!content.startsWith("---\n")) {
                throw new IllegalArgumentException("Invalid Markdown file");
            }

            int end = content.indexOf("\n---", 4);

            if (end < 0) {
                throw new IllegalArgumentException("Invalid YAML metadata");
            }

            String yaml = content.substring(4, end);

            ClothingItemModel item = yamlMapper.readValue(
                    yaml,
                    ClothingItemModel.class
            );

            String body = content.substring(end + 4).trim();

            if (!body.isEmpty()) {
                item.setNotes(body);
            }

            return item;

        } catch (Exception e) {
            throw new RuntimeException("Cannot read " + file, e);
        }
    }

    private void saveImage(
            ClothingItemModel item,
            MultipartFile image
    ) throws Exception {

        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("Image is required");
        }

        String originalName = image.getOriginalFilename();

        String extension = originalName != null
                && originalName.contains(".")
                ? originalName.substring(originalName.lastIndexOf('.') + 1)
                : "jpg";

        extension = extension.toLowerCase();

        if (!extension.matches("jpg|jpeg|png|webp")) {
            throw new IllegalArgumentException("Unsupported image format");
        }

        Files.createDirectories(imagesDir);

        String filename = item.getId() + "." + extension;
        Path destination = imagesDir.resolve(filename);

        try (InputStream inputStream = image.getInputStream()) {
            Files.copy(
                    inputStream,
                    destination,
                    StandardCopyOption.REPLACE_EXISTING
            );
        }

        item.setImage("attachments/clothing/" + filename);
    }

    public byte[] getClothingImage(String id) throws Exception {

        ClothingItemModel item = getClothing(id);

        if (item.getImage() == null || item.getImage().isBlank()) {
            throw new IllegalStateException(
                    "У предмета одежды нет фотографии"
            );
        }

        Path imagePath = root.resolve(item.getImage()).normalize();

        if (!imagePath.startsWith(root)) {
            throw new IllegalArgumentException(
                    "Некорректный путь к фотографии"
            );
        }

        if (!Files.exists(imagePath)) {
            throw new FileNotFoundException("Фотография не найдена");
        }

        return Files.readAllBytes(imagePath);
    }

    public String getClothingImageContentType(String id) throws Exception {

        ClothingItemModel item = getClothing(id);

        if (item.getImage() == null || item.getImage().isBlank()) {
            throw new IllegalStateException(
                    "У предмета одежды нет фотографии"
            );
        }

        String filename = item.getImage().toLowerCase();

        if (filename.endsWith(".png")) {
            return "image/png";
        }

        if (filename.endsWith(".webp")) {
            return "image/webp";
        }

        if (filename.endsWith(".jpg") || filename.endsWith(".jpeg")) {
            return "image/jpeg";
        }

        throw new IllegalArgumentException("Unsupported image format");
    }

    // LOOKS

    public LookModel createLook(LookModel look) throws Exception {

        if (look.getName() == null || look.getName().isBlank()) {
            throw new IllegalArgumentException("Название образа обязательно");
        }

        look.setId(UUID.randomUUID().toString());
        look.setCreatedAt(LocalDate.now().toString());

        updateLookClothingIds(look);
        saveLook(look);

        return look;
    }

    public List<LookModel> getAllLooks() throws Exception {

        try (Stream<Path> files = Files.list(looksDir)) {
            return files
                    .filter(path -> path.toString().endsWith(".md"))
                    .map(this::readLook)
                    .toList();
        }
    }

    public LookModel getLook(String id) throws Exception {

        Path file = looksDir.resolve(id + ".md").normalize();

        if (!file.startsWith(looksDir) || !Files.exists(file)) {
            throw new IllegalArgumentException("Look not found");
        }

        return readLook(file);
    }

    public LookModel updateLook(
            String id,
            LookModel updated
    ) throws Exception {

        if (updated.getName() == null || updated.getName().isBlank()) {
            throw new IllegalArgumentException("Название образа обязательно");
        }

        LookModel existing = getLook(id);

        existing.setName(updated.getName());
        existing.setEvent(updated.getEvent());
        existing.setEventDate(updated.getEventDate());
        existing.setTopId(updated.getTopId());
        existing.setBottomId(updated.getBottomId());
        existing.setShoesId(updated.getShoesId());
        existing.setBagId(updated.getBagId());
        existing.setOuterwearId(updated.getOuterwearId());
        existing.setAccessoryIds(updated.getAccessoryIds());
        existing.setOtherIds(updated.getOtherIds());
        existing.setNotes(updated.getNotes());
        existing.setClothingIds(new ArrayList<>());

        updateLookClothingIds(existing);
        saveLook(existing);

        return existing;
    }

    public void deleteLook(String id) throws Exception {

        Path file = looksDir.resolve(id + ".md").normalize();

        if (!file.startsWith(looksDir) || !Files.exists(file)) {
            throw new IllegalArgumentException("Look not found");
        }

        Files.delete(file);
    }

    private void updateLookClothingIds(LookModel look) {

        Set<String> ids = new LinkedHashSet<>();

        addId(ids, look.getTopId());
        addId(ids, look.getBottomId());
        addId(ids, look.getShoesId());
        addId(ids, look.getBagId());
        addId(ids, look.getOuterwearId());

        if (look.getAccessoryIds() != null) {
            look.getAccessoryIds().forEach(id -> addId(ids, id));
        }

        if (look.getOtherIds() != null) {
            look.getOtherIds().forEach(id -> addId(ids, id));
        }

        if (look.getClothingIds() != null) {
            look.getClothingIds().forEach(id -> addId(ids, id));
        }

        look.setClothingIds(new ArrayList<>(ids));
    }

    private void addId(Set<String> ids, String id) {

        if (id != null && !id.isBlank()) {
            ids.add(id);
        }
    }

    private void saveLook(LookModel look) throws Exception {

        Files.createDirectories(looksDir);

        String yaml = yamlMapper.writeValueAsString(look);

        Files.writeString(
                looksDir.resolve(look.getId() + ".md"),
                "---\n" + yaml + "---\n\n"
                        + (look.getNotes() == null ? "" : look.getNotes())
        );
    }

    private LookModel readLook(Path file) {

        try {

            String content = Files.readString(file);

            if (!content.startsWith("---\n")) {
                throw new IllegalArgumentException("Invalid Look file");
            }

            int end = content.indexOf("\n---", 4);

            if (end < 0) {
                throw new IllegalArgumentException("Invalid Look metadata");
            }

            LookModel look = yamlMapper.readValue(
                    content.substring(4, end),
                    LookModel.class
            );

            String body = content.substring(end + 4).trim();

            if (!body.isEmpty()) {
                look.setNotes(body);
            }

            if (look.getAccessoryIds() == null) {
                look.setAccessoryIds(new ArrayList<>());
            }

            if (look.getOtherIds() == null) {
                look.setOtherIds(new ArrayList<>());
            }

            if (look.getClothingIds() == null) {
                look.setClothingIds(new ArrayList<>());
            }

            return look;

        } catch (Exception e) {
            throw new RuntimeException("Cannot read Look", e);
        }
    }

    public String getStorage() {
        return storage;
    }
}