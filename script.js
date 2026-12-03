// ============================================================================
// CampusBite — Smart Canteen Student Website JavaScript
// Preserves all original student features and syncs with Firebase Firestore
// when firebase-config.js is configured.
// ============================================================================

const DB = window.CampusBiteDB;

// 1. Application State (starts with default fallback items & slots)
const state = {
  menuItems: [...DB.DEFAULT_MENU_ITEMS],
  pickupSlots: [...DB.DEFAULT_PICKUP_SLOTS],
  canteenSettings: { ...DB.DEFAULT_CANTEEN_SETTINGS },
  selectedCategory: "All",
  searchQuery: "",
  cart: {}, // Format: { [itemId]: quantity }
  selectedSlotId: null,
  isConnected: false,
  db: null,
  auth: null,
  activeOrderUnsubscribe: null
};

// 2. DOM Elements
const kitchenStatusBadge = document.getElementById("kitchenStatusBadge");
const kitchenStatusText = document.getElementById("kitchenStatusText");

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
const confirmSyncNote = document.getElementById("confirmSyncNote");
const newOrderBtn = document.getElementById("newOrderBtn");

// Helper: Escape text before inserting into HTML strings
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

// Helper: Format number as Rupee price
function formatPrice(amount) {
  return `₹${amount}`;
}

// Helper: Find a menu item by ID
function findMenuItem(itemId) {
  return state.menuItems.find((food) => String(food.id) === String(itemId));
}

// Helper: Get filtered menu items based on active category and search query
function getFilteredMenu() {
  const query = state.searchQuery.trim().toLowerCase();

  return state.menuItems.filter((item) => {
    const matchesCategory =
      state.selectedCategory === "All" || item.category === state.selectedCategory;
    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      (item.description || "").toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });
}

// 3. Render Kitchen Status Header Badge
function renderKitchenStatus() {
  const { isOpen, hoursText } = state.canteenSettings;
  kitchenStatusBadge.classList.toggle("closed", !isOpen);
  kitchenStatusText.textContent = isOpen
    ? `Kitchen Open • ${hoursText}`
    : `Kitchen Closed • ${hoursText}`;
}

