// ===== track.js - live order tracking =====
// The order (saved by cart.js) has a "placedAt" time. Every frame we work out how
// many seconds have passed and show the matching stage, ETA and rider position.
// Because it's based on the clock, refreshing the page doesn't restart the delivery.

const DEMO_SECONDS = 90;          // the whole delivery takes 90 seconds in this demo
const PICKUP_AT = 30;             // the rider leaves the restaurant at 30 seconds

const order = getOrder();

if (!order) {
    document.getElementById("no-order").hidden = false;
} else {
    document.getElementById("tracking").hidden = false;
    startTracking();
}

function startTracking() {
    const restaurant = getRestaurant(order.restaurantId);
    const totalMinutes = restaurant.time + 5;     // what we tell the customer, e.g. "40 min"

    const STAGES = [
        { at: 0, title: "Order placed", text: `${restaurant.name} has your order.` },
        { at: 4, title: "Preparing your food", text: "The kitchen is cooking it fresh." },
        { at: PICKUP_AT, title: "Out for delivery", text: "Rohan picked it up and is on the way." },
        { at: DEMO_SECONDS, title: "Delivered", text: "Enjoy your meal!" }
    ];

    document.getElementById("order-id").textContent = `Order #${order.id} from ${restaurant.name}`;
    document.title = "CraveCart | Tracking order #" + order.id;

    // ----- Receipt -----
    const bill = order.bill;
    const row = function (label, value, extraClass) {
        return `<div class="bill-row ${extraClass || ""}"><span>${label}</span><span>${value}</span></div>`;
    };
    document.getElementById("receipt").innerHTML = `
        <h2 id="receipt-title">Your order</h2>
        <ul class="receipt-items">
            ${order.lines.map(function (line) {
                return `<li>${vegMarkHTML(line.veg)}<span>${line.name} x${line.qty}</span><span>${formatPrice(line.price * line.qty)}</span></li>`;
            }).join("")}
        </ul>
        <div class="receipt-bill">
            ${row("Item total", formatPrice(bill.itemTotal))}
            ${row("Delivery fee", bill.delivery === 0 ? "Free" : formatPrice(bill.delivery))}
            ${row("Platform fee", formatPrice(bill.platform))}
            ${row("GST and restaurant charges", formatPrice(bill.gst))}
            ${bill.discount ? row("Coupon " + order.coupon, "-" + formatPrice(bill.discount), "bill-discount") : ""}
            ${bill.tip ? row("Delivery tip", formatPrice(bill.tip)) : ""}
            ${row("Paid", formatPrice(bill.toPay), "bill-total")}
        </div>
        <p class="receipt-meta"><strong>${order.payment}</strong></p>
        <p class="receipt-meta">Delivering to ${escapeHTML(order.address.name)}, ${escapeHTML(order.address.house)}, ${order.address.area}</p>
        ${order.note ? `<p class="receipt-meta">Note for the kitchen: "${escapeHTML(order.note)}"</p>` : ""}`;

    // ----- Stage list -----
    const stagesEl = document.getElementById("stages");
    stagesEl.innerHTML = STAGES.map(function (stage, index) {
        return `
            <li class="stage" data-index="${index}">
                <span class="stage-dot" aria-hidden="true"></span>
                <div>
                    <strong>${stage.title}</strong>
                    <p>${stage.text}</p>
                </div>
                <time class="stage-time"></time>
            </li>`;
    }).join("");

    const statusEl = document.getElementById("track-status");
    const etaEl = document.getElementById("eta");
    const etaLine = document.getElementById("eta-line");
    const rider = document.getElementById("rider");
    const route = document.getElementById("route-done");
    const routeLength = route.getTotalLength();

    // The red route line is one long dash; sliding its offset "draws" it
    route.style.strokeDasharray = routeLength;
    route.style.strokeDashoffset = routeLength;

    let shownStage = -1;
    let shownMinutes = null;

    function clockTime(secondsAfterOrder) {
        // Show times as if the real delivery took totalMinutes
        const realMs = order.placedAt + (secondsAfterOrder / DEMO_SECONDS) * totalMinutes * 60000;
        return new Date(realMs).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
    }

    function update() {
        const elapsed = Math.min((Date.now() - order.placedAt) / 1000, DEMO_SECONDS);

        // Which stage are we in? (the last one whose start time has passed)
        let stageIndex = 0;
        STAGES.forEach(function (stage, index) {
            if (elapsed >= stage.at) stageIndex = index;
        });

        if (stageIndex !== shownStage) {
            shownStage = stageIndex;
            statusEl.textContent = STAGES[stageIndex].title;
            if (!reduceMotion.matches) {
                statusEl.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
                    { duration: 350, easing: EASE_OUT });
            }

            stagesEl.querySelectorAll(".stage").forEach(function (li, index) {
                li.classList.toggle("is-done", index < stageIndex || (index === stageIndex && index === STAGES.length - 1));
                li.classList.toggle("is-current", index === stageIndex && index !== STAGES.length - 1);
                li.querySelector(".stage-time").textContent = index <= stageIndex ? clockTime(STAGES[index].at) : "";
            });

            if (stageIndex === STAGES.length - 1) onDelivered();
        }

        // Minutes left
        const minutesLeft = Math.ceil(totalMinutes * (1 - elapsed / DEMO_SECONDS));
        if (minutesLeft !== shownMinutes) {
            shownMinutes = minutesLeft;
            etaEl.textContent = minutesLeft;
            etaLine.hidden = minutesLeft <= 0;
        }

        // Rider: waits at the restaurant, then rides along the route
        const rideProgress = Math.max(0, Math.min(1, (elapsed - PICKUP_AT) / (DEMO_SECONDS - PICKUP_AT)));
        const point = route.getPointAtLength(routeLength * rideProgress);
        rider.setAttribute("transform", `translate(${point.x} ${point.y})`);
        route.style.strokeDashoffset = routeLength * (1 - rideProgress);

        if (elapsed < DEMO_SECONDS) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);

    // Demo helper for presentations: pretend the order was placed 15 seconds earlier
    document.getElementById("skip-btn").addEventListener("click", function () {
        order.placedAt -= 15000;
        saveOrder(order);
        if (shownStage !== STAGES.length - 1) requestAnimationFrame(update);
    });

    // Confetti once, right after ordering
    if (!order.celebrated) {
        order.celebrated = true;
        saveOrder(order);
        launchConfetti();
    }
}


