// ============================================================================
// CampusBite — Smart Canteen JavaScript
// Clean, beginner-friendly vanilla JS with no external libraries or paid APIs
// ============================================================================

// 1. Menu Data (Available food items with category, price, and prep time)
const MENU_ITEMS = [
  // Snacks
  {
    id: 1,
    name: "Crispy Veg Samosa (2 pcs)",
    category: "Snacks",
    price: 30,
    prepTime: "5 min",
    emoji: "🥟",
    description: "Golden pastry stuffed with spiced potatoes, served with mint chutney."
  },
  {
    id: 2,
    name: "Masala Maggi Bowl",
    category: "Snacks",
    price: 45,
    prepTime: "8 min",
    emoji: "🍜",
    description: "Hot classic campus-style Maggi cooked with veggies and butter."
  },
  {
    id: 3,
    name: "Grilled Cheese Sandwich",
    category: "Snacks",
    price: 60,
    prepTime: "8 min",
    emoji: "🥪",
    description: "Toasted bread layered with melted cheddar, sweet corn, and herbs."
  },
  {
    id: 4,
    name: "Paneer Kathi Roll",
    category: "Snacks",
    price: 85,
    prepTime: "10 min",
    emoji: "🌯",
    description: "Soft paratha wrapped around smoky paneer cubes and crunchy onions."
  },

  // Meals
  {
    id: 5,
    name: "Veg Biryani Bowl",
    category: "Meals",
    price: 110,
    prepTime: "12 min",
    emoji: "🍛",
    description: "Fragrant basmati rice cooked with mixed vegetables and cool raita."
  },
  {
    id: 6,
    name: "Chole Bhature Combo",
    category: "Meals",
    price: 95,
    prepTime: "10 min",
    emoji: "🫓",
    description: "Spicy Amritsari chickpeas served with two fluffy bhature & pickle."
  },
  {
    id: 7,
    name: "Rajma Chawal Box",
    category: "Meals",
    price: 90,
    prepTime: "10 min",
    emoji: "🍲",
    description: "Comforting homestyle red kidney bean curry over steamed rice."
  },
  {
    id: 8,
    name: "Mini Veg Thali",
    category: "Meals",
    price: 130,
    prepTime: "12 min",
    emoji: "🍽️",
    description: "Dal, seasonal sabzi, 2 rotis, jeera rice, and gulab jamun."
  },

  // Drinks
  {
    id: 9,
    name: "Classic Cold Coffee",
    category: "Drinks",
    price: 55,
    prepTime: "5 min",
    emoji: "🧋",
    description: "Chilled creamy blended coffee topped with chocolate drizzle."
  },
  {
    id: 10,
    name: "Fresh Lime Soda",
    category: "Drinks",
    price: 35,
    prepTime: "3 min",
    emoji: "🍋",
    description: "Sparkling sweet & salted nimbu pani to refresh between classes."
  },
  {
    id: 11,
    name: "Hot Masala Chai",
    category: "Drinks",
    price: 20,
    prepTime: "4 min",
    emoji: "☕",
    description: "Freshly brewed ginger-cardamom milk tea."
  },
  {
    id: 12,
    name: "Mango Lassi",
    category: "Drinks",
    price: 50,
    prepTime: "4 min",
    emoji: "🥭",
    description: "Thick chilled yogurt smoothie blended with sweet Alphonso mango."
  }
];

// 2. Available Pickup Time Slots
const PICKUP_SLOTS = [
  { id: "asap", time: "ASAP (10–12 min)", tag: "Express counter" },
  { id: "1030", time: "10:30 AM", tag: "Morning break" },
  { id: "1230", time: "12:30 PM", tag: "Lunch slot 1" },
  { id: "1315", time: "01:15 PM", tag: "Lunch slot 2" },
  { id: "1530", time: "03:30 PM", tag: "Afternoon break" },
  { id: "1645", time: "04:45 PM", tag: "Evening snack" }
];

