const API_URL = "/api";

const editor = document.getElementById("editor");
const form = document.getElementById("look-form");
const slotsContainer = document.getElementById("slots-container");

const looksContainer = document.getElementById("looks-container");
const looksLoading = document.getElementById("looks-loading");
const looksError = document.getElementById("looks-error");
const looksEmpty = document.getElementById("looks-empty");
const looksCount = document.getElementById("looks-count");

const formError = document.getElementById("form-error");

let clothing = [];
let looks = [];

let currentLook = {
    topId: "",
    bottomId: "",
    shoesId: "",
    bagId: "",
    outerwearId: "",
    accessoryIds: [],
    otherIds: []
};

const singleSlots = [
    { key: "topId", slot: "top" },
    { key: "bottomId", slot: "bottom" },
    { key: "shoesId", slot: "shoes" },
    { key: "bagId", slot: "bag" },
    { key: "outerwearId", slot: "outerwear" }
];

function getItem(id) {
    return clothing.find(item => item.id === id);
}

function getImageUrl(id) {
    return `${API_URL}/clothing/${encodeURIComponent(id)}/image`;
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

async function request(url, options = {}) {
    const response = await fetch(url, options);

    if (!response.ok) {
        let message = `Ошибка запроса: ${response.status}`;

        try {
            const body = await response.json();
            message = body.message || body.error || message;
        } catch {
            // Ответ может быть пустым или не в JSON.
        }

        throw new Error(message);
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

// ЗАГРУЗКА ДАННЫХ

async function loadClothing() {
    clothing = await request(`${API_URL}/clothing`);
}

async function loadLooks() {
    looksLoading.classList.remove("hidden");
    looksError.classList.add("hidden");
    looksEmpty.classList.add("hidden");

    try {
        looks = await request(`${API_URL}/looks`);

        renderLooks();

        looksLoading.classList.add("hidden");

    } catch (error) {
        console.error(error);

        looksLoading.classList.add("hidden");
        looksError.classList.remove("hidden");
    }
}

// РЕДАКТОР

function resetLook() {
    currentLook = {
        topId: "",
        bottomId: "",
        shoesId: "",
        bagId: "",
        outerwearId: "",
        accessoryIds: [],
        otherIds: []
    };

    document.getElementById("look-id").value = "";
    document.getElementById("look-name").value = "";
    document.getElementById("look-event").value = "";
    document.getElementById("look-date").value = "";
    document.getElementById("look-notes").value = "";

    document.getElementById("editor-title").textContent = "Новый образ";

    formError.classList.add("hidden");

    renderEditor();
}

function openEditor() {
    editor.classList.remove("hidden");

    editor.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function closeEditor() {
    editor.classList.add("hidden");
    form.reset();
    formError.classList.add("hidden");
}

function startNewLook() {
    resetLook();
    openEditor();
}

function createClothingSelect(selectedId, className, placeholder) {
    const select = createElement("select", className);

    const emptyOption = createElement("option", "", placeholder);
    emptyOption.value = "";

    select.appendChild(emptyOption);

    clothing.forEach(item => {
        const option = createElement(
            "option",
            "",
            `${item.name || "Без названия"}${item.category ? " — " + item.category : ""}`
        );

        option.value = item.id;
        option.selected = item.id === selectedId;

        select.appendChild(option);
    });

    return select;
}

// ОДИНОЧНЫЕ ЯЧЕЙКИ

function renderSingleSlot(slotName, fieldName) {
    const slot = document.querySelector(`[data-slot="${slotName}"]`);

    if (!slot) {
        return;
    }

    const content = slot.querySelector(".slot-content");
    content.replaceChildren();

    const selectedId = currentLook[fieldName];
    const selectedItem = selectedId ? getItem(selectedId) : null;

    if (selectedItem) {
        const preview = createElement("div", "slot-preview");

        const image = createElement("img");
        image.src = getImageUrl(selectedItem.id);
        image.alt = selectedItem.name || "Предмет гардероба";
        image.loading = "lazy";

        image.onerror = () => {
            image.style.display = "none";
        };

        preview.appendChild(image);
        content.appendChild(preview);

        content.appendChild(
            createElement(
                "div",
                "slot-item-name",
                selectedItem.name || "Без названия"
            )
        );

        const removeButton = createElement(
            "button",
            "slot-remove",
            "Убрать вещь"
        );

        removeButton.type = "button";

        removeButton.addEventListener("click", () => {
            currentLook[fieldName] = "";
            renderEditor();
        });

        content.appendChild(removeButton);

    } else {
        const empty = createElement("div", "slot-empty");

        empty.appendChild(
            createElement("span", "slot-empty-mark", "+")
        );

        empty.appendChild(
            createElement("span", "", "Ячейка свободна")
        );

        content.appendChild(empty);
    }

    const select = createClothingSelect(
        selectedId,
        "slot-select",
        selectedId ? "Заменить вещь..." : "Выбрать вещь..."
    );

    select.addEventListener("change", () => {
        currentLook[fieldName] = select.value;
        renderEditor();
    });

    content.appendChild(select);
}

// НЕСКОЛЬКО ВЕЩЕЙ В ОДНОЙ ГРУППЕ

function renderMultiItems(type) {
    const isAccessory = type === "accessory";

    const fieldName = isAccessory ? "accessoryIds" : "otherIds";

    const container = document.getElementById(
        isAccessory ? "accessory-items" : "other-items"
    );

    const count = document.getElementById(
        isAccessory ? "accessory-count" : "other-count"
    );

    const ids = currentLook[fieldName];

    container.replaceChildren();

    count.textContent = String(ids.length);

    ids.forEach((id, index) => {
        const item = getItem(id);

        const row = createElement("div", "multi-item");

        if (item) {
            const image = createElement("img");
            image.src = getImageUrl(item.id);
            image.alt = item.name || "Предмет гардероба";
            image.loading = "lazy";

            image.onerror = () => {
                image.style.display = "none";
            };

            row.appendChild(image);

        } else {
            row.appendChild(
                createElement("div", "multi-placeholder", "+")
            );
        }

        const select = createClothingSelect(
            id,
            "multi-select",
            "Выбрать вещь..."
        );

        select.addEventListener("change", () => {
            currentLook[fieldName][index] = select.value;
            renderEditor();
        });

        row.appendChild(select);

        const removeButton = createElement(
            "button",
            "remove-multi",
            "×"
        );

        removeButton.type = "button";
        removeButton.title = "Удалить из образа";

        removeButton.addEventListener("click", () => {
            currentLook[fieldName].splice(index, 1);
            renderEditor();
        });

        row.appendChild(removeButton);
        container.appendChild(row);
    });
}

function renderEditor() {
    singleSlots.forEach(slot => {
        renderSingleSlot(slot.slot, slot.key);
    });

    renderMultiItems("accessory");
    renderMultiItems("other");
}

function addMultiItem(type) {
    const fieldName = type === "accessory"
        ? "accessoryIds"
        : "otherIds";

    currentLook[fieldName].push("");

    renderEditor();
}

// СОЗДАНИЕ И РЕДАКТИРОВАНИЕ

function editLook(look) {
    const assignedIds = new Set();

    singleSlots.forEach(slot => {
        const id = look[slot.key] || "";
        currentLook[slot.key] = id;

        if (id) {
            assignedIds.add(id);
        }
    });

    currentLook.accessoryIds = [...(look.accessoryIds || [])];
    currentLook.otherIds = [...(look.otherIds || [])];

    currentLook.accessoryIds.forEach(id => assignedIds.add(id));
    currentLook.otherIds.forEach(id => assignedIds.add(id));

    /*
     * Совместимость со старыми образами:
     * если в старом образе были только clothingIds,
     * показываем эти вещи в разделе «Другие вещи».
     */
    const oldIds = look.clothingIds || [];

    oldIds.forEach(id => {
        if (!assignedIds.has(id)) {
            currentLook.otherIds.push(id);
            assignedIds.add(id);
        }
    });

    document.getElementById("look-id").value = look.id;
    document.getElementById("look-name").value = look.name || "";
    document.getElementById("look-event").value = look.event || "";
    document.getElementById("look-date").value = look.eventDate || "";
    document.getElementById("look-notes").value = look.notes || "";

    document.getElementById("editor-title").textContent = "Редактирование образа";

    formError.classList.add("hidden");

    renderEditor();
    openEditor();
}

function buildLookRequest() {
    return {
        name: document.getElementById("look-name").value.trim(),

        event: document.getElementById("look-event").value.trim(),

        eventDate: document.getElementById("look-date").value,

        topId: currentLook.topId || null,
        bottomId: currentLook.bottomId || null,
        shoesId: currentLook.shoesId || null,
        bagId: currentLook.bagId || null,
        outerwearId: currentLook.outerwearId || null,

        accessoryIds: currentLook.accessoryIds.filter(Boolean),
        otherIds: currentLook.otherIds.filter(Boolean),

        clothingIds: [],

        notes: document.getElementById("look-notes").value.trim()
    };
}

async function saveLook(event) {
    event.preventDefault();

    formError.classList.add("hidden");

    const name = document.getElementById("look-name").value.trim();

    if (!name) {
        formError.textContent = "Укажи название образа.";
        formError.classList.remove("hidden");
        return;
    }

    const id = document.getElementById("look-id").value;
    const data = buildLookRequest();

    const url = id
        ? `${API_URL}/looks/${encodeURIComponent(id)}`
        : `${API_URL}/looks`;

    const method = id ? "PUT" : "POST";

    try {
        await request(url, {
            method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        closeEditor();
        await loadLooks();

    } catch (error) {
        console.error(error);

        formError.textContent =
            error.message || "Не удалось сохранить образ.";

        formError.classList.remove("hidden");
    }
}

// СПИСОК СОХРАНЁННЫХ ОБРАЗОВ

function getLookItems(look) {
    const ids = [
        look.topId,
        look.bottomId,
        look.shoesId,
        look.bagId,
        look.outerwearId,
        ...(look.accessoryIds || []),
        ...(look.otherIds || []),
        ...(look.clothingIds || [])
    ].filter(Boolean);

    return [...new Set(ids)]
        .map(id => getItem(id))
        .filter(Boolean);
}

function renderLookCard(look) {
    const card = createElement("article", "look-card");

    const header = createElement("div", "look-card-header");

    const titleBlock = createElement("div");

    titleBlock.appendChild(
        createElement("h3", "", look.name || "Без названия")
    );

    if (look.event) {
        titleBlock.appendChild(
            createElement("div", "look-card-event", look.event)
        );
    }

    header.appendChild(titleBlock);

    if (look.eventDate) {
        header.appendChild(
            createElement("span", "look-card-date", look.eventDate)
        );
    }

    card.appendChild(header);

    const itemsContainer = createElement("div", "look-card-items");
    const items = getLookItems(look);

    if (items.length === 0) {
        itemsContainer.appendChild(
            createElement("div", "look-card-placeholder", "+")
        );
    } else {
        items.forEach(item => {
            const image = createElement("img");

            image.src = getImageUrl(item.id);
            image.alt = item.name || "Предмет гардероба";
            image.loading = "lazy";

            image.onerror = () => {
                image.style.display = "none";
            };

            itemsContainer.appendChild(image);
        });
    }

    card.appendChild(itemsContainer);

    if (look.notes) {
        card.appendChild(
            createElement("p", "look-card-notes", look.notes)
        );
    }

    const actions = createElement("div", "look-card-actions");

    const editButton = createElement(
        "button",
        "text-button",
        "Редактировать"
    );

    editButton.type = "button";

    editButton.addEventListener("click", () => {
        editLook(look);
    });

    const deleteButton = createElement(
        "button",
        "text-button delete-look-button",
        "Удалить"
    );

    deleteButton.type = "button";

    deleteButton.addEventListener("click", async () => {
        const confirmed = confirm(
            `Удалить образ «${look.name || "Без названия"}»?`
        );

        if (!confirmed) {
            return;
        }

        try {
            await request(
                `${API_URL}/looks/${encodeURIComponent(look.id)}`,
                { method: "DELETE" }
            );

            await loadLooks();

        } catch (error) {
            alert(error.message || "Не удалось удалить образ.");
        }
    });

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    card.appendChild(actions);

    return card;
}

function renderLooks() {
    looksContainer.replaceChildren();

    looksCount.textContent = `${looks.length} ОБРАЗОВ`;

    looksEmpty.classList.toggle("hidden", looks.length !== 0);

    looks.forEach(look => {
        looksContainer.appendChild(renderLookCard(look));
    });
}

// СОБЫТИЯ

document.getElementById("new-look-button")
    .addEventListener("click", startNewLook);

document.getElementById("empty-create-button")
    .addEventListener("click", startNewLook);

document.getElementById("close-editor-button")
    .addEventListener("click", closeEditor);

document.getElementById("cancel-button")
    .addEventListener("click", closeEditor);

document.querySelectorAll("[data-multi]").forEach(button => {
    button.addEventListener("click", () => {
        addMultiItem(button.dataset.multi);
    });
});

form.addEventListener("submit", saveLook);

document.getElementById("retry-looks-button")
    .addEventListener("click", loadLooks);

// ЗАПУСК

async function init() {
    try {
        await loadClothing();
        await loadLooks();

    } catch (error) {
        console.error(error);

        looksLoading.classList.add("hidden");
        looksError.classList.remove("hidden");
    }
}

init();