// 4. Render Menu Cards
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
      const isAvailable = item.available !== false;
      const qty = isAvailable ? state.cart[item.id] || 0 : 0;
      const inCartClass = qty > 0 ? "in-cart" : "";
      const soldOutClass = !isAvailable ? "sold-out" : "";

      let actionControl = "";
      if (!isAvailable) {
        actionControl = `<span class="sold-out-pill">Sold Out</span>`;
      } else if (qty === 0) {
        actionControl = `<button class="btn btn-primary btn-sm add-item-btn" data-id="${escapeHtml(item.id)}" type="button">
             + Add
           </button>`;
      } else {
        actionControl = `<div class="qty-stepper" aria-label="Quantity controls for ${escapeHtml(item.name)}">
             <button class="qty-btn dec-btn" data-id="${escapeHtml(item.id)}" type="button" aria-label="Decrease quantity">−</button>
             <span class="qty-value">${qty}</span>
             <button class="qty-btn inc-btn" data-id="${escapeHtml(item.id)}" type="button" aria-label="Increase quantity">+</button>
           </div>`;
      }

      return `
        <article class="food-card ${inCartClass} ${soldOutClass}">
          <div>
            <div class="food-top">
              <div class="food-emoji" aria-hidden="true">${escapeHtml(item.emoji || "🍽️")}</div>
              <div class="food-badges">
                <span class="category-tag">${escapeHtml(item.category)}</span>
                <span class="prep-tag">⏱ ${escapeHtml(item.prepTime || "10 min")}</span>
              </div>
            </div>
            <div class="food-info">
              <h3>${escapeHtml(item.name)}</h3>
              <p class="food-desc">${escapeHtml(item.description)}</p>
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

// 5. Render Pickup Time Slots
function renderTimeSlots() {
  timeSlotsGrid.innerHTML = state.pickupSlots
    .map((slot) => {
      const isEnabled = slot.enabled !== false;
      const isSelected = isEnabled && state.selectedSlotId === slot.id;
      return `
        <button
          type="button"
          class="slot-btn ${isSelected ? "selected" : ""}"
          data-slot-id="${escapeHtml(slot.id)}"
          role="radio"
          aria-checked="${isSelected}"
          ${!isEnabled ? "disabled" : ""}
        >
          <span class="slot-time">${escapeHtml(slot.time)}</span>
          <span class="slot-tag">${isEnabled ? escapeHtml(slot.tag) : "Slot unavailable"}</span>
        </button>
      `;
    })
    .join("");
}

// 6. Render Cart & Order Summary
function renderOrderSummary() {
  // Remove any items from cart that were marked Sold Out or removed by admin
  Object.keys(state.cart).forEach((id) => {
    const item = findMenuItem(id);
    if (!item || item.available === false) {
      delete state.cart[id];
    }
  });

  const cartEntries = Object.entries(state.cart)
    .map(([id, qty]) => {
      const item = findMenuItem(id);
      return item ? { ...item, qty } : null;
    })
    .filter(Boolean);

  const totalItems = cartEntries.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cartEntries.reduce((sum, item) => sum + item.price * item.qty, 0);

  clearCartBtn.classList.toggle("hidden", cartEntries.length === 0);
  placeOrderBtn.disabled = cartEntries.length === 0 || !state.canteenSettings.isOpen;
  placeOrderBtn.textContent = state.canteenSettings.isOpen
    ? "Place Order"
    : "Canteen Currently Closed";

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
            <span class="cart-item-name">${escapeHtml(item.emoji || "🍽️")} ${escapeHtml(item.name)}</span>
            <span class="cart-item-unit">${formatPrice(item.price)} each</span>
          </div>
          <div class="cart-item-right">
            <div class="qty-stepper">
              <button class="qty-btn dec-btn" data-id="${escapeHtml(item.id)}" type="button" aria-label="Remove one ${escapeHtml(item.name)}">−</button>
              <span class="qty-value">${item.qty}</span>
              <button class="qty-btn inc-btn" data-id="${escapeHtml(item.id)}" type="button" aria-label="Add one ${escapeHtml(item.name)}">+</button>
            </div>
            <span class="cart-item-total">${formatPrice(item.price * item.qty)}</span>
          </div>
        </div>
      `
      )
      .join("");
  }

  totalItemsCount.textContent = totalItems;
  subtotalPrice.textContent = formatPrice(totalAmount);
  totalPrice.textContent = formatPrice(totalAmount);

  const selectedSlot = state.pickupSlots.find(
    (s) => s.id === state.selectedSlotId && s.enabled !== false
  );
  if (!selectedSlot) {
    state.selectedSlotId = null;
  }
  selectedSlotPreview.textContent = selectedSlot ? selectedSlot.time : "Not selected";

  if (totalItems > 0) {
    mobileCartBar.classList.remove("hidden");
    mobileCartCount.textContent = `${totalItems} ${totalItems === 1 ? "item" : "items"}`;
    mobileCartTotal.textContent = formatPrice(totalAmount);
  } else {
    mobileCartBar.classList.add("hidden");
  }
}

