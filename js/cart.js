// ===== cart.js - the Cart and checkout page =====
// Items (with swipe to remove), suggestions, coupons, tip, the bill,
// the address form with validation, and "hold to place order".

const DELIVERY_FEE = 39;
const FREE_DELIVERY_ABOVE = 499;
const PLATFORM_FEE = 5;
const GST_RATE = 0.05;      // 5%
const HOLD_TIME = 1200;     // milliseconds you must hold the button

const checkout = {
    coupon: null,           // e.g. "CRAVE50" once applied
    tip: 0,
    placing: false          // true while the order is being placed
};

const linesEl = document.getElementById("cart-lines");


// ===== 1. Show the empty state or the checkout =====
function renderPage() {
    if (checkout.placing) return;
    const isEmpty = getCartLines().length === 0;
    document.getElementById("cart-empty").hidden = !isEmpty;
    document.getElementById("checkout").hidden = isEmpty;
    if (isEmpty) return;

    renderRestaurant();
    renderLines();
    recheckCoupon();
    renderBill();
}


// ===== 2. Restaurant and item lines =====
let shownRestaurantId = null;

function renderRestaurant() {
    const restaurant = getRestaurant(getCart().restaurantId);
    if (restaurant.id === shownRestaurantId) return;
    shownRestaurantId = restaurant.id;

    const link = document.getElementById("cart-rest");
    link.href = "restaurant.html?id=" + restaurant.id;
    link.innerHTML = `
        <img src="${photoSrc(restaurant.photo)}" alt="">
        <span>
            <strong>${restaurant.name}</strong>
            <small>${restaurant.area}. Add more items</small>
        </span>`;

    renderSuggestions(restaurant);
}

function lineHTML(line) {
    return `
        <div class="cart-line" data-dish="${line.dish.id}">
            <div class="cart-line-delete" aria-hidden="true">Remove</div>
            <div class="cart-line-inner">
                ${vegMarkHTML(line.dish.veg)}
                <div class="cart-line-name">
                    <strong>${line.dish.name}</strong>
                    <small>${formatPrice(line.dish.price)} each</small>
                </div>
                ${qtyControlHTML(line.dish.id)}
                <span class="cart-line-total">${formatPrice(line.dish.price * line.qty)}</span>
            </div>
        </div>`;
}

// Instead of rebuilding the whole list every time (which would restart animations),
// we update lines that exist, add new ones, and animate away removed ones.
function renderLines() {
    const lines = getCartLines();
    const ids = lines.map(function (line) { return line.dish.id; });

    lines.forEach(function (line) {
        const existing = linesEl.querySelector(`.cart-line[data-dish="${line.dish.id}"]`);
        if (existing) {
            existing.querySelector(".cart-line-total").textContent = formatPrice(line.dish.price * line.qty);
        } else {
            linesEl.insertAdjacentHTML("beforeend", lineHTML(line));
            const added = linesEl.lastElementChild;
            if (!reduceMotion.matches) {
                added.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }],
                    { duration: 250, easing: EASE_OUT });
            }
        }
    });

    linesEl.querySelectorAll(".cart-line").forEach(function (el) {
        if (!ids.includes(el.dataset.dish)) collapseLine(el);
    });
}

// Shrink a line's height to 0, then take it out of the page
function collapseLine(el, afterwards) {
    if (el.dataset.removing) return;
    el.dataset.removing = "true";
    const animation = el.animate(
        [{ height: el.offsetHeight + "px", opacity: 1 }, { height: "0px", opacity: 0 }],
        { duration: reduceMotion.matches ? 1 : 240, easing: EASE_OUT }
    );
    animation.onfinish = function () {
        el.remove();
        if (afterwards) afterwards();
    };
}


// ===== 3. Swipe (or drag) a line to the left to remove it =====
let swipe = null;

linesEl.addEventListener("pointerdown", function (event) {
    const inner = event.target.closest(".cart-line-inner");
    if (!inner || event.target.closest("button")) return;
    swipe = {
        inner: inner,
        line: inner.parentElement,
        startX: event.clientX,
        startY: event.clientY,
        startTime: performance.now(),
        x: 0,
        active: false
    };
});

