// ===== sheet.js - a panel that slides up from the bottom =====
// You can close it with the X, the Escape key, by tapping outside,
// or by dragging it down. While your finger is down the panel follows it exactly;
// when you let go it either closes (dragged far or flicked fast) or springs back.

function makeSheet(sheet, overlay) {
    let lastFocused = null;
    let startY = 0;
    let startTime = 0;
    let dragY = 0;
    let isDragging = false;

    function open() {
        lastFocused = document.activeElement;
        sheet.classList.add("is-open");
        overlay.classList.add("is-open");
        document.body.classList.add("no-scroll");
        sheet.setAttribute("aria-hidden", "false");
        const closeButton = sheet.querySelector("[data-close]");
        if (closeButton) closeButton.focus({ preventScroll: true });
    }

    function close() {
        // Clear any drag position so the CSS transition takes it from here
        sheet.style.transform = "";
        sheet.style.transition = "";
        overlay.style.opacity = "";
        overlay.style.transition = "";
        sheet.classList.remove("is-open");
        overlay.classList.remove("is-open");
        document.body.classList.remove("no-scroll");
        sheet.setAttribute("aria-hidden", "true");
        if (lastFocused) lastFocused.focus({ preventScroll: true });
    }

    overlay.addEventListener("click", close);

    sheet.addEventListener("click", function (event) {
        if (event.target.closest("[data-close]")) close();
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && sheet.classList.contains("is-open")) close();
    });

    // ----- Drag to close -----
    sheet.addEventListener("pointerdown", function (event) {
        // Don't start a drag from a button (pressing "Add" should just add)
        if (event.target.closest("button, a, input")) return;
        isDragging = true;
        startY = event.clientY;
        startTime = performance.now();
        dragY = 0;
        sheet.setPointerCapture(event.pointerId);
        sheet.style.transition = "none";     // no easing while the finger is down
        overlay.style.transition = "none";
    });

    sheet.addEventListener("pointermove", function (event) {
        if (!isDragging) return;
        const distance = event.clientY - startY;

        // Dragging down moves 1:1. Dragging up gets heavier the further you go (rubber band).
        dragY = distance > 0 ? distance : -Math.sqrt(-distance) * 2;

        sheet.style.transform = `translateY(${dragY}px)`;
        // The dark overlay fades out as the panel goes down - both follow the same number
        const progress = Math.max(0, dragY) / sheet.offsetHeight;
        overlay.style.opacity = 1 - progress;
    });

    function endDrag() {
        if (!isDragging) return;
        isDragging = false;

        const elapsed = performance.now() - startTime;
        const velocity = dragY / Math.max(elapsed, 1);          // pixels per millisecond
        const farEnough = dragY > sheet.offsetHeight * 0.35;
        const flickedDown = velocity > 0.5 && dragY > 10;

        if (farEnough || flickedDown) {
            close();
        } else {
            // Not far enough: snap back up quickly
            sheet.style.transition = "";
            overlay.style.transition = "";
            sheet.style.transform = "";
            overlay.style.opacity = "";
        }
    }

    sheet.addEventListener("pointerup", endDrag);
    sheet.addEventListener("pointercancel", endDrag);

    return { open: open, close: close };
}
