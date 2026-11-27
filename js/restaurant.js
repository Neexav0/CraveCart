// ===== restaurant.js - one restaurant's page =====
// The address looks like restaurant.html?id=dosa-junction (&dish=dj-1 to open a dish).
// We read the id, find that restaurant in data.js and build the page from it.

const params = new URLSearchParams(window.location.search);
const restaurant = getRestaurant(params.get("id")) || RESTAURANTS[0];
document.title = "CraveCart | " + restaurant.name;


// ===== 1. Restaurant info at the top =====
document.getElementById("rest-hero").innerHTML = `
    <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="index.html">Home</a>
        <span aria-hidden="true">/</span>
        <a href="index.html#restaurants">Restaurants</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">${restaurant.name}</span>
    </nav>
    <div class="rest-hero-grid">
        <div class="rest-info">
            <h1>${restaurant.name}</h1>
            <p class="rest-cuisines">${restaurant.cuisines.join(", ")}</p>
            <p class="rest-area">${restaurant.area}, ${restaurant.distance} km away</p>
            <div class="rest-facts">
                <span class="fact">${CLOCK_ICON} ${restaurant.time}-${restaurant.time + 5} min</span>
                <span class="fact">${formatPrice(restaurant.costForTwo)} for two</span>
                ${restaurant.pureVeg ? `<span class="fact">${vegMarkHTML(true)} Pure veg</span>` : ""}
            </div>
        </div>
        <div class="rest-rating">
            <span class="rating-big">${STAR_ICON} ${restaurant.rating}</span>
            <small>${restaurant.ratings} ratings</small>
        </div>
        <img class="rest-photo fade-img" src="${photoSrc(restaurant.photo)}" alt="${restaurant.name}" onload="this.classList.add('is-loaded')">
    </div>`;


// ===== 2. Offers strip =====
const offerStrip = document.getElementById("offer-strip");
let offerPills = "";

if (restaurant.offer) {
    offerPills += `<div class="offer-pill offer-pill-main"><strong>${restaurant.offer}</strong><small>On this restaurant today</small></div>`;
}
Object.keys(COUPONS).forEach(function (code) {
    offerPills += `
        <button class="offer-pill" data-code="${code}">
            <strong>${COUPONS[code].text}</strong>
            <small>Use ${code}, tap to save</small>
        </button>`;
});
offerStrip.innerHTML = offerPills;
makeCarousel(offerStrip);

offerStrip.addEventListener("click", function (event) {
    const pill = event.target.closest("[data-code]");
    if (!pill) return;
    saveCoupon(pill.dataset.code);
    showToast(pill.dataset.code + " saved. It will be applied in your cart.");
});


// ===== 3. The menu =====
const menuEl = document.getElementById("menu");

function dishHTML(dish) {
    return `
        <article class="dish" id="dish-${dish.id}" data-dish="${dish.id}">
            <div class="dish-text">
                <div class="dish-tags">
                    ${vegMarkHTML(dish.veg)}
                    ${dish.bestseller ? `<span class="bestseller">${STAR_ICON} Bestseller</span>` : ""}
                </div>
                <h3><button class="dish-open" data-open="${dish.id}">${dish.name}</button></h3>
                <p class="dish-price">${formatPrice(dish.price)}</p>
                <p class="dish-desc">${dish.desc}</p>
            </div>
            <div class="dish-media">
                <button class="dish-photo" data-open="${dish.id}" tabindex="-1" aria-hidden="true">
                    <img class="fade-img" src="${photoSrc(dish.photo)}" alt="" loading="lazy" onload="this.classList.add('is-loaded')">
                </button>
                ${qtyControlHTML(dish.id)}
            </div>
        </article>`;
}

menuEl.innerHTML = restaurant.menu.map(function (section, index) {
    return `
        <section class="menu-section" id="section-${index}" aria-labelledby="section-title-${index}">
            <h2 id="section-title-${index}">${section.section} <span class="section-count">${section.items.length}</span></h2>
            ${section.items.map(dishHTML).join("")}
        </section>`;
}).join("");


// ===== 4. Section tabs with a sliding underline =====
const tabsRow = document.getElementById("tabs-row");

