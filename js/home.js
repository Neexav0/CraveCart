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


// ===== 6. Hero animations =====
// (This section is last because it uses searchInput, which is created in section 5.)

// ----- Embers: little sparks floating up, each with its own size, speed and drift -----
function makeEmbers() {
    if (reduceMotion.matches) return;
    let html = "";
    for (let i = 0; i < 26; i++) {
        const size = 2 + Math.random() * 4;
        // CSS custom properties (--duration, --delay, --drift) give each spark its own timing
        html += `<span class="ember ${i % 3 === 0 ? "is-gold" : ""}" style="
            left: ${Math.random() * 100}%;
            width: ${size}px;
            height: ${size}px;
            --duration: ${(3 + Math.random() * 4).toFixed(1)}s;
            --delay: ${(Math.random() * 6).toFixed(1)}s;
            --drift: ${Math.round((Math.random() - 0.5) * 120)}px"></span>`;
    }
    document.getElementById("embers").innerHTML = html;
}
makeEmbers();


// ----- Thali: dishes fly in from off-screen, land in their bowls, then the plate spins -----
const thali = document.getElementById("thali");
const thaliDishes = Array.from(thali.querySelectorAll(".thali-spot img"));

thaliDishes.forEach(function (img) {
    img.src = photoSrc(img.dataset.photo);
});

function flyDishesIn() {
    if (reduceMotion.matches) {
        // No flying: just show the dishes in place, and don't spin
        thaliDishes.forEach(function (img) { img.style.opacity = 1; });
        return;
    }

    // Where each dish starts: just outside the edges of the hero, from different sides
    const hero = document.getElementById("hero").getBoundingClientRect();
    const startPoints = [
        { x: hero.right + 120, y: hero.top - 80 },        // biryani: from the top right
        { x: hero.left - 120, y: hero.top + 40 },          // butter chicken: from the left
        { x: hero.right + 140, y: hero.top + hero.height * 0.5 },   // dal: from the right
        { x: hero.left + hero.width * 0.6, y: hero.bottom + 140 },  // naan: from below
        { x: hero.right + 100, y: hero.bottom + 60 }       // gulab jamun: from the bottom right
    ];

    let landed = 0;

    thaliDishes.forEach(function (img, index) {
        const bowl = img.getBoundingClientRect();
        // How far the dish has to travel: from its start point to the centre of its bowl
        const dx = startPoints[index].x - (bowl.left + bowl.width / 2);
        const dy = startPoints[index].y - (bowl.top + bowl.height / 2);

        const flight = img.animate(
            [
                { opacity: 1, transform: `translate(${dx}px, ${dy}px) rotate(-200deg) scale(1.3)` },
                { opacity: 1, transform: "translate(0, 0) rotate(0) scale(1)" }
            ],
            // this curve overshoots a tiny bit at the end, so each dish "lands" with a bump
            { duration: 900, delay: 400 + index * 180, easing: "cubic-bezier(0.22, 1.15, 0.36, 1)", fill: "both" }
        );

        flight.onfinish = function () {
            img.style.opacity = 1;   // keep it visible...
            flight.cancel();         // ...and remove the finished animation
            landed++;
            // When the last dish is in, the whole plate starts turning slowly
            if (landed === thaliDishes.length) thali.classList.add("is-spinning");
        };
    });
}

// Wait for the photos to load, so they don't fly in as empty circles
Promise.all(thaliDishes.map(function (img) {
    return img.decode().catch(function () {});
})).then(flyDishesIn);


// ----- Ongoing order: a small panel that pops in from the right edge -----
// If you have a real order on the way, it shows that one (with live status).
// If not, it shows a sample order so you can see what it looks like.
const liveOrder = document.getElementById("live-order");
const livePanel = document.getElementById("live-panel");
const liveTab = document.getElementById("live-tab");
const liveBody = document.getElementById("live-body");

const SAMPLE_ORDER = {
    id: "CC1042",
    restaurantId: "purani-dilli",
    lines: [
        { name: "Chicken Dum Biryani", qty: 1, price: 329 },
        { name: "Butter Chicken", qty: 1, price: 349 },
        { name: "Dal Makhani", qty: 1, price: 249 },
        { name: "Butter Naan", qty: 2, price: 59 },
        { name: "Gulab Jamun", qty: 1, price: 99 }
    ],
    bill: { toPay: 1144 },
    isSample: true
};

// Same timing as the tracking page: the demo delivery takes 90 seconds
function orderStatus(order) {
    if (order.isSample) return { title: "Arriving in 18 min", progress: 0.6 };
    const elapsed = (Date.now() - order.placedAt) / 1000;
    const minutes = Math.max(1, Math.ceil((getRestaurant(order.restaurantId).time + 5) * (1 - elapsed / 90)));
    if (elapsed < 4) return { title: "Order placed", progress: elapsed / 90 };
    if (elapsed < 30) return { title: `Preparing, ${minutes} min away`, progress: elapsed / 90 };
    return { title: `On the way, ${minutes} min away`, progress: elapsed / 90 };
}

function activeOrder() {
    const order = getOrder();
    if (order && (Date.now() - order.placedAt) / 1000 < 90) return order;
    return SAMPLE_ORDER;
}