// ----- After delivery: rating and "order again" -----
function onDelivered() {
    document.getElementById("rate-panel").hidden = false;
    document.querySelector(".demo-line").hidden = true;

    const starsEl = document.getElementById("stars");
    starsEl.innerHTML = [1, 2, 3, 4, 5].map(function (n) {
        return `<button class="star" data-value="${n}" role="radio" aria-checked="${order.rating === n}" aria-label="${n} star${n > 1 ? "s" : ""}">${STAR_ICON}</button>`;
    }).join("");

    function paint(upTo) {
        starsEl.querySelectorAll(".star").forEach(function (star) {
            star.classList.toggle("is-on", Number(star.dataset.value) <= upTo);
        });
    }
    paint(order.rating || 0);

    // Hovering previews the rating; leaving shows the saved one again
    starsEl.addEventListener("pointerover", function (event) {
        const star = event.target.closest(".star");
        if (star && event.pointerType === "mouse") paint(Number(star.dataset.value));
    });
    starsEl.addEventListener("pointerleave", function () { paint(order.rating || 0); });

    starsEl.addEventListener("click", function (event) {
        const star = event.target.closest(".star");
        if (!star) return;
        order.rating = Number(star.dataset.value);
        saveOrder(order);
        paint(order.rating);
        starsEl.querySelectorAll(".star").forEach(function (s) {
            s.setAttribute("aria-checked", Number(s.dataset.value) === order.rating);
        });
        if (!reduceMotion.matches) {
            star.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }],
                { duration: 300, easing: EASE_OUT });
        }
        showToast(`Thanks! You rated this order ${order.rating} out of 5.`);
    });

    // Put the same dishes back in the cart
    document.getElementById("reorder-btn").addEventListener("click", function () {
        const items = {};
        order.lines.forEach(function (line) {
            if (line.id && getDish(line.id)) items[line.id] = line.qty;
        });
        saveCart({ restaurantId: order.restaurantId, items: items });
        window.location.href = "cart.html";
    });
}


// ----- Confetti -----
// Small coloured rectangles thrown up from the middle, falling with gravity.
function launchConfetti() {
    if (reduceMotion.matches) return;
    const canvas = document.getElementById("confetti");
    const ctx = canvas.getContext("2d");
    const colours = ["#F5B700", "#C62F1E", "#2F6B3B", "#2B1B17", "#FFF3CC"];
    const scale = window.devicePixelRatio || 1;

    canvas.width = window.innerWidth * scale;
    canvas.height = window.innerHeight * scale;
    ctx.scale(scale, scale);

    const pieces = [];
    for (let i = 0; i < 140; i++) {
        pieces.push({
            x: window.innerWidth / 2,
            y: window.innerHeight * 0.35,
            vx: (Math.random() - 0.5) * 16,       // sideways speed
            vy: -Math.random() * 14 - 4,           // upward speed
            size: Math.random() * 8 + 5,
            angle: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 0.3,
            colour: colours[i % colours.length]
        });
    }

    const start = performance.now();

    function frame(now) {
        const t = now - start;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = Math.max(0, 1 - t / 2200);   // fade out near the end

        pieces.forEach(function (p) {
            p.vy += 0.35;          // gravity
            p.vx *= 0.99;          // air resistance
            p.x += p.vx;
            p.y += p.vy;
            p.angle += p.spin;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle);
            ctx.fillStyle = p.colour;
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
            ctx.restore();
        });

        if (t < 2200) requestAnimationFrame(frame);
        else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(frame);
}