linesEl.addEventListener("pointermove", function (event) {
    if (!swipe) return;
    const dx = event.clientX - swipe.startX;
    const dy = event.clientY - swipe.startY;

    if (!swipe.active) {
        if (Math.abs(dx) < 8) return;
        // Mostly vertical? Then the person is scrolling the page, not swiping
        if (Math.abs(dy) > Math.abs(dx)) {
            swipe = null;
            return;
        }
        swipe.active = true;
        swipe.inner.setPointerCapture(event.pointerId);
        swipe.inner.style.transition = "none";
    }

    // Left follows the finger 1:1. Right is heavy (rubber band), because there's nothing there.
    swipe.x = dx < 0 ? dx : dx * 0.2;
    swipe.inner.style.transform = `translateX(${swipe.x}px)`;
    swipe.line.querySelector(".cart-line-delete").style.opacity = Math.min(1, -swipe.x / 80);
});

function endSwipe() {
    if (!swipe) return;
    const s = swipe;
    swipe = null;
    if (!s.active) return;

    const width = s.inner.offsetWidth;
    const velocity = s.x / Math.max(performance.now() - s.startTime, 1);   // pixels per millisecond
    const farEnough = s.x < -width * 0.4;
    const flicked = velocity < -0.6 && s.x < -30;

    s.inner.style.transition = "";
    if (farEnough || flicked) {
        // Slide the rest of the way out, then shrink the row and remove the dish
        s.inner.style.transform = "translateX(-100%)";
        setTimeout(function () {
            collapseLine(s.line, function () {
                const name = getDish(s.line.dataset.dish).dish.name;
                setQty(s.line.dataset.dish, 0);
                showToast(name + " removed");
            });
        }, 180);
    } else {
        // Not far enough: snap back
        s.inner.style.transform = "";
        s.line.querySelector(".cart-line-delete").style.opacity = "";
    }
}

linesEl.addEventListener("pointerup", endSwipe);
linesEl.addEventListener("pointercancel", endSwipe);


// ===== 4. "Complete your meal" suggestions =====
function renderSuggestions(restaurant) {
    const inCart = getCart().items;
    const ideas = allDishes(restaurant)
        .filter(function (dish) { return !inCart[dish.id]; })
        .sort(function (a, b) { return (b.bestseller ? 1 : 0) - (a.bestseller ? 1 : 0); })
        .slice(0, 6);

    document.getElementById("suggest-panel").hidden = ideas.length === 0;
    const track = document.getElementById("suggest-track");
    track.innerHTML = ideas.map(function (dish) {
        return `
            <div class="suggest-card">
                <img src="${photoSrc(dish.photo)}" alt="">
                <div class="suggest-info">
                    <span class="suggest-name">${vegMarkHTML(dish.veg)} ${dish.name}</span>
                    <span class="suggest-price">${formatPrice(dish.price)}</span>
                </div>
                ${qtyControlHTML(dish.id)}
            </div>`;
    }).join("");
}

makeCarousel(document.getElementById("suggest-track"));


// ===== 5. Coupons =====
const couponInput = document.getElementById("coupon-input");
const couponMessage = document.getElementById("coupon-message");

function deliveryFee(itemTotal) {
    return itemTotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
}

function couponDiscount(code, itemTotal) {
    const coupon = COUPONS[code];
    if (coupon.type === "percent") return Math.min(Math.round(itemTotal * coupon.value / 100), coupon.maxOff);
    if (coupon.type === "flat") return coupon.value;
    if (coupon.type === "delivery") return deliveryFee(itemTotal);
    return 0;
}

// Returns an error message, or "" if the code can be used
function couponProblem(code) {
    const coupon = COUPONS[code];
    if (!coupon) return `"${code}" isn't a valid code. Pick one from the list below.`;
    const itemTotal = getItemTotal();
    if (itemTotal < coupon.minOrder) {
        return `Add ${formatPrice(coupon.minOrder - itemTotal)} more to use ${code}.`;
    }
    return "";
}

function showCouponMessage(text, type) {
    couponMessage.textContent = text;
    couponMessage.className = "coupon-message " + type;
}

function applyCoupon(code) {
    code = code.trim().toUpperCase();
    if (!code) return;
    const problem = couponProblem(code);

    if (problem) {
        showCouponMessage(problem, "is-error");
        return;
    }

    checkout.coupon = code;
    saveCoupon(code);
    couponInput.value = "";
    const saved = couponDiscount(code, getItemTotal());
    showCouponMessage(saved > 0 ? `${code} applied. You save ${formatPrice(saved)}!` : `${code} applied.`, "is-success");
    renderCouponList();
    renderBill();
}

function removeCoupon() {
    checkout.coupon = null;
    saveCoupon(null);
    showCouponMessage("", "");
    renderCouponList();
    renderBill();
}