tabsRow.innerHTML = restaurant.menu.map(function (section, index) {
    return `<button class="tab" data-target="section-${index}">${section.section}</button>`;
}).join("") + `<span class="tab-indicator" id="tab-indicator" aria-hidden="true"></span>`;

const tabs = Array.from(tabsRow.querySelectorAll(".tab"));
const indicator = document.getElementById("tab-indicator");
let activeTab = null;

function setActiveTab(tab) {
    if (!tab || tab === activeTab) return;
    activeTab = tab;
    tabs.forEach(function (t) { t.setAttribute("aria-current", t === tab ? "true" : "false"); });

    // The underline is 100px wide in CSS. We slide it with translateX and stretch it with scaleX
    // (moving and scaling are smooth because they don't make the page re-layout).
    indicator.style.transform = `translateX(${tab.offsetLeft}px) scaleX(${tab.offsetWidth / 100})`;

    // Keep the active tab in view when the row is wider than the screen
    tabsRow.scrollTo({ left: tab.offsetLeft - 24, behavior: reduceMotion.matches ? "auto" : "smooth" });
}

tabsRow.addEventListener("click", function (event) {
    const tab = event.target.closest(".tab");
    if (!tab) return;
    setActiveTab(tab);
    document.getElementById(tab.dataset.target).scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" });
});

// Scroll spy: while scrolling, find the section at the top of the screen and highlight its tab
function updateTabFromScroll() {
    const line = document.querySelector(".menu-tabs").getBoundingClientRect().bottom + 24;
    let current = null;
    document.querySelectorAll(".menu-section:not([hidden])").forEach(function (section) {
        if (section.getBoundingClientRect().top <= line) current = section;
    });
    if (!current) current = document.querySelector(".menu-section:not([hidden])");
    if (current) setActiveTab(tabs.find(function (t) { return t.dataset.target === current.id; }));
}

let scrollQueued = false;
window.addEventListener("scroll", function () {
    // requestAnimationFrame = run once per screen refresh, not hundreds of times per second
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function () {
        updateTabFromScroll();
        scrollQueued = false;
    });
}, { passive: true });

window.addEventListener("resize", function () {
    const tab = activeTab;
    activeTab = null;
    setActiveTab(tab);
});

updateTabFromScroll();


// ===== 5. Search, veg-only and bestseller filters =====
const menuSearch = document.getElementById("menu-search");
const vegSwitch = document.getElementById("veg-switch");
const bestsellerChip = document.getElementById("bestseller-chip");
const menuEmpty = document.getElementById("menu-empty");

function applyMenuFilters() {
    const query = menuSearch.value.trim().toLowerCase();
    const vegOnly = vegSwitch.getAttribute("aria-checked") === "true";
    const bestOnly = bestsellerChip.getAttribute("aria-pressed") === "true";
    let anyVisible = false;

    restaurant.menu.forEach(function (section, index) {
        let sectionVisible = false;

        section.items.forEach(function (dish) {
            const show = (!vegOnly || dish.veg) &&
                         (!bestOnly || dish.bestseller) &&
                         (!query || (dish.name + " " + dish.desc).toLowerCase().includes(query));
            document.getElementById("dish-" + dish.id).hidden = !show;
            if (show) sectionVisible = true;
        });

        document.getElementById("section-" + index).hidden = !sectionVisible;
        tabs[index].hidden = !sectionVisible;
        if (sectionVisible) anyVisible = true;
    });

    menuEmpty.hidden = anyVisible;
    activeTab = null;
    updateTabFromScroll();
}

menuSearch.addEventListener("input", applyMenuFilters);

vegSwitch.addEventListener("click", function () {
    const on = vegSwitch.getAttribute("aria-checked") !== "true";
    vegSwitch.setAttribute("aria-checked", on);
    applyMenuFilters();
});

bestsellerChip.addEventListener("click", function () {
    const on = bestsellerChip.getAttribute("aria-pressed") !== "true";
    bestsellerChip.setAttribute("aria-pressed", on);
    applyMenuFilters();
});


// ===== 6. Dish details sheet =====
const sheet = makeSheet(document.getElementById("dish-sheet"), document.getElementById("sheet-overlay"));
const sheetContent = document.getElementById("sheet-content");

