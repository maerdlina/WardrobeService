
const form = document.getElementById("clothing-form");
const imageInput = document.getElementById("image-input");
const imagePreview = document.getElementById("image-preview");
const uploadPlaceholder = document.getElementById("upload-placeholder");
const uploadArea = document.getElementById("upload-area");
const removeImageButton = document.getElementById("remove-image");

const submitButton = document.getElementById("submit-button");
const formError = document.getElementById("form-error");

const successSection = document.getElementById("success-section");

let selectedImage = null;
let previewUrl = null;

function splitValues(value) {
    return value
        .split(",")
        .map(item => item.trim())
        .filter(item => item.length > 0);
}

function showError(message) {
    formError.textContent = message;
    formError.classList.remove("hidden");
}

function clearError() {
    formError.textContent = "";
    formError.classList.add("hidden");
}

function setImage(file) {
    if (!file) {
        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        showError("Поддерживаются только JPG, PNG и WEBP.");
        imageInput.value = "";
        return;
    }

    if (file.size > 20 * 1024 * 1024) {
        showError("Размер фотографии не должен превышать 20 МБ.");
        imageInput.value = "";
        return;
    }

    clearError();

    selectedImage = file;

    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
    }

    previewUrl = URL.createObjectURL(file);

    imagePreview.src = previewUrl;
    imagePreview.classList.remove("hidden");

    uploadPlaceholder.classList.add("hidden");
    removeImageButton.classList.remove("hidden");
}

function removeImage() {
    selectedImage = null;
    imageInput.value = "";

    imagePreview.src = "";
    imagePreview.classList.add("hidden");

    uploadPlaceholder.classList.remove("hidden");
    removeImageButton.classList.add("hidden");

    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
    }
}

imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];

    if (file) {
        setImage(file);
    }
});

removeImageButton.addEventListener("click", removeImage);

form.addEventListener("submit", async event => {
    event.preventDefault();

    clearError();

    if (!selectedImage) {
        showError("Сначала добавь фотографию предмета одежды.");
        return;
    }

    const name = document.getElementById("name").value.trim();
    const category = document.getElementById("category").value.trim();

    if (!name || !category) {
        showError("Заполни обязательные поля: название и категория.");
        return;
    }

    const item = {
        name: name,
        category: category,
        color: document.getElementById("color").value.trim(),
        brand: document.getElementById("brand").value.trim(),
        season: splitValues(
            document.getElementById("season").value
        ),
        style: splitValues(
            document.getElementById("style").value
        ),
        compatibleWith: [],
        notes: document.getElementById("notes").value.trim()
    };

    const formData = new FormData();

    formData.append(
        "data",
        new Blob(
            [JSON.stringify(item)],
            { type: "application/json" }
        ),
        "data.json"
    );

    formData.append("image", selectedImage);

    submitButton.disabled = true;
    submitButton.textContent = "Сохраняем...";

    try {
        const response = await fetch("/api/clothing", {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            const responseText = await response.text();

            throw new Error(
                `Ошибка сервера (${response.status}): ${responseText}`
            );
        }

        const result = await response.json();

        if (!result.item || !result.item.id) {
            throw new Error("Сервер не вернул созданный предмет одежды.");
        }

        showSuccess(result, selectedImage);

    } catch (exception) {
        console.error("Clothing creation error:", exception);

        showError(
            exception.message || "Не удалось добавить предмет одежды."
        );

        submitButton.disabled = false;
        submitButton.innerHTML = 'Добавить в гардероб <span>→</span>';
    }
});

function showSuccess(result, imageFile) {
    const item = result.item;

    const qrCode = result.qrCode;

    if (!qrCode) {
        showError(
            "Предмет сохранён, но сервер не вернул изображение QR-кода."
        );
        submitButton.disabled = false;
        submitButton.innerHTML = 'Добавить в гардероб <span>→</span>';
        return;
    }

    const qrImageUrl = qrCode.startsWith("data:image/")
        ? qrCode
        : `data:image/png;base64,${qrCode}`;

    const itemUrl = result.qrUrl || `/clothing/${encodeURIComponent(item.id)}`;

    const absoluteItemUrl = new URL(itemUrl, window.location.origin).href;

    const successImage = document.getElementById("success-image");

    const localImageUrl = URL.createObjectURL(imageFile);

    successImage.src = localImageUrl;

    document.getElementById("success-name").textContent =
        item.name || "Без названия";

    document.getElementById("success-category").textContent =
        item.category || "Без категории";

    document.getElementById("success-color").textContent =
        item.color || "—";

    const qrImage = document.getElementById("success-qr");
    qrImage.src = qrImageUrl;

    const itemPageLink = document.getElementById("item-page-link");
    itemPageLink.href = absoluteItemUrl;

    const downloadQr = document.getElementById("download-qr");
    downloadQr.href = qrImageUrl;
    downloadQr.download = `wardrobe-${item.id}.png`;

    form.classList.add("hidden");
    successSection.classList.remove("hidden");

    document.querySelector(".page-heading").classList.add("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}
