// ===== main.js - code shared by every page =====
// Header (location picker, mobile menu, cart badge), toasts, price formatting,
// the ADD / - 1 + button, and the "start a new cart?" dialog.

// Does the visitor prefer less motion? (a setting in their phone or computer)
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Strong ease-out curve, same as --ease-out in the CSS
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

// Small icons used by JavaScript-built HTML (SVG = a drawing made of lines)
const STAR_ICON = `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`;
const CLOCK_ICON = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
const CLOSE_ICON = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;

// Makes typed text safe to put inside HTML (so "<b>" shows as text, not bold)
function escapeHTML(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// ----- Small helpers -----

// 1499 -> "₹1,499" (Indian number format)
function formatPrice(amount) {
    return "₹" + Math.round(amount).toLocaleString("en-IN");
}

function photoSrc(key) {
    return PHOTOS[key] ? PHOTOS[key].src : "";
}

// The green (veg) or red (non-veg) square symbol
function vegMarkHTML(isVeg) {
    const label = isVeg ? "Vegetarian" : "Non-vegetarian";
    return `<span class="veg-mark ${isVeg ? "" : "non-veg"}" role="img" aria-label="${label}" title="${label}"></span>`;
}

// Animate a number counting from its old value to a new one (used in the bill)
// duration is optional: 400 milliseconds if you leave it out
function animateNumber(element, newValue, format, duration) {
    const oldValue = Number(element.dataset.value || 0);
    element.dataset.value = newValue;

    if (reduceMotion.matches || oldValue === newValue) {
        element.textContent = format(newValue);
        return;
    }

    duration = duration || 400;
    const start = performance.now();

    function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);   // ease-out: fast start, gentle end
        element.textContent = format(oldValue + (newValue - oldValue) * eased);
        if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

// ----- Toast: a small message that pops up at the bottom for a moment -----
let toastTimer;

function showToast(message) {
    let toast = document.getElementById("toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.className = "toast";
        toast.setAttribute("role", "status");   // screen readers read it out
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
        toast.classList.remove("is-visible");
    }, 2600);
}

// ----- Header -----
function setupHeader() {
    const header = document.querySelector(".site-header");
    if (!header) return;

    // Shadow under the header once you scroll
    window.addEventListener("scroll", function () {
        header.classList.toggle("is-scrolled", window.scrollY > 4);
    }, { passive: true });

    setupLocationPicker();
    setupMobileMenu();
    updateCartBadge(false);

    document.addEventListener("cart:change", function () {
        updateCartBadge(true);
    });
}

function setupLocationPicker() {
    const button = document.getElementById("location-btn");
    const menu = document.getElementById("location-menu");
    const nameEl = document.getElementById("location-name");
    if (!button) return;

    nameEl.textContent = getArea();

    // Create one button per area
    menu.innerHTML = AREAS.map(function (area) {
        return `<button class="location-option" data-area="${area}">${area}</button>`;
    }).join("");

    function open() {
        menu.classList.add("is-open");
        button.setAttribute("aria-expanded", "true");
        menu.querySelector(".location-option").focus();
    }

    function close() {
        menu.classList.remove("is-open");
        button.setAttribute("aria-expanded", "false");
    }

    button.addEventListener("click", function () {
        menu.classList.contains("is-open") ? close() : open();
    });

    menu.addEventListener("click", function (event) {
        const option = event.target.closest(".location-option");
        if (!option) return;
        saveArea(option.dataset.area);
        nameEl.textContent = option.dataset.area;
        close();
        button.focus();
        showToast("Showing restaurants that deliver to " + option.dataset.area);
        document.dispatchEvent(new CustomEvent("area:change"));
    });

    // Close when clicking anywhere else, or pressing Escape
    document.addEventListener("click", function (event) {
        if (!event.target.closest(".location")) close();
    });
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && menu.classList.contains("is-open")) {
            close();
            button.focus();
        }
    });
}

function setupMobileMenu() {
    const toggle = document.getElementById("menu-toggle");
    const links = document.getElementById("nav-links");
    if (!toggle) return;

    toggle.addEventListener("click", function () {
        const isOpen = links.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", isOpen);
        toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    });

    // Close the menu after tapping a link (e.g. one that jumps down the page)
    links.addEventListener("click", function (event) {
        if (event.target.closest("a")) {
            links.classList.remove("is-open");
            toggle.setAttribute("aria-expanded", "false");
        }
    });
}

