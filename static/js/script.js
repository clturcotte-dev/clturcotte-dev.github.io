const hamburger = document.getElementById("hamburger");
const navLinks = document.getElementById("nav-links");

if (hamburger && navLinks) {
    hamburger.addEventListener("click", () => {
        navLinks.classList.toggle("active");
        hamburger.setAttribute("aria-expanded", navLinks.classList.contains("active"));
    });
}

const STORAGE_KEY = "tanitiTrip";
const defaults = {
    arrival: "2026-10-14",
    departure: "2026-10-18",
    travelers: 2,
    rooms: 1,
    budget: 2000,
    lodging: "merriton-bay",
    activities: ["beach-day", "food-walk"],
    dining: [],
    transportation: "bicycle"
};

const lodgingCatalog = {
    "merriton-bay": { name: "Merriton Bay Resort", nightly: 240, rating: "4.8/5", location: "Yellow Leaf Bay", amenities: "Breakfast, pool, Wi-Fi, airport transfer" },
    "taniti-city": { name: "Taniti City Hotel", nightly: 155, rating: "4.5/5", location: "Central Taniti City", amenities: "Breakfast, Wi-Fi, parking" },
    "rainforest-bungalow": { name: "Rainforest Garden Bungalow", nightly: 118, rating: "4.7/5", location: "Volcano foothills", amenities: "Kitchen, Wi-Fi, outdoor patio" }
};

const activityCatalog = {
    "beach-day": { name: "Yellow Leaf Beach Day", price: 65, duration: "4 hours", rating: "4.9/5", included: "Snorkeling gear, lunch, shuttle" },
    "volcano-tour": { name: "Volcano & Rainforest Tour", price: 95, duration: "Full day", rating: "4.8/5", included: "Guide, lunch, park transfers" },
    "food-walk": { name: "Harbor Food & Culture Walk", price: 48, duration: "3 hours", rating: "4.7/5", included: "Food tastings, guide, market entry" }
};

const diningCatalog = {
    "seafood-supper": { name: "Harbor Seafood Supper", price: 42, detail: "Fresh-caught fish, rice, and local sides" },
    "pan-asian-tasting": { name: "Merriton Pan-Asian Tasting", price: 36, detail: "A sampler of island-inspired Asian favorites" },
    "island-home-style": { name: "Taniti Home-Style Plate", price: 28, detail: "A relaxed local meal with seasonal produce" }
};

const transportationCatalog = {
    "rental-car": { name: "Rental vehicle", daily: 75, tripFixed: false, rating: "4.6/5", detail: "Fuel and insurance are additional" },
    "taxi": { name: "Taxi", daily: 100, tripFixed: true, rating: "4.5/5", detail: "Estimated 4 trips at $25 each" },
    "bicycle": { name: "Bicycle rental", daily: 18, tripFixed: false, rating: "4.7/5", detail: "Helmet and lock included" },
    "public-bus": { name: "Public bus", daily: 24, tripFixed: true, rating: "4.4/5", detail: "Estimated 8 rides at $3 each" },
    "own": { name: "Own transportation", daily: 0, tripFixed: true, rating: "", detail: "No booking cost; confirm route and parking" }
};

