// ===== carousel.js - horizontal rows you can swipe, drag or move with arrows =====
// On phones the browser already lets you swipe a scrolling row.
// This file adds: arrow buttons, and click-and-drag with the mouse (with momentum).

function makeCarousel(track, prevButton, nextButton) {

    // ----- Arrow buttons -----
    function scrollAmount() {
        return track.clientWidth * 0.8;   // move by 80% of the visible width
    }

    function updateArrows() {
        if (!prevButton) return;
        const atStart = track.scrollLeft <= 2;
        const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
        prevButton.disabled = atStart;
        nextButton.disabled = atEnd;
    }

    if (prevButton) {
        prevButton.addEventListener("click", function () {
            track.scrollBy({ left: -scrollAmount(), behavior: reduceMotion.matches ? "auto" : "smooth" });
        });
        nextButton.addEventListener("click", function () {
            track.scrollBy({ left: scrollAmount(), behavior: reduceMotion.matches ? "auto" : "smooth" });
        });
    }

    track.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    updateArrows();

    // ----- Drag with the mouse -----
    let isPointerDown = false;
    let hasDragged = false;
    let startX = 0;
    let startScroll = 0;
    let lastX = 0;
    let lastTime = 0;
    let velocity = 0;          // pixels per millisecond
    let glideFrame = null;

    track.addEventListener("pointerdown", function (event) {
        // Touch screens already scroll natively, so only handle the mouse
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        cancelAnimationFrame(glideFrame);
        isPointerDown = true;
        hasDragged = false;
        startX = lastX = event.clientX;
        startScroll = track.scrollLeft;
        lastTime = performance.now();
        velocity = 0;
    });

    track.addEventListener("pointermove", function (event) {
        if (!isPointerDown) return;
        const distance = event.clientX - startX;

        // Only count it as a drag after 5px, so normal clicks still work
        if (!hasDragged && Math.abs(distance) > 5) {
            hasDragged = true;
            track.setPointerCapture(event.pointerId);   // keep dragging even if the mouse leaves the row
            track.classList.add("is-dragging");          // turns off snapping while we drag
        }
        if (!hasDragged) return;

        // While dragging, the row follows the mouse exactly (1:1)
        track.scrollLeft = startScroll - distance;

        const now = performance.now();
        velocity = (event.clientX - lastX) / Math.max(now - lastTime, 1);
        lastX = event.clientX;
        lastTime = now;
    });

    function endDrag() {
        if (!isPointerDown) return;
        isPointerDown = false;
        if (!hasDragged) return;

        // Let go: keep gliding at the speed you threw it, slowing down each frame
        let speed = -velocity * 16;   // pixels per frame (~16ms per frame)
        if (reduceMotion.matches) speed = 0;

        function glide() {
            speed *= 0.92;            // friction
            track.scrollLeft += speed;
            if (Math.abs(speed) > 0.5) {
                glideFrame = requestAnimationFrame(glide);
            } else {
                track.classList.remove("is-dragging");   // snapping comes back and settles the row
            }
        }
        glide();
    }

    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);

    // A drag should not also count as a click on a card
    track.addEventListener("click", function (event) {
        if (hasDragged) {
            event.preventDefault();
            event.stopPropagation();
            hasDragged = false;
        }
    }, true);

    // Stop the browser's own "drag the image" ghost
    track.addEventListener("dragstart", function (event) {
        event.preventDefault();
    });

    return { update: updateArrows };
}
