// ===== data.js - all the restaurants, menus, offers and areas =====
// In a real app this would come from a server. Here it is a big JavaScript object,
// so every page can read it. Photos are looked up by name in PHOTOS (photos.js).

// Delivery areas for the location picker
const AREAS = ["Connaught Place", "Karol Bagh", "Hauz Khas", "Saket", "Lajpat Nagar", "Rajouri Garden"];

// "What's on your mind?" - each circle searches for its keyword
const CRAVINGS = [
    { name: "Biryani", photo: "biryani", keyword: "biryani" },
    { name: "Pizza", photo: "margherita", keyword: "pizza" },
    { name: "Burger", photo: "burger", keyword: "burger" },
    { name: "Dosa", photo: "masala-dosa", keyword: "dosa" },
    { name: "Momos", photo: "momo", keyword: "momos" },
    { name: "Chole Bhature", photo: "chole-bhature", keyword: "chole" },
    { name: "Pav Bhaji", photo: "pav-bhaji", keyword: "pav bhaji" },
    { name: "Samosa", photo: "samosa", keyword: "samosa" },
    { name: "Rolls", photo: "kathi-roll", keyword: "roll" },
    { name: "Noodles", photo: "noodles", keyword: "noodles" },
    { name: "Paneer", photo: "paneer-tikka", keyword: "paneer" },
    { name: "Sweets", photo: "gulab-jamun", keyword: "sweets" },
    { name: "Kebabs", photo: "seekh-kebab", keyword: "kebab" },
    { name: "Idli", photo: "idli", keyword: "idli" },
    { name: "Pasta", photo: "pasta", keyword: "pasta" },
    { name: "Lassi", photo: "lassi", keyword: "lassi" }
];

// Coupon codes. type "percent" = % off up to a limit, "flat" = fixed amount off, "delivery" = free delivery
const COUPONS = {
    CRAVE50: { type: "percent", value: 50, maxOff: 100, minOrder: 199, text: "50% off up to ₹100 on orders above ₹199" },
    FREEDEL: { type: "delivery", value: 0, maxOff: 0, minOrder: 149, text: "Free delivery on orders above ₹149" },
    WELCOME100: { type: "flat", value: 100, maxOff: 100, minOrder: 399, text: "Flat ₹100 off on orders above ₹399" }
};

// Banners in the offers carousel on the Home page
const OFFERS = [
    { code: "CRAVE50", title: "50% off your first craving", text: "Up to ₹100 off on orders above ₹199", photo: "biryani", color: "chilli" },
    { code: "FREEDEL", title: "Free delivery, no catch", text: "On every order above ₹149", photo: "masala-dosa", color: "leaf" },
    { code: "WELCOME100", title: "Flat ₹100 off big orders", text: "On orders above ₹399", photo: "pepperoni", color: "ink" }
];