function updateCartBadge(animate) {
    const count = getCartCount();
    document.querySelectorAll(".cart-count").forEach(function (badge) {
        badge.textContent = count;
        badge.hidden = count === 0;
        if (animate && count > 0 && !reduceMotion.matches) {
            // A quick "bump" so you notice the cart changed
            badge.animate(
                [{ transform: "scale(1)" }, { transform: "scale(1.4)" }, { transform: "scale(1)" }],
                { duration: 320, easing: EASE_OUT }
            );
        }
    });
}

// ----- "Start a new cart?" dialog -----
// Uses the built-in <dialog> element. Returns a Promise that gives true or false.
function confirmNewCart(oldRestaurant, newRestaurant) {
    return new Promise(function (resolve) {
        const dialog = document.createElement("dialog");
        dialog.className = "dialog";
        dialog.innerHTML = `
            <h2>Start a new cart?</h2>
            <p>Your cart has dishes from <strong>${oldRestaurant}</strong>. Adding this will clear it and start a new cart from <strong>${newRestaurant}</strong>.</p>
            <div class="dialog-buttons">
                <button class="btn btn-outline" value="keep">Keep current cart</button>
                <button class="btn btn-primary" value="new">Start new cart</button>
            </div>`;
        document.body.appendChild(dialog);
        dialog.showModal();

        dialog.addEventListener("click", function (event) {
            const button = event.target.closest("button");
            if (button) dialog.close(button.value);
            else if (event.target === dialog) dialog.close("keep");   // clicked the dark backdrop
        });

        dialog.addEventListener("close", function () {
            resolve(dialog.returnValue === "new");
            dialog.remove();
        });
    });
}

// ----- ADD button / - 1 + stepper -----
// Every page can show this control. It is plain HTML, and one click listener
// (below) handles all of them, even ones added later by JavaScript.
function qtyControlHTML(dishId) {
    const qty = getQty(dishId);
    return `
        <div class="qty-control" data-dish="${dishId}" data-qty="${qty}">
            <button class="add-btn" data-action="plus">Add</button>
            <div class="stepper">
                <button class="step-btn" data-action="minus" aria-label="Remove one">&minus;</button>
                <span class="step-count">${qty}</span>
                <button class="step-btn" data-action="plus" aria-label="Add one">+</button>
            </div>
        </div>`;
}

async function changeQty(dishId, change, sourceElement) {
    if (change > 0 && isDifferentRestaurant(dishId)) {
        const oldName = getRestaurant(getCart().restaurantId).name;
        const newName = getDish(dishId).restaurant.name;
        const ok = await confirmNewCart(oldName, newName);
        if (!ok) return;
    }

    setQty(dishId, getQty(dishId) + change);

    if (change > 0) {
        // Pages can listen for this, e.g. to make the photo fly into the cart
        document.dispatchEvent(new CustomEvent("dish:added", { detail: { dishId: dishId, source: sourceElement } }));
    }
}

document.addEventListener("click", function (event) {
    const button = event.target.closest(".qty-control [data-action]");
    if (!button) return;
    const control = button.closest(".qty-control");
    const change = button.dataset.action === "plus" ? 1 : -1;
    changeQty(control.dataset.dish, change, control);
});

// When the cart changes, update every ADD/stepper on the page
function refreshQtyControls() {
    document.querySelectorAll(".qty-control").forEach(function (control) {
        const newQty = getQty(control.dataset.dish);
        const oldQty = Number(control.dataset.qty);
        if (newQty === oldQty) return;

        control.dataset.qty = newQty;
        const count = control.querySelector(".step-count");
        count.textContent = newQty;

        // The number slides up when it grows and down when it shrinks
        if (!reduceMotion.matches && newQty > 0 && oldQty > 0) {
            const from = newQty > oldQty ? 10 : -10;
            count.animate(
                [{ transform: `translateY(${from}px)`, opacity: 0 }, { transform: "translateY(0)", opacity: 1 }],
                { duration: 220, easing: EASE_OUT }
            );
        }
    });
}

document.addEventListener("cart:change", refreshQtyControls);

// If the cart changes in another tab, update this one too
window.addEventListener("storage", function (event) {
    if (event.key === CART_KEY) {
        refreshQtyControls();
        updateCartBadge(true);
        document.dispatchEvent(new CustomEvent("cart:change", { detail: getCart() }));
    }
});

setupHeader();