function openDish(dishId) {
    const dish = getDish(dishId).dish;
    sheetContent.innerHTML = `
        <button class="sheet-close" data-close aria-label="Close">${CLOSE_ICON}</button>
        <img class="sheet-photo" src="${photoSrc(dish.photo)}" alt="${dish.name}">
        <div class="sheet-body">
            <div class="dish-tags">
                ${vegMarkHTML(dish.veg)}
                ${dish.bestseller ? `<span class="bestseller">${STAR_ICON} Bestseller</span>` : ""}
            </div>
            <h2 id="sheet-title">${dish.name}</h2>
            <p class="sheet-desc">${dish.desc}</p>
            <div class="sheet-bottom">
                <span class="sheet-price">${formatPrice(dish.price)}</span>
                ${qtyControlHTML(dish.id)}
            </div>
        </div>`;
    sheet.open();
}

menuEl.addEventListener("click", function (event) {
    const opener = event.target.closest("[data-open]");
    if (opener) openDish(opener.dataset.open);
});

// Coming from search with &dish=... : scroll to that dish, flash it, and open it
const linkedDish = params.get("dish");
if (linkedDish && document.getElementById("dish-" + linkedDish)) {
    const dishEl = document.getElementById("dish-" + linkedDish);
    dishEl.scrollIntoView({ block: "center" });
    dishEl.classList.add("is-highlighted");
    setTimeout(function () { openDish(linkedDish); }, 350);
}


// ===== 7. Floating cart bar =====
const cartBar = document.getElementById("cart-bar");

function updateCartBar() {
    const count = getCartCount();
    const visible = count > 0;

    cartBar.classList.toggle("is-visible", visible);
    cartBar.setAttribute("aria-hidden", !visible);
    cartBar.tabIndex = visible ? 0 : -1;
    document.body.classList.toggle("has-cart-bar", visible);
    if (!visible) return;

    document.getElementById("bar-count").textContent = count === 1 ? "1 item added" : count + " items added";
    animateNumber(document.getElementById("bar-total"), getItemTotal(), formatPrice);

    const cart = getCart();
    document.getElementById("bar-from").textContent =
        cart.restaurantId !== restaurant.id ? "from " + getRestaurant(cart.restaurantId).name : "";
}

updateCartBar();
document.addEventListener("cart:change", updateCartBar);


// ===== 8. The photo flies into the cart bar =====
// Two layers: the outer one moves sideways at a steady pace, the inner one moves down
// with a curve that first goes up a little. Together they draw an arc, like a toss.
document.addEventListener("dish:added", function (event) {
    if (reduceMotion.matches) return;
    const source = event.detail.source;
    const dishEl = source && source.closest(".dish");
    if (!dishEl) return;    // added from the sheet: the sheet covers the bar, so skip the flight

    const img = dishEl.querySelector(".dish-photo img");
    const from = img.getBoundingClientRect();
    const size = Math.min(from.width, 96);

    // Land in the middle of the cart bar
    const targetX = window.innerWidth / 2;
    const targetY = window.innerHeight - 44;
    const startX = from.left + from.width / 2;
    const startY = from.top + from.height / 2;

    const flyer = document.createElement("div");
    flyer.className = "flyer";
    flyer.style.left = (startX - size / 2) + "px";
    flyer.style.top = (startY - size / 2) + "px";
    flyer.style.width = size + "px";
    flyer.style.height = size + "px";

    const picture = document.createElement("img");
    picture.src = img.src;
    picture.alt = "";
    flyer.appendChild(picture);
    document.body.appendChild(flyer);

    flyer.animate(
        [{ transform: "translateX(0)" }, { transform: `translateX(${targetX - startX}px)` }],
        { duration: 650, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" }
    );

    const fall = picture.animate(
        [
            { transform: "translateY(0) scale(1)", opacity: 1 },
            { transform: `translateY(${targetY - startY}px) scale(0.25)`, opacity: 0.7 }
        ],
        { duration: 650, easing: "cubic-bezier(0.55, -0.45, 0.85, 0.55)", fill: "forwards" }
    );

    fall.onfinish = function () {
        flyer.remove();
        cartBar.animate(
            [{ transform: "translateY(0) scale(1)" }, { transform: "translateY(0) scale(1.04)" }, { transform: "translateY(0) scale(1)" }],
            { duration: 260, easing: EASE_OUT }
        );
    };
});