// 3. Application State
const state = {
  selectedCategory: "All",
  searchQuery: "",
  cart: {}, // Format: { [itemId]: quantity }
  selectedSlotId: null
};

// 4. DOM Elements
const menuGrid = document.getElementById("menuGrid");
const menuHeading = document.getElementById("menuHeading");
const itemCount = document.getElementById("itemCount");
const emptyMenuState = document.getElementById("emptyMenuState");
const resetFilterBtn = document.getElementById("resetFilterBtn");
const searchInput = document.getElementById("searchInput");
const categoryButtons = document.querySelectorAll(".tab-btn");

const cartItemsContainer = document.getElementById("cartItemsContainer");
const clearCartBtn = document.getElementById("clearCartBtn");
const timeSlotsGrid = document.getElementById("timeSlotsGrid");
const studentNameInput = document.getElementById("studentName");
const orderForm = document.getElementById("orderForm");
const formError = document.getElementById("formError");

const totalItemsCount = document.getElementById("totalItemsCount");
const subtotalPrice = document.getElementById("subtotalPrice");
const selectedSlotPreview = document.getElementById("selectedSlotPreview");
const totalPrice = document.getElementById("totalPrice");
const placeOrderBtn = document.getElementById("placeOrderBtn");

const mobileCartBar = document.getElementById("mobileCartBar");
const mobileCartCount = document.getElementById("mobileCartCount");
const mobileCartTotal = document.getElementById("mobileCartTotal");

const confirmationModal = document.getElementById("confirmationModal");
const confirmStudentName = document.getElementById("confirmStudentName");
const confirmToken = document.getElementById("confirmToken");
const confirmSlot = document.getElementById("confirmSlot");
const confirmSummaryText = document.getElementById("confirmSummaryText");
const confirmTotal = document.getElementById("confirmTotal");
const newOrderBtn = document.getElementById("newOrderBtn");

// Helper: Format number as Rupee price
function formatPrice(amount) {
  return `₹${amount}`;
}

// Helper: Get filtered menu items based on active category and search query
function getFilteredMenu() {
  const query = state.searchQuery.trim().toLowerCase();

  return MENU_ITEMS.filter((item) => {
    const matchesCategory =
      state.selectedCategory === "All" || item.category === state.selectedCategory;
    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });
}

// 5. Render Menu Cards
function renderMenu() {
  const filtered = getFilteredMenu();

  menuHeading.textContent =
    state.selectedCategory === "All"
      ? "All Menu Items"
      : `${state.selectedCategory} Menu`;
  itemCount.textContent = `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`;

  if (filtered.length === 0) {
    menuGrid.innerHTML = "";
    emptyMenuState.classList.remove("hidden");
    return;
  }

  emptyMenuState.classList.add("hidden");
  menuGrid.innerHTML = filtered
    .map((item) => {
      const qty = state.cart[item.id] || 0;
      const inCartClass = qty > 0 ? "in-cart" : "";

      // Show either "Add +" button or quantity stepper
      const actionControl =
        qty === 0
          ? `<button class="btn btn-primary btn-sm add-item-btn" data-id="${item.id}" type="button">
               + Add
             </button>`
          : `<div class="qty-stepper" aria-label="Quantity controls for ${item.name}">
               <button class="qty-btn dec-btn" data-id="${item.id}" type="button" aria-label="Decrease quantity">−</button>
               <span class="qty-value">${qty}</span>
               <button class="qty-btn inc-btn" data-id="${item.id}" type="button" aria-label="Increase quantity">+</button>
             </div>`;

      return `
        <article class="food-card ${inCartClass}">
          <div>
            <div class="food-top">
              <div class="food-emoji" aria-hidden="true">${item.emoji}</div>
              <div class="food-badges">
                <span class="category-tag">${item.category}</span>
                <span class="prep-tag">⏱ ${item.prepTime}</span>
              </div>
            </div>
            <div class="food-info">
              <h3>${item.name}</h3>
              <p class="food-desc">${item.description}</p>
            </div>
          </div>

          <div class="food-footer">
            <span class="food-price">${formatPrice(item.price)}</span>
            ${actionControl}
          </div>
        </article>
      `;
    })
    .join("");
}