// If the cart shrinks below a coupon's minimum, take the coupon off and say why
function recheckCoupon() {
    if (!checkout.coupon) return;
    const problem = couponProblem(checkout.coupon);
    if (problem) {
        const code = checkout.coupon;
        checkout.coupon = null;
        renderCouponList();
        showCouponMessage(`${code} was removed. ${problem}`, "is-error");
    }
}

function renderCouponList() {
    document.getElementById("coupon-list").innerHTML = Object.keys(COUPONS).map(function (code) {
        const applied = checkout.coupon === code;
        return `
            <div class="coupon-card ${applied ? "is-applied" : ""}">
                <div>
                    <strong class="coupon-code">${code}</strong>
                    <small>${COUPONS[code].text}</small>
                </div>
                <button class="coupon-action" data-code="${code}" data-applied="${applied}">
                    ${applied ? "Remove" : "Apply"}
                </button>
            </div>`;
    }).join("");
}

document.getElementById("coupon-form").addEventListener("submit", function (event) {
    event.preventDefault();
    applyCoupon(couponInput.value);
});

document.getElementById("coupon-list").addEventListener("click", function (event) {
    const button = event.target.closest(".coupon-action");
    if (!button) return;
    if (button.dataset.applied === "true") removeCoupon();
    else applyCoupon(button.dataset.code);
});


// ===== 6. Tip =====
document.getElementById("tip-options").addEventListener("click", function (event) {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    checkout.tip = Number(chip.dataset.tip);
    document.querySelectorAll("#tip-options .chip").forEach(function (c) {
        c.setAttribute("aria-pressed", c === chip);
    });
    renderBill();
});


// ===== 7. The bill =====
function calculateBill() {
    const itemTotal = getItemTotal();
    const delivery = deliveryFee(itemTotal);
    const gst = Math.round(itemTotal * GST_RATE);
    const discount = checkout.coupon ? couponDiscount(checkout.coupon, itemTotal) : 0;
    const toPay = itemTotal + delivery + PLATFORM_FEE + gst - discount + checkout.tip;
    return { itemTotal, delivery, platform: PLATFORM_FEE, gst, discount, tip: checkout.tip, toPay };
}

function renderBill() {
    const bill = calculateBill();

    animateNumber(document.getElementById("bill-items"), bill.itemTotal, formatPrice);
    animateNumber(document.getElementById("bill-platform"), bill.platform, formatPrice);
    animateNumber(document.getElementById("bill-gst"), bill.gst, formatPrice);
    animateNumber(document.getElementById("bill-total"), bill.toPay, formatPrice);
    animateNumber(document.getElementById("hold-amount"), bill.toPay, formatPrice);

    // Delivery: show "Free" instead of ₹0
    const deliveryEl = document.getElementById("bill-delivery");
    if (bill.delivery === 0) {
        deliveryEl.textContent = "Free";
        deliveryEl.dataset.value = 0;
    } else {
        animateNumber(deliveryEl, bill.delivery, formatPrice);
    }
    const toFree = FREE_DELIVERY_ABOVE - bill.itemTotal;
    document.getElementById("delivery-note").textContent =
        toFree > 0 ? `(free if you add ${formatPrice(toFree)} more)` : "";

    document.getElementById("discount-row").hidden = bill.discount === 0;
    document.getElementById("discount-code").textContent = checkout.coupon || "";
    animateNumber(document.getElementById("bill-discount"), bill.discount, function (n) { return "-" + formatPrice(n); });

    document.getElementById("tip-row").hidden = bill.tip === 0;
    animateNumber(document.getElementById("bill-tip"), bill.tip, formatPrice);

    const savings = document.getElementById("savings");
    savings.hidden = bill.discount === 0;
    savings.textContent = `You're saving ${formatPrice(bill.discount)} on this order`;
}


// ===== 8. Address form validation =====
const form = document.getElementById("address-form");
const areaSelect = document.getElementById("area");

areaSelect.innerHTML = AREAS.map(function (area) {
    return `<option>${area}</option>`;
}).join("");
areaSelect.value = getArea();