function renderLiveOrder() {
    const order = activeOrder();
    const status = orderStatus(order);
    document.getElementById("live-title").textContent = order.isSample ? "Sample order" : "Your order is live";
    liveTab.querySelector(".live-tab-text").textContent = order.isSample ? "Sample order" : "1 live order";

    // --i gives each line its place, so CSS can print them one after another
    liveBody.innerHTML = `
        <div class="ticket-head">
            <span>Order #${order.id}</span>
            <span class="ticket-time">${getRestaurant(order.restaurantId).name}</span>
        </div>
        <ul class="ticket-items">
            ${order.lines.map(function (line, index) {
                return `<li style="--i: ${index}"><span>${line.name}${line.qty > 1 ? " x" + line.qty : ""}</span><span>${formatPrice(line.price * line.qty)}</span></li>`;
            }).join("")}
        </ul>
        <div class="ticket-total" style="--i: ${order.lines.length}">
            <span>Total</span>
            <span id="live-total" data-value="0">${formatPrice(0)}</span>
        </div>
        <div class="live-status" style="--i: ${order.lines.length + 1}">
            <span id="live-status-text">${status.title}</span>
            <span class="live-progress"><span class="live-progress-bar" id="live-bar" style="transform: scaleX(${status.progress})"></span></span>
        </div>
        ${order.isSample
            ? `<p class="live-note">Place an order and it shows up here, live.</p>`
            : `<a class="btn btn-primary live-track" href="track.html">Track order</a>`}`;

    // After the lines have printed, the total counts up
    const total = document.getElementById("live-total");
    setTimeout(function () {
        animateNumber(total, order.bill.toPay, formatPrice, 700);
    }, reduceMotion.matches ? 0 : 300 + order.lines.length * 160);
}

// Keep a real order's status and progress bar moving
setInterval(function () {
    const order = activeOrder();
    const text = document.getElementById("live-status-text");
    if (!text || order.isSample || !liveOrder.classList.contains("is-open")) return;
    const status = orderStatus(order);
    text.textContent = status.title;
    document.getElementById("live-bar").style.transform = `scaleX(${status.progress})`;
}, 1000);

function openLivePanel() {
    renderLiveOrder();     // render fresh each time, so the receipt prints again
    liveOrder.classList.add("is-open");
    liveOrder.classList.remove("is-collapsed");
    liveTab.setAttribute("aria-expanded", "true");
    livePanel.setAttribute("aria-hidden", "false");
}

function closeLivePanel() {
    livePanel.style.transform = "";
    livePanel.style.transition = "";
    liveOrder.classList.remove("is-open");
    liveOrder.classList.add("is-collapsed");   // the small tab slides in at the edge
    liveTab.setAttribute("aria-expanded", "false");
    livePanel.setAttribute("aria-hidden", "true");
}

liveTab.addEventListener("click", openLivePanel);
document.getElementById("live-close").addEventListener("click", closeLivePanel);

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && liveOrder.classList.contains("is-open") && liveOrder.contains(document.activeElement)) {
        closeLivePanel();
        liveTab.focus();
    }
});

// Pops in by itself shortly after the page loads
setTimeout(openLivePanel, 1600);

// Swipe (or drag) the panel to the right to tuck it away.
// While dragging it follows your finger 1:1; let go far enough, or flick, and it closes.
let liveDrag = null;

livePanel.addEventListener("pointerdown", function (event) {
    if (event.target.closest("button, a")) return;
    liveDrag = { startX: event.clientX, startTime: performance.now(), x: 0 };
    livePanel.setPointerCapture(event.pointerId);
    livePanel.style.transition = "none";
});

livePanel.addEventListener("pointermove", function (event) {
    if (!liveDrag) return;
    const dx = event.clientX - liveDrag.startX;
    liveDrag.x = dx > 0 ? dx : dx * 0.15;   // dragging left barely moves (rubber band)
    livePanel.style.transform = `translateX(${liveDrag.x}px)`;
});

function endLiveDrag() {
    if (!liveDrag) return;
    const velocity = liveDrag.x / Math.max(performance.now() - liveDrag.startTime, 1);
    const farEnough = liveDrag.x > livePanel.offsetWidth * 0.35;
    const flicked = velocity > 0.5 && liveDrag.x > 20;
    liveDrag = null;
    livePanel.style.transition = "";
    if (farEnough || flicked) {
        closeLivePanel();
    } else {
        livePanel.style.transform = "";    // snap back
    }
}

livePanel.addEventListener("pointerup", endLiveDrag);
livePanel.addEventListener("pointercancel", endLiveDrag);


// ----- Search box types its own examples, then deletes them -----
const TYPING_EXAMPLES = ["Paneer tikka", "Momos at 2 AM", "Chole bhature", "Dosa Junction", "Butter chicken"];
const DEFAULT_PLACEHOLDER = "Search for a dish or restaurant";

function startTypingHint() {
    if (reduceMotion.matches) return;
    let exampleIndex = 0;
    let letters = 0;
    let deleting = false;

    function tick() {
        // Stop typing while the visitor is using the box
        if (document.activeElement === searchInput || searchInput.value) {
            searchInput.placeholder = DEFAULT_PLACEHOLDER;
            setTimeout(tick, 600);
            return;
        }

        const word = TYPING_EXAMPLES[exampleIndex];
        letters += deleting ? -1 : 1;
        searchInput.placeholder = "Search for " + word.slice(0, letters) + "|";

        let wait = deleting ? 35 : 80;              // deleting is faster than typing
        if (!deleting && letters === word.length) {
            deleting = true;
            wait = 1400;                            // pause on the full word
        } else if (deleting && letters === 0) {
            deleting = false;
            exampleIndex = (exampleIndex + 1) % TYPING_EXAMPLES.length;
            wait = 350;
        }
        setTimeout(tick, wait);
    }

    setTimeout(tick, 1200);
}
startTypingHint();