// 6. Render Pickup Time Slots
function renderTimeSlots() {
  timeSlotsGrid.innerHTML = PICKUP_SLOTS.map((slot) => {
    const isSelected = state.selectedSlotId === slot.id;
    return `
      <button
        type="button"
        class="slot-btn ${isSelected ? "selected" : ""}"
        data-slot-id="${slot.id}"
        role="radio"
        aria-checked="${isSelected}"
      >
        <span class="slot-time">${slot.time}</span>
        <span class="slot-tag">${slot.tag}</span>
      </button>
    `;
  }).join("");
}

// 7. Render Cart & Order Summary
function renderOrderSummary() {
  const cartEntries = Object.entries(state.cart)
    .map(([id, qty]) => {
      const item = MENU_ITEMS.find((food) => food.id === Number(id));
      return item ? { ...item, qty } : null;
    })
    .filter(Boolean);

  const totalItems = cartEntries.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cartEntries.reduce((sum, item) => sum + item.price * item.qty, 0);

  // Toggle clear button & place order button
  clearCartBtn.classList.toggle("hidden", cartEntries.length === 0);
  placeOrderBtn.disabled = cartEntries.length === 0;

  if (cartEntries.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="cart-empty">
        <span aria-hidden="true">🛒</span>
        Your tray is empty.<br />Add food items from the menu to get started.
      </div>
    `;
  } else {
    cartItemsContainer.innerHTML = cartEntries
      .map(
        (item) => `
        <div class="cart-row">
          <div class="cart-item-info">
            <span class="cart-item-name">${item.emoji} ${item.name}</span>
            <span class="cart-item-unit">${formatPrice(item.price)} each</span>
          </div>
          <div class="cart-item-right">
            <div class="qty-stepper">
              <button class="qty-btn dec-btn" data-id="${item.id}" type="button" aria-label="Remove one ${item.name}">−</button>
              <span class="qty-value">${item.qty}</span>
              <button class="qty-btn inc-btn" data-id="${item.id}" type="button" aria-label="Add one ${item.name}">+</button>
            </div>
            <span class="cart-item-total">${formatPrice(item.price * item.qty)}</span>
          </div>
        </div>
      `
      )
      .join("");
  }

  // Update summary totals
  totalItemsCount.textContent = totalItems;
  subtotalPrice.textContent = formatPrice(totalAmount);
  totalPrice.textContent = formatPrice(totalAmount);

  const selectedSlot = PICKUP_SLOTS.find((s) => s.id === state.selectedSlotId);
  selectedSlotPreview.textContent = selectedSlot ? selectedSlot.time : "Not selected";

  // Update mobile floating bar
  if (totalItems > 0) {
    mobileCartBar.classList.remove("hidden");
    mobileCartCount.textContent = `${totalItems} ${totalItems === 1 ? "item" : "items"}`;
    mobileCartTotal.textContent = formatPrice(totalAmount);
  } else {
    mobileCartBar.classList.add("hidden");
  }
}

// 8. Cart Actions
function updateQuantity(itemId, delta) {
  const currentQty = state.cart[itemId] || 0;
  const nextQty = currentQty + delta;

  if (nextQty <= 0) {
    delete state.cart[itemId];
  } else {
    state.cart[itemId] = nextQty;
  }

  clearFormError();
  renderMenu();
  renderOrderSummary();
}

function clearCart() {
  state.cart = {};
  clearFormError();
  renderMenu();
  renderOrderSummary();
}

function showFormError(message) {
  formError.textContent = message;
  formError.classList.remove("hidden");
}

function clearFormError() {
  formError.textContent = "";
  formError.classList.add("hidden");
}

// 9. Event Listeners
// Category tab clicks
categoryButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.selectedCategory = button.dataset.category;

    categoryButtons.forEach((btn) => {
      const active = btn === button;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    renderMenu();
  });
});

// Search input
searchInput.addEventListener("input", (event) => {
  state.searchQuery = event.target.value;
  renderMenu();
});

// Reset filters
resetFilterBtn.addEventListener("click", () => {
  state.selectedCategory = "All";
  state.searchQuery = "";
  searchInput.value = "";

  categoryButtons.forEach((btn) => {
    const isAll = btn.dataset.category === "All";
    btn.classList.toggle("active", isAll);
    btn.setAttribute("aria-selected", String(isAll));
  });

  renderMenu();
});

// Menu grid click delegation (+ Add, +, -)
menuGrid.addEventListener("click", (event) => {
  const addBtn = event.target.closest(".add-item-btn");
  const incBtn = event.target.closest(".inc-btn");
  const decBtn = event.target.closest(".dec-btn");

  if (addBtn || incBtn) {
    const id = Number((addBtn || incBtn).dataset.id);
    updateQuantity(id, 1);
  } else if (decBtn) {
    const id = Number(decBtn.dataset.id);
    updateQuantity(id, -1);
  }
});

// Cart sidebar click delegation (+, -)
cartItemsContainer.addEventListener("click", (event) => {
  const incBtn = event.target.closest(".inc-btn");
  const decBtn = event.target.closest(".dec-btn");

  if (incBtn) {
    updateQuantity(Number(incBtn.dataset.id), 1);
  } else if (decBtn) {
    updateQuantity(Number(decBtn.dataset.id), -1);
  }
});

// Clear cart button
clearCartBtn.addEventListener("click", clearCart);

// Pickup time slot selection
timeSlotsGrid.addEventListener("click", (event) => {
  const slotBtn = event.target.closest(".slot-btn");
  if (!slotBtn) return;

  state.selectedSlotId = slotBtn.dataset.slotId;
  clearFormError();
  renderTimeSlots();
  renderOrderSummary();
});

// Clear validation error when typing student name
studentNameInput.addEventListener("input", clearFormError);

// Submit Order & Show Confirmation Modal
orderForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const cartItems = Object.entries(state.cart);
  if (cartItems.length === 0) {
    showFormError("Please add at least one food item to your order.");
    return;
  }

  const studentName = studentNameInput.value.trim();
  if (!studentName) {
    showFormError("Please enter your name so we can call out your order.");
    studentNameInput.focus();
    return;
  }

  const selectedSlot = PICKUP_SLOTS.find((s) => s.id === state.selectedSlotId);
  if (!selectedSlot) {
    showFormError("Please choose a pickup time slot.");
    return;
  }

  // Calculate order details for confirmation
  const orderedItems = cartItems.map(([id, qty]) => {
    const item = MENU_ITEMS.find((food) => food.id === Number(id));
    return { ...item, qty };
  });

  const totalAmount = orderedItems.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );
  const summaryText = orderedItems
    .map((item) => `${item.qty}× ${item.name}`)
    .join(", ");

  // Generate random 3-digit pickup token (e.g., #SC-482)
  const randomToken = Math.floor(100 + Math.random() * 900);

  confirmStudentName.textContent = studentName;
  confirmToken.textContent = `#SC-${randomToken}`;
  confirmSlot.textContent = selectedSlot.time;
  confirmSummaryText.textContent = summaryText;
  confirmTotal.textContent = formatPrice(totalAmount);

  confirmationModal.classList.remove("hidden");
  newOrderBtn.focus();
});

// Reset state to place another order
function startNewOrder() {
  confirmationModal.classList.add("hidden");
  state.cart = {};
  state.selectedSlotId = null;
  studentNameInput.value = "";
  clearFormError();

  renderMenu();
  renderTimeSlots();
  renderOrderSummary();
}

newOrderBtn.addEventListener("click", startNewOrder);

// Allow closing confirmation modal with Escape key
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !confirmationModal.classList.contains("hidden")) {
    startNewOrder();
  }
});

// 10. Initial Page Render
renderMenu();
renderTimeSlots();
renderOrderSummary();