// Each rule returns an error message, or "" when the value is fine
const rules = {
    name: function (value) {
        if (!value) return "Please enter your name.";
        if (!/^[A-Za-z][A-Za-z .'-]+$/.test(value)) return "Use letters only, at least 2.";
        return "";
    },
    phone: function (value) {
        if (!value) return "Please enter your phone number.";
        // Indian mobile numbers: 10 digits starting with 6, 7, 8 or 9
        if (!/^[6-9]\d{9}$/.test(value)) return "Enter a 10-digit mobile number starting with 6, 7, 8 or 9.";
        return "";
    },
    house: function (value) {
        if (value.length < 5) return "Add your house or flat number and street.";
        return "";
    }
};

function checkField(id) {
    const input = document.getElementById(id);
    const message = rules[id](input.value.trim());
    document.getElementById(id + "-error").textContent = message;
    input.classList.toggle("input-error", message !== "");
    input.setAttribute("aria-invalid", message !== "");
    return message === "";
}

// Check every field; return the first one with a problem (or null if all are fine)
function checkForm() {
    let firstBad = null;
    Object.keys(rules).forEach(function (id) {
        if (!checkField(id) && !firstBad) firstBad = document.getElementById(id);
    });
    return firstBad;
}

Object.keys(rules).forEach(function (id) {
    const input = document.getElementById(id);
    // Check when you leave a field, and again as you type once it has shown an error
    input.addEventListener("blur", function () {
        if (input.value.trim()) checkField(id);
    });
    input.addEventListener("input", function () {
        if (input.classList.contains("input-error")) checkField(id);
    });
});

// Phone: only allow digits
document.getElementById("phone").addEventListener("input", function (event) {
    event.target.value = event.target.value.replace(/\D/g, "");
});

form.addEventListener("submit", function (event) {
    event.preventDefault();
});

// Fill in the address from last time
const savedAddress = getSavedAddress();
if (savedAddress) {
    document.getElementById("name").value = savedAddress.name;
    document.getElementById("phone").value = savedAddress.phone;
    document.getElementById("house").value = savedAddress.house;
    document.getElementById("landmark").value = savedAddress.landmark;
    areaSelect.value = savedAddress.area;
}


// ===== 9. Hold to place order =====
const holdButton = document.getElementById("place-order");
const holdLabel = document.getElementById("hold-label");
let holdTimer = null;
let isHolding = false;

function startHold() {
    if (isHolding || checkout.placing) return;

    const firstBad = checkForm();
    if (firstBad) {
        firstBad.scrollIntoView({ block: "center", behavior: reduceMotion.matches ? "auto" : "smooth" });
        firstBad.focus({ preventScroll: true });
        showToast("Add your delivery details first");
        return;
    }

    isHolding = true;
    holdButton.classList.add("is-holding");     // CSS fills the bar from left to right
    holdLabel.textContent = "Keep holding...";
    holdTimer = setTimeout(placeOrder, HOLD_TIME);
}

function cancelHold() {
    if (!isHolding) return;
    isHolding = false;
    clearTimeout(holdTimer);
    holdButton.classList.remove("is-holding");   // the bar snaps back quickly
    holdLabel.textContent = "Hold to place order";
}

holdButton.addEventListener("pointerdown", startHold);
holdButton.addEventListener("pointerup", cancelHold);
holdButton.addEventListener("pointerleave", cancelHold);
holdButton.addEventListener("pointercancel", cancelHold);
holdButton.addEventListener("contextmenu", function (event) { event.preventDefault(); });   // no long-press menu on phones

holdButton.addEventListener("keydown", function (event) {
    if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
        event.preventDefault();
        startHold();
    }
});
holdButton.addEventListener("keyup", function (event) {
    if (event.key === "Enter" || event.key === " ") cancelHold();
});

function placeOrder() {
    isHolding = false;
    checkout.placing = true;
    holdButton.classList.add("is-done");
    holdLabel.textContent = "Order placed!";

    const cart = getCart();
    const address = {
        name: document.getElementById("name").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        house: document.getElementById("house").value.trim(),
        area: areaSelect.value,
        landmark: document.getElementById("landmark").value.trim()
    };

    const order = {
        id: "CC" + Math.floor(1000 + Math.random() * 9000),
        restaurantId: cart.restaurantId,
        lines: getCartLines().map(function (line) {
            return { id: line.dish.id, name: line.dish.name, qty: line.qty, price: line.dish.price, veg: line.dish.veg };
        }),
        bill: calculateBill(),
        coupon: checkout.coupon,
        payment: document.querySelector("input[name='payment']:checked").value,
        note: document.getElementById("cooking-note").value.trim(),
        address: address,
        placedAt: Date.now(),
        celebrated: false
    };

    saveAddress(address);
    saveOrder(order);
    saveCoupon(null);
    clearCart();

    setTimeout(function () {
        window.location.href = "track.html";
    }, 600);
}


// ===== Start =====
const startingCoupon = getSavedCoupon();
renderPage();
renderCouponList();
if (startingCoupon && getCartLines().length) {
    applyCoupon(startingCoupon);
}

document.addEventListener("cart:change", renderPage);
