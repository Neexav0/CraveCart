// ===== home.js - the Home page =====
// Search with suggestions, "What's on your mind?", offers, top picks,
// and the restaurant list with filters and sorting.

// ----- A restaurant card (used by "Top picks" and the main list) -----
function restaurantCardHTML(r) {
    return `
        <a class="restaurant-card" href="restaurant.html?id=${r.id}">
            <div class="card-photo">
                <img class="fade-img" src="${photoSrc(r.photo)}" alt="" loading="lazy" onload="this.classList.add('is-loaded')">
                ${r.offer ? `<p class="card-offer">${r.offer}</p>` : ""}
            </div>
            <div class="card-body">
                <h3>${r.name}</h3>
                <p class="card-meta">
                    <span class="rating-badge">${STAR_ICON}${r.rating}</span>
                    <span>${r.time}-${r.time + 5} min</span>
                </p>
                <p class="card-cuisines">${r.cuisines.join(", ")}</p>
                <p class="card-area">
                    ${r.area}, ${r.distance} km
                    ${r.pureVeg ? `<span class="veg-tag">Pure veg</span>` : ""}
                </p>
            </div>
        </a>`;
}


// ===== 1. "What's on your mind?" =====
const cravingsTrack = document.getElementById("cravings-track");

cravingsTrack.innerHTML = CRAVINGS.map(function (craving) {
    return `
        <a class="craving" href="#restaurants" data-keyword="${craving.keyword}">
            <span class="craving-plate">
                <img class="fade-img" src="${photoSrc(craving.photo)}" alt="" loading="lazy" onload="this.classList.add('is-loaded')">
            </span>
            <span class="craving-name">${craving.name}</span>
        </a>`;
}).join("");

makeCarousel(cravingsTrack, document.getElementById("cravings-prev"), document.getElementById("cravings-next"));

cravingsTrack.addEventListener("click", function (event) {
    const craving = event.target.closest(".craving");
    if (!craving) return;
    event.preventDefault();
    setKeyword(craving.dataset.keyword);
});


// ===== 2. Offers carousel =====
const offersTrack = document.getElementById("offers-track");
const offersDots = document.getElementById("offers-dots");

offersTrack.innerHTML = OFFERS.map(function (offer) {
    return `
        <article class="offer-card offer-${offer.color}">
            <div class="offer-text">
                <h3>${offer.title}</h3>
                <p>${offer.text}</p>
                <button class="offer-code" data-code="${offer.code}">
                    <span>Use <strong>${offer.code}</strong></span>
                    <span class="offer-copy">Copy</span>
                </button>
            </div>
            <img class="offer-photo" src="${photoSrc(offer.photo)}" alt="" loading="lazy">
        </article>`;
}).join("");

offersDots.innerHTML = OFFERS.map(function (offer, index) {
    return `<button class="dot" data-index="${index}" aria-label="Show offer ${index + 1}"></button>`;
}).join("");

makeCarousel(offersTrack);

// Copy a coupon code, and remember it so the cart applies it for you
offersTrack.addEventListener("click", function (event) {
    const button = event.target.closest(".offer-code");
    if (!button) return;
    const code = button.dataset.code;
    saveCoupon(code);

    button.querySelector(".offer-copy").textContent = "Copied";
    setTimeout(function () { button.querySelector(".offer-copy").textContent = "Copy"; }, 1800);

    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(function () {});
    showToast(code + " copied. It will be applied in your cart.");
});

function offerCards() {
    return Array.from(offersTrack.children);
}

// Which card is closest to the left edge right now?
function currentOfferIndex() {
    const cards = offerCards();
    let best = 0;
    cards.forEach(function (card, index) {
        const distance = Math.abs(card.offsetLeft - offersTrack.offsetLeft - offersTrack.scrollLeft);
        const bestDistance = Math.abs(cards[best].offsetLeft - offersTrack.offsetLeft - offersTrack.scrollLeft);
        if (distance < bestDistance) best = index;
    });
    return best;
}

function goToOffer(index) {
    const card = offerCards()[index];
    offersTrack.scrollTo({
        left: card.offsetLeft - offersTrack.offsetLeft,
        behavior: reduceMotion.matches ? "auto" : "smooth"
    });
}

function updateDots() {
    const canScroll = offersTrack.scrollWidth > offersTrack.clientWidth + 4;
    offersDots.hidden = !canScroll;
    const active = currentOfferIndex();
    offersDots.querySelectorAll(".dot").forEach(function (dot, index) {
        dot.setAttribute("aria-current", index === active ? "true" : "false");
    });
}

offersTrack.addEventListener("scroll", updateDots, { passive: true });
window.addEventListener("resize", updateDots);
updateDots();

offersDots.addEventListener("click", function (event) {
    const dot = event.target.closest(".dot");
    if (dot) goToOffer(Number(dot.dataset.index));
});

