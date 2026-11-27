// ===== store.js - the cart, the chosen area and the last order =====
// Everything is saved in localStorage, so it survives page changes and refreshes.
// localStorage can only store text, so we turn objects into text with JSON.stringify
// and back into objects with JSON.parse.

const CART_KEY = "cravecart-cart";
const AREA_KEY = "cravecart-area";
const ORDER_KEY = "cravecart-order";
const ADDRESS_KEY = "cravecart-address";

// Read something from localStorage safely (it can fail in private windows)
function readStorage(key, fallback) {
    try {
        const text = localStorage.getItem(key);
        return text ? JSON.parse(text) : fallback;
    } catch (error) {
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        // Storage is blocked - the site still works, it just won't remember
    }
}

// ----- Cart -----
// The cart looks like: { restaurantId: "dosa-junction", items: { "dj-1": 2, "dj-5": 1 } }
// items maps each dish id to how many of it you ordered.

function getCart() {
    return readStorage(CART_KEY, { restaurantId: null, items: {} });
}

function saveCart(cart) {
    writeStorage(CART_KEY, cart);
    // Tell every part of the page that the cart changed, so they can update themselves
    document.dispatchEvent(new CustomEvent("cart:change", { detail: cart }));
}

// How many of one dish are in the cart
function getQty(dishId) {
    return getCart().items[dishId] || 0;
}

// Set the quantity of a dish. Quantity 0 removes it.
function setQty(dishId, qty) {
    const found = getDish(dishId);
    if (!found) return;

    let cart = getCart();

    // Real apps only allow one restaurant per order - a new restaurant starts a new cart
    if (cart.restaurantId !== found.restaurant.id) {
        cart = { restaurantId: found.restaurant.id, items: {} };
    }

    if (qty > 0) {
        cart.items[dishId] = qty;
    } else {
        delete cart.items[dishId];
    }

    if (Object.keys(cart.items).length === 0) {
        cart.restaurantId = null;
    }
    saveCart(cart);
}

// True if adding this dish would replace a cart from a different restaurant
function isDifferentRestaurant(dishId) {
    const cart = getCart();
    const found = getDish(dishId);
    return cart.restaurantId !== null && found && cart.restaurantId !== found.restaurant.id;
}

function clearCart() {
    saveCart({ restaurantId: null, items: {} });
}

// A list of { dish, qty } for everything in the cart
function getCartLines() {
    const cart = getCart();
    return Object.keys(cart.items).map(function (dishId) {
        return { dish: getDish(dishId).dish, qty: cart.items[dishId] };
    });
}

// Total number of items, e.g. 2 dosas + 1 coffee = 3
function getCartCount() {
    return getCartLines().reduce(function (sum, line) { return sum + line.qty; }, 0);
}

// Total price of the items (before fees and discounts)
function getItemTotal() {
    return getCartLines().reduce(function (sum, line) { return sum + line.dish.price * line.qty; }, 0);
}

// ----- Delivery area -----
function getArea() {
    return readStorage(AREA_KEY, AREAS[0]);
}

function saveArea(area) {
    writeStorage(AREA_KEY, area);
}

// ----- Saved address (so the checkout form is filled in next time) -----
function getSavedAddress() {
    return readStorage(ADDRESS_KEY, null);
}

function saveAddress(address) {
    writeStorage(ADDRESS_KEY, address);
}

// ----- Coupon picked on the Home page (the cart applies it automatically) -----
const COUPON_KEY = "cravecart-coupon";

function getSavedCoupon() {
    return readStorage(COUPON_KEY, null);
}

function saveCoupon(code) {
    writeStorage(COUPON_KEY, code);
}

// ----- Last order (read by the tracking page) -----
function getOrder() {
    return readStorage(ORDER_KEY, null);
}

function saveOrder(order) {
    writeStorage(ORDER_KEY, order);
}
