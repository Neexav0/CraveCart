# CraveCart 🍛

A late-night food delivery website for Delhi, built with plain HTML, CSS and JavaScript. Browse restaurants, build a cart, check out and follow your order on a live map.

> Web development capstone project. This is a front-end demo: there is no backend, and no real orders or payments are made.

## Features

**Home**
- Live search suggestions for dishes and restaurants, with keyboard support
- Filters (fast delivery, rating, pure veg, offers, budget) and sorting
- Swipeable dish and restaurant rows, and auto-sliding offers
- Animated hero: dishes fly into a spinning thali, with drifting embers
- Ongoing order panel with live status

**Restaurant**
- Menu tabs that follow your scroll position
- Menu search, veg-only switch and bestseller filter
- ADD button that turns into a quantity counter, with a fly-to-cart animation
- Dish details panel you can drag down to close

**Cart and checkout**
- Swipe an item left to remove it
- Coupon codes, delivery tips and an animated bill
- Address form with validation
- Press and hold to place the order

**Order tracking**
- Animated map with a moving rider
- Order stages, countdown, rating and reorder

**Everywhere**
- Responsive layout for phones, tablets and desktops
- Cart, address and last order saved with localStorage
- Keyboard support, screen reader labels and reduced-motion support

## Built with

- HTML5
- CSS3 (Grid, Flexbox, custom properties, keyframes)
- JavaScript (no frameworks or libraries)
- [Google Fonts](https://fonts.google.com): Rozha One and Hind

## Getting started

1. Download or clone this repository.
2. Open `index.html` in your browser.

You need an internet connection for the photos and fonts. There is nothing to install.

**Coupons to try**

| Code | Offer |
|---|---|
| `CRAVE50` | 50% off up to ₹100 on orders above ₹199 |
| `FREEDEL` | Free delivery on orders above ₹149 |
| `WELCOME100` | Flat ₹100 off on orders above ₹399 |

## Project structure

```
CraveCart/
├── index.html          Home
├── restaurant.html     Restaurant menu (one page for all restaurants)
├── cart.html           Cart and checkout
├── track.html          Order tracking
├── credits.html        Photo credits
├── css/
│   ├── style.css       Shared styles
│   ├── home.css
│   ├── restaurant.css
│   ├── cart.css
│   └── track.css
└── js/
    ├── photos.js       Photo links and credits
    ├── data.js         Restaurants, menus and coupons
    ├── store.js        Saving the cart and orders
    ├── main.js         Code shared by every page
    ├── carousel.js     Swipeable rows
    ├── sheet.js        Slide-up panel
    ├── home.js
    ├── restaurant.js
    ├── cart.js
    └── track.js
```

## Known limits

- All data is stored in the browser, so there are no accounts or real payments.
- Choosing a delivery area does not change which restaurants are listed.
- The delivery is simulated and takes 90 seconds.

## Credits

- Food photos are from [Wikimedia Commons](https://commons.wikimedia.org) under free licences. Every photographer is listed in `credits.html`.
- The restaurants are fictional.
- Built with help from AI (Claude).