// Slide to the next offer every 4.5 seconds - but only when the row scrolls,
// and pause while the visitor is touching, hovering or using the keyboard on it
let offersPaused = false;
["pointerenter", "focusin", "touchstart"].forEach(function (name) {
    offersTrack.addEventListener(name, function () { offersPaused = true; }, { passive: true });
});
["pointerleave", "focusout"].forEach(function (name) {
    offersTrack.addEventListener(name, function () { offersPaused = false; });
});

if (!reduceMotion.matches) {
    setInterval(function () {
        const canScroll = offersTrack.scrollWidth > offersTrack.clientWidth + 4;
        if (offersPaused || !canScroll || document.hidden) return;
        const next = (currentOfferIndex() + 1) % OFFERS.length;
        goToOffer(next);
    }, 4500);
}


// ===== 3. Top picks (best rated) =====
const topTrack = document.getElementById("top-track");
const topTitle = document.getElementById("top-title");

const topPicks = RESTAURANTS.slice().sort(function (a, b) { return b.rating - a.rating; }).slice(0, 6);
topTrack.innerHTML = topPicks.map(restaurantCardHTML).join("");
makeCarousel(topTrack, document.getElementById("top-prev"), document.getElementById("top-next"));

function updateTopTitle() {
    topTitle.textContent = "Top picks near " + getArea();
}
updateTopTitle();
document.addEventListener("area:change", updateTopTitle);


// ===== 4. All restaurants: filters, sorting, keyword =====
const grid = document.getElementById("restaurant-grid");
const emptyState = document.getElementById("empty-state");
const resultCount = document.getElementById("result-count");
const sortSelect = document.getElementById("sort-select");
const chips = document.querySelectorAll("#filter-chips .chip");
const activeSearch = document.getElementById("active-search");

const state = {
    filters: new Set(),    // a Set holds each filter name once, e.g. {"veg", "fast"}
    sort: "relevance",
    keyword: ""
};

function matchesKeyword(restaurant, keyword) {
    if (!keyword) return true;
    const dishNames = allDishes(restaurant).map(function (dish) { return dish.name; });
    const text = [restaurant.name].concat(restaurant.cuisines, dishNames).join(" ").toLowerCase();
    return text.includes(keyword.toLowerCase());
}

function passesFilters(r) {
    if (state.filters.has("fast") && r.time > 25) return false;
    if (state.filters.has("rating") && r.rating < 4.5) return false;
    if (state.filters.has("veg") && !r.pureVeg) return false;
    if (state.filters.has("offers") && !r.offer) return false;
    if (state.filters.has("budget") && r.costForTwo > 300) return false;
    return true;
}

function sortList(list) {
    const sorted = list.slice();   // copy, so the original order stays for "Relevance"
    if (state.sort === "time") sorted.sort(function (a, b) { return a.time - b.time; });
    if (state.sort === "rating") sorted.sort(function (a, b) { return b.rating - a.rating; });
    if (state.sort === "cost-low") sorted.sort(function (a, b) { return a.costForTwo - b.costForTwo; });
    if (state.sort === "cost-high") sorted.sort(function (a, b) { return b.costForTwo - a.costForTwo; });
    return sorted;
}

function renderRestaurants(animate) {
    const list = sortList(RESTAURANTS.filter(function (r) {
        return passesFilters(r) && matchesKeyword(r, state.keyword);
    }));

    grid.innerHTML = list.map(restaurantCardHTML).join("");
    emptyState.hidden = list.length > 0;
    resultCount.textContent = list.length === 1 ? "1 restaurant" : list.length + " restaurants";

    // Cards fade up one after another, so you can see the list changed
    if (animate && !reduceMotion.matches) {
        Array.from(grid.children).forEach(function (card, index) {
            card.animate(
                [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }],
                { duration: 300, delay: Math.min(index * 40, 240), easing: EASE_OUT, fill: "backwards" }
            );
        });
    }
}

// Grey placeholder cards while the list "loads"
function renderSkeletons() {
    let html = "";
    for (let i = 0; i < 6; i++) {
        html += `<div class="skeleton-card" aria-hidden="true">
                    <div class="skeleton skeleton-photo"></div>
                    <div class="skeleton skeleton-line"></div>
                    <div class="skeleton skeleton-line short"></div>
                 </div>`;
    }
    grid.innerHTML = html;
}

chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
        const name = chip.dataset.filter;
        if (state.filters.has(name)) {
            state.filters.delete(name);
        } else {
            state.filters.add(name);
        }
        chip.setAttribute("aria-pressed", state.filters.has(name));
        renderRestaurants(true);
    });
});

sortSelect.addEventListener("change", function () {
    state.sort = sortSelect.value;
    renderRestaurants(true);
});