const RESTAURANTS = [
    {
        id: "purani-dilli",
        name: "Purani Dilli Rasoi",
        cuisines: ["North Indian", "Mughlai", "Biryani"],
        area: "Chandni Chowk",
        rating: 4.5, ratings: "12K+",
        time: 35, costForTwo: 600, distance: 4.2,
        pureVeg: false,
        offer: "50% off up to ₹100",
        photo: "butter-chicken",
        menu: [
            { section: "Starters", items: [
                { id: "pd-1", name: "Chicken Tikka", price: 299, veg: false, bestseller: true, photo: "chicken-tikka", desc: "Boneless chicken marinated in yoghurt and spices, roasted in a clay oven." },
                { id: "pd-2", name: "Paneer Tikka", price: 249, veg: true, photo: "paneer-tikka", desc: "Smoky grilled paneer cubes with peppers and onion, served with mint chutney." },
                { id: "pd-3", name: "Seekh Kebab", price: 329, veg: false, photo: "seekh-kebab", desc: "Minced mutton kebabs with fresh herbs, grilled on skewers." },
                { id: "pd-4", name: "Tandoori Chicken (Half)", price: 399, veg: false, photo: "tandoori-chicken", desc: "The Delhi classic: bone-in chicken, red masala, charred edges." }
            ]},
            { section: "Main Course", items: [
                { id: "pd-5", name: "Butter Chicken", price: 349, veg: false, bestseller: true, photo: "butter-chicken", desc: "Tandoori chicken in a rich tomato, butter and cream gravy." },
                { id: "pd-6", name: "Paneer Makhani", price: 299, veg: true, bestseller: true, photo: "paneer-makhani", desc: "Soft paneer in the same velvety makhani gravy. Mildly sweet." },
                { id: "pd-7", name: "Dal Makhani", price: 249, veg: true, photo: "dal-makhani", desc: "Black lentils slow-cooked overnight with butter and cream." },
                { id: "pd-8", name: "Rajma Chawal", price: 199, veg: true, photo: "rajma", desc: "Punjabi kidney bean curry with steamed basmati rice." }
            ]},
            { section: "Biryani & Breads", items: [
                { id: "pd-9", name: "Chicken Dum Biryani", price: 329, veg: false, bestseller: true, photo: "biryani", desc: "Layers of basmati rice and spiced chicken, sealed and slow-cooked." },
                { id: "pd-10", name: "Butter Naan", price: 59, veg: true, photo: "naan", desc: "Soft tandoor bread brushed with butter." }
            ]},
            { section: "Desserts", items: [
                { id: "pd-11", name: "Gulab Jamun (2 pcs)", price: 99, veg: true, photo: "gulab-jamun", desc: "Warm milk dumplings soaked in rose-cardamom syrup." }
            ]}
        ]
    },
    {
        id: "dosa-junction",
        name: "Dosa Junction",
        cuisines: ["South Indian", "Dosa", "Idli"],
        area: "Karol Bagh",
        rating: 4.6, ratings: "8K+",
        time: 25, costForTwo: 300, distance: 2.1,
        pureVeg: true,
        offer: "Free delivery",
        photo: "masala-dosa",
        menu: [
            { section: "Dosas & Uttapam", items: [
                { id: "dj-1", name: "Masala Dosa", price: 149, veg: true, bestseller: true, photo: "masala-dosa", desc: "Crispy rice crepe filled with spiced potato, with sambar and two chutneys." },
                { id: "dj-2", name: "Mini Uttapam (4 pcs)", price: 139, veg: true, photo: "uttapam", desc: "Thick little rice pancakes topped with onion, tomato and chilli." }
            ]},
            { section: "Idli & Vada", items: [
                { id: "dj-3", name: "Idli Sambar", price: 99, veg: true, bestseller: true, photo: "idli", desc: "Three steamed rice cakes with hot sambar and coconut chutney." },
                { id: "dj-4", name: "Medu Vada", price: 109, veg: true, photo: "medu-vada", desc: "Crunchy lentil doughnuts, soft inside. Best dunked in sambar." }
            ]},
            { section: "Beverages", items: [
                { id: "dj-5", name: "Filter Coffee", price: 59, veg: true, bestseller: true, photo: "filter-coffee", desc: "Strong South Indian coffee with frothy milk, poured the traditional way." }
            ]}
        ]
    },
    {
        id: "slice-theory",
        name: "Slice Theory",
        cuisines: ["Pizza", "Italian", "Pasta"],
        area: "Hauz Khas",
        rating: 4.3, ratings: "5K+",
        time: 30, costForTwo: 500, distance: 3.4,
        pureVeg: false,
        offer: "Flat ₹100 off",
        photo: "pepperoni",
        menu: [
            { section: "Pizzas", items: [
                { id: "st-1", name: "Margherita Pizza", price: 299, veg: true, bestseller: true, photo: "margherita", desc: "Tomato sauce, fresh mozzarella and basil on a wood-fired base." },
                { id: "st-2", name: "Farmhouse Veg Pizza", price: 349, veg: true, photo: "pizza", desc: "Onion, capsicum, mushroom, sweet corn and olives." },
                { id: "st-3", name: "Pepperoni Pizza", price: 449, veg: false, bestseller: true, photo: "pepperoni", desc: "Loaded with spicy pepperoni and extra cheese." }
            ]},
            { section: "Sides & Pasta", items: [
                { id: "st-4", name: "Cheesy Garlic Bread", price: 149, veg: true, photo: "garlic-bread", desc: "Toasted bread with garlic butter, herbs and melted cheese." },
                { id: "st-5", name: "Penne alla Vodka", price: 279, veg: true, photo: "pasta", desc: "Penne in a creamy pink tomato sauce with parmesan." }
            ]},
            { section: "Desserts", items: [
                { id: "st-6", name: "Tiramisu", price: 229, veg: true, photo: "tiramisu", desc: "Coffee-soaked sponge layered with mascarpone cream and cocoa." }
            ]}
        ]
    },
    {
        id: "stack-smash",
        name: "Stack & Smash",
        cuisines: ["Burger", "American", "Fast Food"],
        area: "Saket",
        rating: 4.2, ratings: "6K+",
        time: 28, costForTwo: 400, distance: 3.0,
        pureVeg: false,
        offer: "Buy 1 get 1 on shakes",
        photo: "burger",
        menu: [
            { section: "Burgers", items: [
                { id: "ss-1", name: "Classic Chicken Burger", price: 199, veg: false, bestseller: true, photo: "burger", desc: "Crispy fried chicken, lettuce, cheese and our house sauce." },
                { id: "ss-2", name: "Smash Veg Burger", price: 169, veg: true, photo: "burger", desc: "Spiced potato and pea patty, smashed thin and grilled crisp." }
            ]},
            { section: "Sides", items: [
                { id: "ss-3", name: "Hot Chicken Wings (6 pcs)", price: 279, veg: false, bestseller: true, photo: "chicken-wings", desc: "Wings tossed in hot sauce, with a cooling dip." },
                { id: "ss-4", name: "Peri Peri Fries", price: 129, veg: true, photo: "fries", desc: "Golden fries dusted with peri peri spice." },
                { id: "ss-5", name: "Onion Rings", price: 139, veg: true, photo: "onion-rings", desc: "Thick-cut onion rings in a crunchy batter." }
            ]},
            { section: "Shakes", items: [
                { id: "ss-6", name: "Strawberry Shake", price: 159, veg: true, photo: "milkshake", desc: "Thick strawberry milkshake made with real fruit." }
            ]}
        ]
    },
    {
        id: "chaat-chowk",
        name: "Chandni Chaat Chowk",
        cuisines: ["Street Food", "Chaat", "Snacks"],
        area: "Lajpat Nagar",
        rating: 4.4, ratings: "15K+",
        time: 22, costForTwo: 250, distance: 1.6,
        pureVeg: true,
        offer: "20% off up to ₹50",
        photo: "pani-puri",
        menu: [
            { section: "Chaat", items: [
                { id: "cc-1", name: "Pani Puri (8 pcs)", price: 79, veg: true, bestseller: true, photo: "pani-puri", desc: "Crisp puris with spicy mint water, potato and chickpeas." },
                { id: "cc-2", name: "Aloo Tikki Chaat", price: 89, veg: true, photo: "aloo-tikki", desc: "Crispy potato patties topped with curd, chutneys and sev." },
                { id: "cc-3", name: "Samosa (2 pcs)", price: 49, veg: true, photo: "samosa", desc: "Flaky pastry stuffed with spiced potato and peas." }
            ]},
            { section: "Meals", items: [
                { id: "cc-4", name: "Pav Bhaji", price: 149, veg: true, bestseller: true, photo: "pav-bhaji", desc: "Buttery mashed vegetable curry with toasted pav buns." },
                { id: "cc-5", name: "Chole Bhature", price: 169, veg: true, bestseller: true, photo: "chole-bhature", desc: "Spicy chickpea curry with two big fluffy fried breads." },
                { id: "cc-6", name: "Vada Pav", price: 59, veg: true, photo: "vada-pav", desc: "Mumbai's favourite: potato fritter in a soft bun with chutneys." }
            ]},
            { section: "Sweets & Drinks", items: [
                { id: "cc-7", name: "Jalebi (250 g)", price: 79, veg: true, photo: "jalebi", desc: "Hot, crispy spirals soaked in saffron syrup." },
                { id: "cc-8", name: "Sweet Lassi", price: 79, veg: true, photo: "lassi", desc: "Chilled, thick yoghurt drink." },
                { id: "cc-9", name: "Masala Chai", price: 39, veg: true, photo: "chai", desc: "Ginger and cardamom tea served in a clay cup." }
            ]}
        ]
    },
    {
        id: "momo-mantra",
        name: "Momo Mantra",
        cuisines: ["Chinese", "Tibetan", "Momos", "Noodles"],
        area: "Rajouri Garden",
        rating: 4.1, ratings: "4K+",
        time: 32, costForTwo: 350, distance: 4.8,
        pureVeg: false,
        offer: "50% off up to ₹100",
        photo: "momo",
        menu: [
            { section: "Momos", items: [
                { id: "mm-1", name: "Veg Steamed Momos", price: 129, veg: true, bestseller: true, photo: "momo", desc: "Eight dumplings stuffed with cabbage and carrot, with fiery red chutney." },
                { id: "mm-2", name: "Chicken Steamed Momos", price: 149, veg: false, bestseller: true, photo: "momo", desc: "Juicy minced chicken dumplings, steamed fresh to order." }
            ]},
            { section: "Noodles & Rice", items: [
                { id: "mm-3", name: "Veg Hakka Noodles", price: 169, veg: true, photo: "noodles", desc: "Wok-tossed noodles with crunchy vegetables and soy." },
                { id: "mm-4", name: "Veg Fried Rice", price: 159, veg: true, photo: "fried-rice", desc: "Fluffy rice stir-fried with vegetables and spring onion." }
            ]},
            { section: "Starters", items: [
                { id: "mm-5", name: "Gobi Manchurian", price: 179, veg: true, photo: "manchurian", desc: "Crispy cauliflower in a tangy, garlicky Manchurian sauce." },
                { id: "mm-6", name: "Chilli Chicken", price: 229, veg: false, photo: "chilli-chicken", desc: "Fried chicken tossed with green chillies, peppers and soy." },
                { id: "mm-7", name: "Veg Spring Rolls", price: 139, veg: true, photo: "spring-roll", desc: "Crisp rolls with a shredded vegetable filling." }
            ]}
        ]
    },
    {
        id: "mishti-co",
        name: "Mishti & Co.",
        cuisines: ["Desserts", "Sweets", "Ice Cream"],
        area: "Connaught Place",
        rating: 4.7, ratings: "9K+",
        time: 20, costForTwo: 200, distance: 1.2,
        pureVeg: true,
        offer: "Free delivery",
        photo: "ras-malai",
        menu: [
            { section: "Indian Sweets", items: [
                { id: "mc-1", name: "Ras Malai (2 pcs)", price: 129, veg: true, bestseller: true, photo: "ras-malai", desc: "Soft cheese patties in chilled saffron milk with pistachio." },
                { id: "mc-2", name: "Rasgulla (2 pcs)", price: 89, veg: true, photo: "rasgulla", desc: "Spongy Bengali cheese balls in light syrup." },
                { id: "mc-3", name: "Gulab Jamun (2 pcs)", price: 99, veg: true, photo: "gulab-jamun", desc: "Served warm, the way it should be." },
                { id: "mc-4", name: "Matka Kulfi", price: 99, veg: true, bestseller: true, photo: "kulfi", desc: "Dense malai kulfi set in a clay pot." }
            ]},
            { section: "Bakes & Sundaes", items: [
                { id: "mc-5", name: "Fudgy Brownie", price: 149, veg: true, photo: "brownie", desc: "Dark chocolate brownie with a gooey centre." },
                { id: "mc-6", name: "Strawberry Sundae", price: 179, veg: true, photo: "sundae", desc: "Vanilla ice cream, strawberry sauce and whipped cream." }
            ]}
        ]
    },
    {
        id: "rollin-kolkata",
        name: "Rollin' Kolkata",
        cuisines: ["Rolls", "Wraps", "Shawarma"],
        area: "Connaught Place",
        rating: 4.0, ratings: "3K+",
        time: 26, costForTwo: 300, distance: 2.6,
        pureVeg: false,
        offer: "",
        photo: "kathi-roll",
        menu: [
            { section: "Kathi Rolls", items: [
                { id: "rk-1", name: "Chicken Kathi Roll", price: 159, veg: false, bestseller: true, photo: "kathi-roll", desc: "Flaky paratha wrapped around spiced chicken, onion and egg." },
                { id: "rk-2", name: "Paneer Kathi Roll", price: 149, veg: true, photo: "kathi-roll", desc: "Paneer tikka with onion and green chutney in a paratha." }
            ]},
            { section: "Wraps", items: [
                { id: "rk-3", name: "Chicken Shawarma", price: 179, veg: false, bestseller: true, photo: "shawarma", desc: "Slow-roasted chicken, garlic sauce and pickles in pita." },
                { id: "rk-4", name: "Falafel Wrap", price: 159, veg: true, photo: "falafel", desc: "Crunchy chickpea falafel with hummus and salad." }
            ]}
        ]
    },
    {
        id: "thali-ghar",
        name: "Thali Ghar",
        cuisines: ["North Indian", "Thali", "Home Style"],
        area: "Saket",
        rating: 4.4, ratings: "7K+",
        time: 30, costForTwo: 350, distance: 3.8,
        pureVeg: true,
        offer: "20% off up to ₹50",
        photo: "thali",
        menu: [
            { section: "Thalis", items: [
                { id: "tg-1", name: "Deluxe Veg Thali", price: 249, veg: true, bestseller: true, photo: "thali", desc: "Two sabzis, dal, rice, three rotis, salad and a sweet." },
                { id: "tg-2", name: "Rajma Chawal Bowl", price: 179, veg: true, photo: "rajma", desc: "Comfort food: rajma, jeera rice and pickle." }
            ]},
            { section: "Add-ons", items: [
                { id: "tg-3", name: "Dal Makhani (Half)", price: 149, veg: true, photo: "dal-makhani", desc: "A half portion of our creamy dal." },
                { id: "tg-4", name: "Salted Lassi", price: 69, veg: true, photo: "lassi", desc: "Cool, salted lassi with roasted cumin." }
            ]}
        ]
    }
];

// Find one restaurant by its id, e.g. getRestaurant("dosa-junction")
function getRestaurant(id) {
    return RESTAURANTS.find(function (r) { return r.id === id; });
}

// Find one dish (and its restaurant) by the dish id, e.g. getDish("pd-5")
function getDish(dishId) {
    for (const restaurant of RESTAURANTS) {
        for (const section of restaurant.menu) {
            const dish = section.items.find(function (item) { return item.id === dishId; });
            if (dish) return { dish: dish, restaurant: restaurant };
        }
    }
    return null;
}

// Every dish of a restaurant in one flat list
function allDishes(restaurant) {
    return restaurant.menu.flatMap(function (section) { return section.items; });
}
