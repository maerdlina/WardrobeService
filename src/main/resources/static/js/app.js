
const wardrobeContainer = document.getElementById("wardrobe-container");
const loading = document.getElementById("loading");
const error = document.getElementById("error");
const empty = document.getElementById("empty");
const noResults = document.getElementById("no-results");

const totalCount = document.getElementById("total-count");
const categoryCount = document.getElementById("category-count");

const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-select");
const retryButton = document.getElementById("retry-button");

let clothingItems = [];

async function loadWardrobe() {
    loading.classList.remove("hidden");
    error.classList.add("hidden");
    empty.classList.add("hidden");
    noResults.classList.add("hidden");

    wardrobeContainer.replaceChildren();

    try {
        const response = await fetch("/api/clothing");

        if (!response.ok) {
            throw new Error("Не удалось получить список одежды");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Сервер вернул некорректный список одежды");
        }

        clothingItems = data;

        totalCount.textContent = clothingItems.length;
        categoryCount.textContent = new Set(
            clothingItems.map(item => getCategory(item))
        ).size;

        loading.classList.add("hidden");

        if (clothingItems.length === 0) {
            empty.classList.remove("hidden");
            return;
        }

        renderWardrobe();

    } catch (exception) {
        console.error("Wardrobe loading error:", exception);

        loading.classList.add("hidden");
        error.classList.remove("hidden");
    }
}

function getCategory(item) {
    return item.category && item.category.trim()
        ? item.category.trim()
        : "Без категории";
}

function renderWardrobe() {
    wardrobeContainer.replaceChildren();

    const search = searchInput.value.trim().toLowerCase();
    const sortMode = sortSelect.value;

    let filteredItems = clothingItems.filter(item => {
        const searchableText = [
            item.name,
            item.category,
            item.color,
            item.brand,
            ...(item.season || []),
            ...(item.style || [])
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        return searchableText.includes(search);
    });

    if (filteredItems.length === 0) {
        noResults.classList.remove("hidden");
        return;
    }

    noResults.classList.add("hidden");

    if (sortMode === "name") {
        filteredItems.sort((a, b) =>
            (a.name || "").localeCompare(
                b.name || "",
                "ru",
                { sensitivity: "base" }
            )
        );

        renderCategory("ALL ITEMS", filteredItems);
        return;
    }

    if (sortMode === "newest" || sortMode === "oldest") {
        filteredItems.sort((a, b) => {
            const dateA = new Date(a.createdAt || 0).getTime() || 0;
            const dateB = new Date(b.createdAt || 0).getTime() || 0;

            return sortMode === "newest"
                ? dateB - dateA
                : dateA - dateB;
        });

        renderCategory("ALL ITEMS", filteredItems);
        return;
    }

    const groups = new Map();

    filteredItems.forEach(item => {
        const category = getCategory(item);

        if (!groups.has(category)) {
            groups.set(category, []);
        }

        groups.get(category).push(item);
    });

    const sortedCategories = [...groups.keys()].sort((a, b) =>
        a.localeCompare(b, "ru", { sensitivity: "base" })
    );

    sortedCategories.forEach(category => {
        renderCategory(category, groups.get(category));
    });
}

function renderCategory(category, items) {
    const section = document.createElement("section");
    section.className = "category-section";

    const heading = document.createElement("div");
    heading.className = "category-heading";

    const title = document.createElement("h3");
    title.textContent = category;

    const count = document.createElement("span");
    count.className = "category-total";
    count.textContent = `${items.length} ITEMS`;

    heading.append(title, count);

    const grid = document.createElement("div");
    grid.className = "clothing-grid";

    items.forEach(item => {
        grid.appendChild(createClothingCard(item));
    });

    section.append(heading, grid);
    wardrobeContainer.appendChild(section);
}

function createClothingCard(item) {
    const card = document.createElement("a");
    card.className = "clothing-card";

    card.href = `/clothing/${encodeURIComponent(item.id)}`;

    const imageWrapper = document.createElement("div");
    imageWrapper.className = "clothing-image-wrapper";

    if (item.id && item.image) {
        const image = document.createElement("img");

        image.className = "clothing-image";
        image.src = `/api/clothing/${encodeURIComponent(item.id)}/image`;
        image.alt = item.name || "Предмет одежды";
        image.loading = "lazy";

        image.addEventListener("error", () => {
            const placeholder = document.createElement("div");
            placeholder.className = "clothing-image-placeholder";
            placeholder.textContent = "NO IMAGE";

            image.replaceWith(placeholder);
        });

        imageWrapper.appendChild(image);
    } else {
        const placeholder = document.createElement("div");
        placeholder.className = "clothing-image-placeholder";
        placeholder.textContent = "NO IMAGE";

        imageWrapper.appendChild(placeholder);
    }

    const info = document.createElement("div");
    info.className = "clothing-info";

    const name = document.createElement("h4");
    name.className = "clothing-name";
    name.textContent = item.name || "Без названия";

    const meta = document.createElement("div");
    meta.className = "clothing-meta";

    const color = document.createElement("span");
    color.className = "clothing-color";
    color.textContent = item.color || "—";

    const brand = document.createElement("span");
    brand.className = "clothing-brand";
    brand.textContent = item.brand || "";

    meta.append(color, brand);
    info.append(name, meta);

    card.append(imageWrapper, info);

    return card;
}

searchInput.addEventListener("input", renderWardrobe);
sortSelect.addEventListener("change", renderWardrobe);
retryButton.addEventListener("click", loadWardrobe);

loadWardrobe();