function setKeyword(keyword) {
    state.keyword = keyword;
    activeSearch.hidden = !keyword;
    document.getElementById("active-keyword").textContent = `"${keyword}"`;
    renderRestaurants(true);
    if (keyword) {
        document.getElementById("restaurants").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" });
    }
}

document.getElementById("clear-search").addEventListener("click", function () {
    setKeyword("");
    searchInput.value = "";
});

document.getElementById("reset-filters").addEventListener("click", function () {
    state.filters.clear();
    chips.forEach(function (chip) { chip.setAttribute("aria-pressed", "false"); });
    sortSelect.value = "relevance";
    state.sort = "relevance";
    setKeyword("");
    searchInput.value = "";
});

// First load: show placeholders briefly, then the real list
renderSkeletons();
setTimeout(function () { renderRestaurants(true); }, 700);


// ===== 5. Search with live suggestions =====
const searchInput = document.getElementById("hero-search");
const searchResults = document.getElementById("search-results");
let activeIndex = -1;

// Wrap the matching letters in <mark> so they stand out
function highlight(text, query) {
    const start = text.toLowerCase().indexOf(query);
    if (start === -1) return escapeHTML(text);
    return escapeHTML(text.slice(0, start)) +
        "<mark>" + escapeHTML(text.slice(start, start + query.length)) + "</mark>" +
        escapeHTML(text.slice(start + query.length));
}

function findSuggestions(query) {
    const restaurants = RESTAURANTS.filter(function (r) {
        return (r.name + " " + r.cuisines.join(" ")).toLowerCase().includes(query);
    }).slice(0, 3);

    const dishes = [];
    RESTAURANTS.forEach(function (r) {
        allDishes(r).forEach(function (dish) {
            if (dish.name.toLowerCase().includes(query)) dishes.push({ dish: dish, restaurant: r });
        });
    });

    return { restaurants: restaurants, dishes: dishes.slice(0, 5) };
}

function openResults() {
    searchResults.classList.add("is-open");
    searchInput.setAttribute("aria-expanded", "true");
}

function closeResults() {
    searchResults.classList.remove("is-open");
    searchInput.setAttribute("aria-expanded", "false");
    searchInput.removeAttribute("aria-activedescendant");
    activeIndex = -1;
}

function renderSuggestions() {
    const query = searchInput.value.trim().toLowerCase();
    if (!query) {
        closeResults();
        return;
    }

    const found = findSuggestions(query);
    let html = "";

    found.restaurants.forEach(function (r) {
        html += `
            <a class="search-option" role="option" href="restaurant.html?id=${r.id}">
                <img src="${photoSrc(r.photo)}" alt="">
                <span>
                    <strong>${highlight(r.name, query)}</strong>
                    <small>Restaurant in ${r.area}</small>
                </span>
            </a>`;
    });

    found.dishes.forEach(function (item) {
        html += `
            <a class="search-option" role="option" href="restaurant.html?id=${item.restaurant.id}&dish=${item.dish.id}">
                <img src="${photoSrc(item.dish.photo)}" alt="">
                <span>
                    <strong>${highlight(item.dish.name, query)}</strong>
                    <small>${formatPrice(item.dish.price)} at ${item.restaurant.name}</small>
                </span>
            </a>`;
    });

    if (!html) {
        html = `<p class="search-empty">No matches for "${escapeHTML(searchInput.value.trim())}". Try "biryani" or "pizza".</p>`;
    }

    searchResults.innerHTML = html;
    searchResults.querySelectorAll(".search-option").forEach(function (option, index) {
        option.id = "search-option-" + index;
    });
    activeIndex = -1;
    openResults();
}

function moveActive(step) {
    const options = searchResults.querySelectorAll(".search-option");
    if (!options.length) return;
    activeIndex = (activeIndex + step + options.length) % options.length;
    options.forEach(function (option, index) {
        option.classList.toggle("is-active", index === activeIndex);
    });
    searchInput.setAttribute("aria-activedescendant", options[activeIndex].id);
    options[activeIndex].scrollIntoView({ block: "nearest" });
}

searchInput.addEventListener("input", renderSuggestions);
searchInput.addEventListener("focus", renderSuggestions);

searchInput.addEventListener("keydown", function (event) {
    if (event.key === "ArrowDown") { event.preventDefault(); moveActive(1); }
    if (event.key === "ArrowUp") { event.preventDefault(); moveActive(-1); }
    if (event.key === "Escape") closeResults();

    if (event.key === "Enter") {
        event.preventDefault();
        const options = searchResults.querySelectorAll(".search-option");
        if (activeIndex >= 0 && options[activeIndex]) {
            window.location.href = options[activeIndex].href;
        } else if (searchInput.value.trim()) {
            closeResults();
            setKeyword(searchInput.value.trim());
        }
    }
});

document.addEventListener("click", function (event) {
    if (!event.target.closest(".search")) closeResults();
});