function loadTrip() {
    let trip = { ...defaults };
    try {
        trip = { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
    } catch (_) {}

    const params = new URLSearchParams(window.location.search);
    params.forEach((value, key) => {
        if (key === "activities") {
            trip.activities = params.getAll("activities");
        } else if (key === "dining") {
            trip.dining = params.getAll("dining");
        } else if (key === "lodging" || key === "transportation") {
            trip[key] = value;
        } else if (key === "budget" || key === "travelers" || key === "rooms") {
            trip[key] = Number(value) || trip[key];
        } else if (key === "arrival-date") {
            trip.arrival = value;
        } else if (key === "departure-date") {
            trip.departure = value;
        }
    });

    if (!trip.activities) trip.activities = [];
    if (!trip.dining) trip.dining = [];
    trip.travelers = Number(trip.travelers) || 2;
    trip.rooms = Number(trip.rooms) || 1;
    trip.budget = Number(trip.budget) || 0;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
    return trip;
}

function tripNights(trip) {
    const start = new Date(trip.arrival + "T00:00:00");
    const end = new Date(trip.departure + "T00:00:00");
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 4;
    return Math.max(1, Math.round((end - start) / 86400000));
}

function estimate(trip) {
    const nights = tripNights(trip);
    const lodging = lodgingCatalog[trip.lodging] || lodgingCatalog["merriton-bay"];
    const lodgingTotal = lodging.nightly * nights * trip.rooms;

    const activityItems = (trip.activities || []).map(key => activityCatalog[key]).filter(Boolean);
    let activityTotal = activityItems.reduce((sum, item) => sum + item.price * trip.travelers, 0);
    if (activityItems.length === 3) activityTotal *= 0.9;

    const diningItems = (trip.dining || []).map(key => diningCatalog[key]).filter(Boolean);
    const diningTotal = diningItems.reduce((sum, item) => sum + item.price * trip.travelers, 0);

    const transport = transportationCatalog[trip.transportation] || transportationCatalog["bicycle"];
    const transportTotal = transport.tripFixed ? transport.daily : transport.daily * nights;
    const cleaningFee = lodgingCatalog["rainforest-bungalow"] === lodging ? 25 : 0;
    const fees = 152 + cleaningFee;
    return {
        nights,
        lodgingTotal,
        activityTotal,
        diningTotal,
        transportTotal,
        fees,
        total: Math.round(lodgingTotal + activityTotal + diningTotal + transportTotal + fees)
    };
}

const trip = loadTrip();
const costs = estimate(trip);

function currency(value) {
    return "$" + Number(value).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

// Preserve selections and calculate live estimates on the booking pages.
const lodgingForm = document.querySelector('form[action="choose-activities.html"]');
if (lodgingForm) {
    lodgingForm.querySelectorAll('input[name="lodging"]').forEach(input => {
        if (input.value === trip.lodging) input.checked = true;
    });
    const updateCardPrices = () => {
        lodgingForm.querySelectorAll('input[name="lodging"]').forEach(input => {
            const lodging = lodgingCatalog[input.value];
            if (!lodging) return;
            const card = input.closest(".card");
            const price = card?.querySelector(".price");
            if (price) {
                const cleaningFee = input.value === "rainforest-bungalow" ? 25 : 0;
                const roomSubtotal = lodging.nightly * costs.nights * trip.rooms;
                const staySubtotal = roomSubtotal + cleaningFee;
                const roomLabel = `${trip.rooms} room${trip.rooms === 1 ? "" : "s"}`;
                price.textContent = `${currency(lodging.nightly)}/night · ${currency(staySubtotal)} for ${roomLabel}, ${costs.nights} nights${cleaningFee ? " (incl. cleaning)" : ""}`;
                const rateDescription = card.querySelector(".lodging-rate-description");
                if (rateDescription) {
                    rateDescription.textContent = `${currency(lodging.nightly)}/night × ${costs.nights} nights × ${roomLabel}`;
                }
                const roomTotal = card.querySelector(".lodging-room-total");
                if (roomTotal) roomTotal.textContent = currency(roomSubtotal);
                const stayTotal = card.querySelector(".lodging-stay-total");
                if (stayTotal) stayTotal.textContent = currency(staySubtotal);
            }
        });
    };
    updateCardPrices();
    lodgingForm.addEventListener("submit", () => {
        const selected = lodgingForm.querySelector('input[name="lodging"]:checked');
        if (selected) trip.lodging = selected.value;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
    });
    const estimateBox = document.createElement("p");
    estimateBox.className = "budget-status";
    estimateBox.id = "live-estimate";
    lodgingForm.append(estimateBox);
    const update = () => {
        const selected = lodgingForm.querySelector('input[name="lodging"]:checked');
        if (selected) trip.lodging = selected.value;
        const live = estimate(trip);
        const cleaningFee = trip.lodging === "rainforest-bungalow" ? 25 : 0;
        const roomLabel = `${trip.rooms} room${trip.rooms === 1 ? "" : "s"}`;
        estimateBox.textContent = `Est. stay (${roomLabel}, ${live.nights} nights): ${currency(live.lodgingTotal)}${cleaningFee ? ` + ${currency(cleaningFee)} cleaning fee` : ""} · Estimated trip total: ${currency(live.total)}`;
    };
    lodgingForm.addEventListener("change", update);
    updateCardPrices();
    update();
}

const activityForm = document.querySelector('form[action="choose-transportation.html"]');
if (activityForm) {
    activityForm.querySelectorAll('input[name="activities"]').forEach(input => {
        input.checked = trip.activities.includes(input.value);
    });
    const updateCardPrices = () => {
        activityForm.querySelectorAll('input[name="activities"]').forEach(input => {
            const activity = activityCatalog[input.value];
            if (!activity) return;
            const price = input.closest(".card")?.querySelector(".price");
            if (price) {
                price.textContent = `${currency(activity.price)}/person · ${currency(activity.price * trip.travelers)} for ${trip.travelers}`;
            }
        });
    };
    updateCardPrices();
    const estimateBox = document.createElement("p");
    estimateBox.className = "budget-status";
    activityForm.append(estimateBox);
    const update = () => {
        trip.activities = [...activityForm.querySelectorAll('input[name="activities"]:checked')].map(input => input.value);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
        const live = estimate(trip);
        estimateBox.textContent = `Est. activities for ${trip.travelers}: ${currency(live.activityTotal)} · Estimated trip total: ${currency(live.total)}`;
    };
    activityForm.addEventListener("change", update);
    activityForm.addEventListener("submit", update);
    activityForm.addEventListener("change", updateCardPrices);
    update();
}

const transportationForm = document.querySelector('form[action="choose-dining.html"]');
if (transportationForm) {
    transportationForm.querySelectorAll('input[name="transportation"]').forEach(input => {
        if (input.value === trip.transportation) input.checked = true;
    });
    const updateCardPrices = () => {
        transportationForm.querySelectorAll('input[name="transportation"]').forEach(input => {
            const transportation = transportationCatalog[input.value];
            if (!transportation) return;
            const price = input.closest(".card")?.querySelector(".price");
            if (!price) return;
            if (transportation.tripFixed) {
                price.textContent = `${currency(transportation.daily)} estimated total`;
            } else {
                price.textContent = `${currency(transportation.daily)}/day · ${currency(transportation.daily * costs.nights)} for ${costs.nights} days`;
            }
        });
    };
    updateCardPrices();
    const estimateBox = document.createElement("p");
    estimateBox.className = "budget-status";
    transportationForm.append(estimateBox);
    const update = () => {
        const selected = transportationForm.querySelector('input[name="transportation"]:checked');
        if (selected) trip.transportation = selected.value;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
        const live = estimate(trip);
        estimateBox.textContent = `Est. transportation: ${currency(live.transportTotal)} · Estimated trip total: ${currency(live.total)}`;
    };
    transportationForm.addEventListener("change", update);
    transportationForm.addEventListener("submit", update);
    updateCardPrices();
    update();
}

const diningForm = document.querySelector('form[action="review-itinerary.html"][data-dining-form]');
if (diningForm) {
    diningForm.querySelectorAll('input[name="dining"]').forEach(input => {
        input.checked = trip.dining.includes(input.value);
    });
    const updateCardPrices = () => {
        diningForm.querySelectorAll('input[name="dining"]').forEach(input => {
            const dining = diningCatalog[input.value];
            if (!dining) return;
            const price = input.closest(".card")?.querySelector(".price");
            if (price) {
                price.textContent = `${currency(dining.price)}/person · ${currency(dining.price * trip.travelers)} for ${trip.travelers}`;
            }
        });
    };
    const estimateBox = document.createElement("p");
    estimateBox.className = "budget-status";
    diningForm.append(estimateBox);
    const update = () => {
        trip.dining = [...diningForm.querySelectorAll('input[name="dining"]:checked')].map(input => input.value);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
        const live = estimate(trip);
        estimateBox.textContent = `Est. dining for ${trip.travelers}: ${currency(live.diningTotal)} · Estimated trip total: ${currency(live.total)}`;
    };
    diningForm.addEventListener("change", update);
    diningForm.addEventListener("submit", update);
    diningForm.addEventListener("change", updateCardPrices);
    updateCardPrices();
    update();
}

const tripDetailsForm = document.getElementById("trip-details-form");
if (tripDetailsForm) {
    const arrival = tripDetailsForm.querySelector("#arrival-date");
    const departure = tripDetailsForm.querySelector("#departure-date");
    const travelers = tripDetailsForm.querySelector("#travelers");
    const rooms = tripDetailsForm.querySelector("#rooms");
    const budget = tripDetailsForm.querySelector("#trip-budget");

    arrival.value = trip.arrival;
    departure.value = trip.departure;
    travelers.value = String(trip.travelers);
    rooms.value = String(trip.rooms);
    budget.value = trip.budget || "";

    const estimateBox = document.createElement("p");
    estimateBox.className = "budget-status";
    tripDetailsForm.append(estimateBox);

    const update = () => {
        trip.arrival = arrival.value || trip.arrival;
        trip.departure = departure.value || trip.departure;
        trip.travelers = Number(travelers.value) || trip.travelers;
        trip.rooms = Number(rooms.value) || trip.rooms;
        trip.budget = Number(budget.value) || 0;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
        const live = estimate(trip);
        const remaining = trip.budget - live.total;
        estimateBox.textContent = trip.budget
            ? `Estimated trip total: ${currency(live.total)} · ${remaining >= 0 ? currency(remaining) + " remaining" : currency(Math.abs(remaining)) + " over budget"}`
            : `Estimated trip total: ${currency(live.total)} · Enter a budget to track your spending`;
    };
    tripDetailsForm.addEventListener("change", update);
    tripDetailsForm.addEventListener("input", update);
    tripDetailsForm.addEventListener("submit", event => {
        update();
        if (departure.value && arrival.value && departure.value <= arrival.value) {
            event.preventDefault();
            departure.setCustomValidity("Departure must be after arrival.");
            departure.reportValidity();
        } else {
            departure.setCustomValidity("");
        }
    });
    update();
}

const reviewPage = document.querySelector('section[aria-labelledby="itinerary-heading"]');
if (reviewPage) {
    const lodging = lodgingCatalog[trip.lodging] || lodgingCatalog["merriton-bay"];
    const transport = transportationCatalog[trip.transportation] || transportationCatalog["bicycle"];
    const activityItems = (trip.activities || []).map(key => activityCatalog[key]).filter(Boolean);

    const lodgingText = reviewPage.querySelector(".itinerary-item:nth-of-type(1)");
    if (lodgingText) {
        lodgingText.querySelector("h3").textContent = "Lodging";
        lodgingText.querySelector("p").textContent =
            `${lodging.name} · ${lodging.location} · ${trip.rooms} room${trip.rooms === 1 ? "" : "s"} · ${costs.nights} nights · ${currency(lodging.nightly)}/night`;
        lodgingText.querySelector("strong").textContent = currency(costs.lodgingTotal);
    }

    const activityText = reviewPage.querySelector(".itinerary-item:nth-of-type(2)");
    if (activityText) {
        activityText.querySelector("h3").textContent = activityItems.length ? "Activities" : "No activities selected";
        const paragraphs = activityText.querySelectorAll("p");
        paragraphs.forEach(paragraph => paragraph.remove());
        activityItems.forEach(item => {
            const paragraph = document.createElement("p");
            paragraph.textContent = `${item.name} · ${trip.travelers} travelers · ${currency(item.price)}/person · ${item.duration} · ${item.rating}`;
            activityText.querySelector("div").append(paragraph);
        });
        activityText.querySelector("strong").textContent = currency(costs.activityTotal);
    }

    const transportText = reviewPage.querySelector(".itinerary-item:nth-of-type(3)");
    if (transportText) {
        transportText.querySelector("h3").textContent = "Transportation";
        transportText.querySelector("p").textContent =
            transport.tripFixed
                ? `${transport.name} · estimated trip total · ${currency(costs.transportTotal)} · ${transport.detail}`
                : `${transport.name} · ${costs.nights} days · ${currency(transport.daily)}/day · ${transport.detail}`;
        transportText.querySelector("strong").textContent = currency(costs.transportTotal);
    }

    const diningText = reviewPage.querySelector(".itinerary-item:nth-of-type(4)");
    const diningItems = (trip.dining || []).map(key => diningCatalog[key]).filter(Boolean);
    if (diningText) {
        diningText.querySelector("h3").textContent = diningItems.length ? "Dining" : "No dining selected";
        const paragraphs = diningText.querySelectorAll("p");
        paragraphs.forEach(paragraph => paragraph.remove());
        diningItems.forEach(item => {
            const paragraph = document.createElement("p");
            paragraph.textContent = `${item.name} · ${trip.travelers} travelers · ${currency(item.price)}/person · ${item.detail}`;
            diningText.querySelector("div").append(paragraph);
        });
        diningText.querySelector("strong").textContent = currency(costs.diningTotal);
    }

    const summary = reviewPage.querySelector(".price-summary");
    if (summary) {
        const rows = summary.querySelectorAll("p");
        if (rows[0]) rows[0].innerHTML = `<span>Lodging</span><strong>${currency(costs.lodgingTotal)}</strong>`;
        if (rows[1]) rows[1].innerHTML = `<span>Activities</span><strong>${currency(costs.activityTotal)}</strong>`;
        if (rows[2]) rows[2].innerHTML = `<span>Transportation</span><strong>${currency(costs.transportTotal)}</strong>`;
        if (rows[3]) rows[3].innerHTML = `<span>Dining</span><strong>${currency(costs.diningTotal)}</strong>`;
        if (rows[4]) rows[4].innerHTML = `<span>Local taxes</span><strong>$120</strong>`;
        if (rows[5]) rows[5].innerHTML = `<span>Booking fee</span><strong>$32</strong>`;
        if (rows[6]) rows[6].innerHTML = `<span>Accommodation cleaning fee</span><strong>${currency(trip.lodging === "rainforest-bungalow" ? 25 : 0)}</strong>`;
        if (rows[7]) rows[7].innerHTML = `<span>Estimated total</span><strong>${currency(costs.total)}</strong>`;
    }

    const budgetStatus = reviewPage.querySelector(".budget-status");
    if (budgetStatus) {
        const remaining = trip.budget - costs.total;
        budgetStatus.innerHTML = `<strong>Budget status:</strong> ${remaining >= 0
            ? `${currency(remaining)} remaining from ${currency(trip.budget)}`
            : `${currency(Math.abs(remaining))} over your ${currency(trip.budget)} budget`}`;
    }
}

const paymentForm = document.querySelector('form[action="booking-confirmed.html"]');
if (paymentForm) {
    const requiredFields = paymentForm.querySelectorAll("input");
    requiredFields.forEach(field => {
        if (field.type !== "checkbox") field.required = true;
    });
    const terms = paymentForm.querySelector('input[name="terms"]');
    if (terms) terms.required = true;

    const summary = paymentForm.querySelector(".price-summary");
    if (summary) {
        const rows = summary.querySelectorAll("p");
        if (rows[0]) rows[0].innerHTML = `<span>Lodging — ${trip.rooms} room${trip.rooms === 1 ? "" : "s"}, ${costs.nights} nights</span><strong>${currency(costs.lodgingTotal)}</strong>`;
        if (rows[1]) rows[1].innerHTML = `<span>Activities — ${trip.travelers} travelers</span><strong>${currency(costs.activityTotal)}</strong>`;
        const transport = transportationCatalog[trip.transportation] || transportationCatalog["bicycle"];
        if (rows[2]) rows[2].innerHTML = `<span>${transport.name}${transport.tripFixed ? " — estimated trip total" : ` — ${costs.nights} days`}</span><strong>${currency(costs.transportTotal)}</strong>`;
        if (rows[3]) rows[3].innerHTML = `<span>Dining — ${trip.travelers} travelers</span><strong>${currency(costs.diningTotal)}</strong>`;
        if (rows[4]) rows[4].innerHTML = `<span>Local taxes</span><strong>$120</strong>`;
        const cleaningFee = trip.lodging === "rainforest-bungalow" ? 25 : 0;
        if (rows[5]) rows[5].innerHTML = `<span>Booking fee</span><strong>$32</strong>`;
        if (rows[6]) rows[6].innerHTML = `<span>Accommodation cleaning fee</span><strong>${currency(cleaningFee)}</strong>`;
        if (rows[7]) rows[7].innerHTML = `<span>Total due today</span><strong>${currency(costs.total)}</strong>`;
    }
}

const confirmationSummary = document.querySelector('[aria-labelledby="confirmed-summary-heading"]');
if (confirmationSummary) {
    const lodging = lodgingCatalog[trip.lodging] || lodgingCatalog["merriton-bay"];
    const transport = transportationCatalog[trip.transportation] || transportationCatalog["bicycle"];
    const activities = (trip.activities || []).map(key => activityCatalog[key]).filter(Boolean);
    const dining = (trip.dining || []).map(key => diningCatalog[key]).filter(Boolean);
    const dateRows = confirmationSummary.querySelectorAll("p");
    if (dateRows[0]) {
        dateRows[0].innerHTML =
            `<strong>Arrival:</strong> ${trip.arrival} · <strong>Departure:</strong> ${trip.departure} · <strong>Travelers:</strong> ${trip.travelers}`;
    }
    if (dateRows[1]) {
        dateRows[1].textContent = `${lodging.name} · ${trip.rooms} room${trip.rooms === 1 ? "" : "s"} · ${costs.nights} nights · ${currency(costs.lodgingTotal)}`;
    }
    if (dateRows[2]) {
        dateRows[2].textContent = activities.length
            ? `${activities.map(item => item.name).join(" + ")} · ${currency(costs.activityTotal)}`
            : `No activities selected · ${currency(costs.activityTotal)}`;
    }
    if (dateRows[3]) {
        dateRows[3].textContent = `${transport.name} · ${costs.nights} days · ${currency(costs.transportTotal)}`;
    }
    if (dateRows[4]) {
        dateRows[4].textContent = dining.length
            ? `${dining.map(item => item.name).join(" + ")} · ${currency(costs.diningTotal)}`
            : `No dining selected · ${currency(costs.diningTotal)}`;
    }
    if (dateRows[5]) {
        dateRows[5].innerHTML = `<strong>Total paid:</strong> ${currency(costs.total)} USD`;
    }
}

const detailedItinerary = document.querySelector(".itinerary-overview");
if (detailedItinerary) {
    const lodging = lodgingCatalog[trip.lodging] || lodgingCatalog["merriton-bay"];
    const transport = transportationCatalog[trip.transportation] || transportationCatalog["bicycle"];
    const activities = (trip.activities || []).map(key => activityCatalog[key]).filter(Boolean);
    const dining = (trip.dining || []).map(key => diningCatalog[key]).filter(Boolean);
    const overviewRows = detailedItinerary.querySelectorAll("p");
    if (overviewRows[0]) overviewRows[0].innerHTML = `<strong>${trip.arrival}–${trip.departure}</strong>`;
    if (overviewRows[1]) overviewRows[1].textContent = `${trip.travelers} travelers · ${trip.rooms} room${trip.rooms === 1 ? "" : "s"} · ${costs.nights} nights`;

    const lodgingSection = document.querySelector('[aria-labelledby="lodging-confirmation"]');
    if (lodgingSection) {
        lodgingSection.querySelector("h2").textContent = `Lodging · ${lodging.name}`;
        const lodgingArticle = lodgingSection.querySelector("article");
        if (lodgingArticle) {
            lodgingArticle.querySelector("h3").textContent = lodging.name;
            const lodgingParagraphs = lodgingArticle.querySelectorAll("p");
            if (lodgingParagraphs[1]) lodgingParagraphs[1].innerHTML = `<strong>Check-in:</strong> ${trip.arrival} at 3:00 PM`;
            if (lodgingParagraphs[2]) lodgingParagraphs[2].innerHTML = `<strong>Check-out:</strong> ${trip.departure} at 11:00 AM`;
            if (lodgingParagraphs[3]) lodgingParagraphs[3].innerHTML = `<strong>Location:</strong> ${lodging.location}`;
            if (lodgingParagraphs[4]) lodgingParagraphs[4].innerHTML = `<strong>Included:</strong> ${lodging.amenities}`;
        }
    }

    const activitiesSection = document.querySelector('[aria-labelledby="activities-confirmation"]');
    if (activitiesSection) {
        activitiesSection.querySelectorAll("article").forEach(article => article.remove());
        activities.forEach(item => {
            const article = document.createElement("article");
            article.innerHTML = `<h3>${item.name}</h3><p><strong>Duration:</strong> ${item.duration}</p><p><strong>Included:</strong> ${item.included}</p><p><strong>Rating:</strong> ${item.rating}</p><p><strong>Cost:</strong> ${currency(item.price * trip.travelers)} for ${trip.travelers} travelers</p>`;
            activitiesSection.append(article);
        });
        if (!activities.length) {
            const article = document.createElement("article");
            article.innerHTML = "<h3>No activities selected</h3><p>You can add activities before booking.</p>";
            activitiesSection.append(article);
        }
    }

    const transportSection = document.querySelector('[aria-labelledby="transport-confirmation"]');
    if (transportSection) {
        const transportArticle = transportSection.querySelector("article");
        if (transportArticle) {
            transportArticle.querySelector("h3").textContent = transport.name;
            const paragraphs = transportArticle.querySelectorAll("p");
            if (paragraphs[0]) paragraphs[0].innerHTML = `<strong>Confirmation:</strong> ${trip.transportation === "bicycle" ? "BR-55601" : "TNT-" + trip.transportation.toUpperCase()}`;
            if (paragraphs[1]) paragraphs[1].innerHTML = `<strong>Dates:</strong> ${trip.arrival}–${trip.departure}`;
            if (paragraphs[2]) paragraphs[2].innerHTML = `<strong>Cost:</strong> ${currency(costs.transportTotal)} · ${transport.detail}`;
            if (paragraphs[3]) paragraphs[3].textContent = "Cruise port: arrive at Yellow Leaf Bay; allow time to reach Merriton Bay.";
        }
    }

    const diningSection = document.querySelector('[aria-labelledby="dining-confirmation"]');
    if (diningSection) {
        diningSection.querySelectorAll("article").forEach(article => article.remove());
        if (dining.length) {
            dining.forEach(item => {
                const article = document.createElement("article");
                article.innerHTML = `<h3>${item.name}</h3><p><strong>Reservation:</strong> Dining experience for ${trip.travelers}</p><p><strong>Meal:</strong> ${item.detail}</p><p><strong>Cost:</strong> ${currency(item.price * trip.travelers)} for ${trip.travelers} travelers</p>`;
                diningSection.append(article);
            });
        } else {
            const article = document.createElement("article");
            article.innerHTML = "<h3>No dining selected</h3><p>No dining reservations were added to this trip.</p>";
            diningSection.append(article);
        }
    }

    const paymentSection = document.querySelector('[aria-labelledby="total-heading"]');
    if (paymentSection) {
        const paragraphs = paymentSection.querySelectorAll("p");
        if (paragraphs[0]) paragraphs[0].innerHTML = `<strong>Paid:</strong> ${currency(costs.total)} USD`;
        if (paragraphs[1]) paragraphs[1].textContent = "Receipt and payment confirmation: RCPT-482731";
    }
}