// 7. Cart Actions
function updateQuantity(itemId, delta) {
  const item = findMenuItem(itemId);
  if (!item || item.available === false) return;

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

// 8. Event Listeners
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

searchInput.addEventListener("input", (event) => {
  state.searchQuery = event.target.value;
  renderMenu();
});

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

menuGrid.addEventListener("click", (event) => {
  const addBtn = event.target.closest(".add-item-btn");
  const incBtn = event.target.closest(".inc-btn");
  const decBtn = event.target.closest(".dec-btn");

  if (addBtn || incBtn) {
    const id = (addBtn || incBtn).dataset.id;
    updateQuantity(id, 1);
  } else if (decBtn) {
    const id = decBtn.dataset.id;
    updateQuantity(id, -1);
  }
});

cartItemsContainer.addEventListener("click", (event) => {
  const incBtn = event.target.closest(".inc-btn");
  const decBtn = event.target.closest(".dec-btn");

  if (incBtn) {
    updateQuantity(incBtn.dataset.id, 1);
  } else if (decBtn) {
    updateQuantity(decBtn.dataset.id, -1);
  }
});

clearCartBtn.addEventListener("click", clearCart);

timeSlotsGrid.addEventListener("click", (event) => {
  const slotBtn = event.target.closest(".slot-btn");
  if (!slotBtn || slotBtn.disabled) return;

  state.selectedSlotId = slotBtn.dataset.slotId;
  clearFormError();
  renderTimeSlots();
  renderOrderSummary();
});

studentNameInput.addEventListener("input", clearFormError);

// Submit Order & Save to Firestore (when configured)
orderForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!state.canteenSettings.isOpen) {
    showFormError("The canteen kitchen is currently closed.");
    return;
  }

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

  const selectedSlot = state.pickupSlots.find(
    (s) => s.id === state.selectedSlotId && s.enabled !== false
  );
  if (!selectedSlot) {
    showFormError("Please choose an available pickup time slot.");
    return;
  }

  const orderedItems = cartItems.map(([id, qty]) => {
    const item = findMenuItem(id);
    return {
      id: item.id,
      name: item.name,
      price: item.price,
      qty
    };
  });

  const totalAmount = orderedItems.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );
  const summaryText = orderedItems
    .map((item) => `${item.qty}× ${item.name}`)
    .join(", ");
  const token = `#SC-${Math.floor(100 + Math.random() * 900)}`;

  // If Firebase is connected, write order to Firestore first
  if (state.isConnected && state.db) {
    placeOrderBtn.disabled = true;
    placeOrderBtn.textContent = "Placing Order...";

    try {
      const orderId = await DB.createOrder(state.db, state.auth, {
        token,
        studentName,
        items: orderedItems,
        slotId: selectedSlot.id,
        slotTime: selectedSlot.time,
        totalAmount
      });

      // Listen to live status updates for this student's own order while modal is open
      if (state.activeOrderUnsubscribe) {
        state.activeOrderUnsubscribe();
      }
      confirmSyncNote.textContent = "Live status: Pending • Sent to canteen kitchen";
      state.activeOrderUnsubscribe = state.db
        .collection("orders")
        .doc(orderId)
        .onSnapshot(
          (doc) => {
            if (doc.exists) {
              const status = doc.data().status || "Pending";
              confirmSyncNote.textContent = `Live status: ${status}`;
            }
          },
          (err) => {
            console.warn("Live order status listener error:", err);
          }
        );
    } catch (error) {
      const isAuthDisabled =
        error.code === "auth/operation-not-allowed" ||
        error.code === "auth/admin-restricted-operation";
      showFormError(
        isAuthDisabled
          ? "Student ordering requires Anonymous Sign-In to be enabled in Firebase Authentication."
          : `Could not save order to Firebase: ${error.message}`
      );
      placeOrderBtn.disabled = false;
      placeOrderBtn.textContent = "Place Order";
      return;
    }
  } else {
    confirmSyncNote.textContent =
      "Local preview mode — configure Firebase in firebase-config.js to sync orders to the admin dashboard.";
  }

  confirmStudentName.textContent = studentName;
  confirmToken.textContent = token;
  confirmSlot.textContent = selectedSlot.time;
  confirmSummaryText.textContent = summaryText;
  confirmTotal.textContent = formatPrice(totalAmount);

  confirmationModal.classList.remove("hidden");
  newOrderBtn.focus();
});

function startNewOrder() {
  if (state.activeOrderUnsubscribe) {
    state.activeOrderUnsubscribe();
    state.activeOrderUnsubscribe = null;
  }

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

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !confirmationModal.classList.contains("hidden")) {
    startNewOrder();
  }
});

// 9. Connect to Shared Firebase Database (if configured)
async function connectSharedDatabase() {
  const result = DB.initDatabase("studentApp");
  if (!result.connected) {
    console.info("CampusBite running in local fallback mode:", result.reason);
    return;
  }

  state.isConnected = true;
  state.db = result.db;
  state.auth = result.auth;

  // Silently sign in student anonymously so orders are protected by ownerUid
  try {
    await DB.ensureStudentAuth(state.auth);
  } catch (error) {
    console.warn("Student anonymous sign-in failed:", error);
  }

  DB.subscribeMenu(
    state.db,
    (items) => {
      if (items.length > 0) {
        state.menuItems = items;
        renderMenu();
        renderOrderSummary();
      }
    },
    (err) => console.error("Menu sync error:", err)
  );

  DB.subscribeSlots(
    state.db,
    (slots) => {
      if (slots.length > 0) {
        state.pickupSlots = slots;
        renderTimeSlots();
        renderOrderSummary();
      }
    },
    (err) => console.error("Slots sync error:", err)
  );

  DB.subscribeSettings(
    state.db,
    (settings) => {
      state.canteenSettings = settings;
      renderKitchenStatus();
      renderOrderSummary();
    },
    (err) => console.error("Settings sync error:", err)
  );
}

// 10. Initial Page Render + Shared Database Connection
renderKitchenStatus();
renderMenu();
renderTimeSlots();
renderOrderSummary();
connectSharedDatabase();
