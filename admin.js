// ============================================================================
// CampusBite — Admin Dashboard JavaScript
// Protected by Firebase Authentication (Email/Password) + Firestore Rules
// ============================================================================

const DB = window.CampusBiteDB;

const adminState = {
  configured: false,
  connected: false,
  db: null,
  auth: null,
  unsubscribers: [],
  orders: [],
  menuItems: [...DB.DEFAULT_MENU_ITEMS],
  pickupSlots: [...DB.DEFAULT_PICKUP_SLOTS],
  settings: { ...DB.DEFAULT_CANTEEN_SETTINGS },
  activeTab: "orders",
  statusFilter: "All"
};

// DOM Elements
const dbStatusBadge = document.getElementById("dbStatusBadge");
const dbStatusText = document.getElementById("dbStatusText");
const adminUserEmail = document.getElementById("adminUserEmail");
const toggleKitchenBtn = document.getElementById("toggleKitchenBtn");
const adminSignOutBtn = document.getElementById("adminSignOutBtn");
const setupBanner = document.getElementById("setupBanner");
const setupReasonText = document.getElementById("setupReasonText");
const adminFeedback = document.getElementById("adminFeedback");

const adminLoginSection = document.getElementById("adminLoginSection");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminEmailInput = document.getElementById("adminEmail");
const adminPasswordInput = document.getElementById("adminPassword");
const adminAuthError = document.getElementById("adminAuthError");
const adminLoginBtn = document.getElementById("adminLoginBtn");
const notAdminNotice = document.getElementById("notAdminNotice");
const signedInEmailText = document.getElementById("signedInEmailText");
const signedInUidText = document.getElementById("signedInUidText");
const retrySignOutBtn = document.getElementById("retrySignOutBtn");
const adminDashboardContent = document.getElementById("adminDashboardContent");

const statTotalOrders = document.getElementById("statTotalOrders");
const statActiveOrders = document.getElementById("statActiveOrders");
const statReadyOrders = document.getElementById("statReadyOrders");
const statRevenue = document.getElementById("statRevenue");

const adminTabButtons = document.querySelectorAll("[data-admin-tab]");
const ordersPanel = document.getElementById("ordersPanel");
const menuPanel = document.getElementById("menuPanel");

const orderFilterChips = document.querySelectorAll("#orderStatusFilters .filter-chip");
const ordersList = document.getElementById("ordersList");
const adminMenuList = document.getElementById("adminMenuList");
const adminSlotsList = document.getElementById("adminSlotsList");

const addItemForm = document.getElementById("addItemForm");
const addItemSubmitBtn = document.getElementById("addItemSubmitBtn");
const newItemName = document.getElementById("newItemName");
const newItemCategory = document.getElementById("newItemCategory");
const newItemPrice = document.getElementById("newItemPrice");
const newItemPrepTime = document.getElementById("newItemPrepTime");
const newItemEmoji = document.getElementById("newItemEmoji");
const newItemDesc = document.getElementById("newItemDesc");

// Helpers
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function formatPrice(amount) {
  return `₹${amount}`;
}

function formatTimestamp(ts) {
  if (!ts) return "Just now";
  const date = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

let feedbackTimer = null;
function showFeedback(message, isError = false) {
  adminFeedback.textContent = message;
  adminFeedback.classList.remove("hidden", "error", "success");
  adminFeedback.classList.add(isError ? "error" : "success");

  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => {
    adminFeedback.classList.add("hidden");
  }, 4000);
}

function showAuthError(message) {
  adminAuthError.textContent = message;
  adminAuthError.classList.remove("hidden");
}

function clearAuthError() {
  adminAuthError.textContent = "";
  adminAuthError.classList.add("hidden");
}

function stopRealtimeListeners() {
  adminState.unsubscribers.forEach((unsub) => {
    if (typeof unsub === "function") unsub();
  });
  adminState.unsubscribers = [];
}

// Connection & Auth UI States
function setDatabaseConfiguredUI(configured, message) {
  adminState.configured = configured;

  if (!configured) {
    adminState.connected = false;
    dbStatusBadge.classList.add("disconnected");
    dbStatusText.textContent = "Database Not Connected";
    setupReasonText.textContent = message;
    setupBanner.classList.remove("hidden");

    adminLoginBtn.disabled = true;
    toggleKitchenBtn.classList.add("hidden");
    adminSignOutBtn.classList.add("hidden");
    adminUserEmail.classList.add("hidden");
    adminDashboardContent.classList.add("hidden");
    adminLoginSection.classList.remove("hidden");
  } else {
    setupBanner.classList.add("hidden");
    adminLoginBtn.disabled = false;
  }
}

function showSignedOutState() {
  stopRealtimeListeners();
  adminState.connected = false;
  adminState.orders = [];

  dbStatusBadge.classList.add("disconnected");
  dbStatusText.textContent = "Sign In Required";

  adminUserEmail.classList.add("hidden");
  toggleKitchenBtn.classList.add("hidden");
  adminSignOutBtn.classList.add("hidden");
  adminDashboardContent.classList.add("hidden");

  adminLoginSection.classList.remove("hidden");
  adminLoginForm.classList.remove("hidden");
  notAdminNotice.classList.add("hidden");
}

function showNotAdminState(user) {
  stopRealtimeListeners();
  adminState.connected = false;

  dbStatusBadge.classList.add("disconnected");
  dbStatusText.textContent = "Admin Access Required";

  adminUserEmail.classList.add("hidden");
  toggleKitchenBtn.classList.add("hidden");
  adminSignOutBtn.classList.add("hidden");
  adminDashboardContent.classList.add("hidden");

  adminLoginSection.classList.remove("hidden");
  adminLoginForm.classList.add("hidden");
  notAdminNotice.classList.remove("hidden");

  signedInEmailText.textContent = user.email || "Unknown account";
  signedInUidText.textContent = user.uid;
}

function showAuthorizedDashboard(user) {
  adminState.connected = true;

  dbStatusBadge.classList.remove("disconnected");
  dbStatusText.textContent = "Live Firestore Connected";

  adminUserEmail.textContent = user.email || "Admin";
  adminUserEmail.classList.remove("hidden");
  toggleKitchenBtn.classList.remove("hidden");
  toggleKitchenBtn.disabled = false;
  adminSignOutBtn.classList.remove("hidden");
  addItemSubmitBtn.disabled = false;

  adminLoginSection.classList.add("hidden");
  adminDashboardContent.classList.remove("hidden");
}

// Render Kitchen Open/Closed Button
function renderSettings() {
  const isOpen = adminState.settings.isOpen !== false;
  toggleKitchenBtn.textContent = isOpen ? "Kitchen: Open" : "Kitchen: Closed";
  toggleKitchenBtn.classList.toggle("btn-closed", !isOpen);
}

// Render Top Statistics Cards
function renderStats() {
  const orders = adminState.orders;
  const activeCount = orders.filter(
    (o) => o.status === "Pending" || o.status === "Preparing"
  ).length;
  const readyCount = orders.filter((o) => o.status === "Ready").length;
  const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

  statTotalOrders.textContent = orders.length;
  statActiveOrders.textContent = activeCount;
  statReadyOrders.textContent = readyCount;
  statRevenue.textContent = formatPrice(totalRevenue);
}

// Render Live Orders Queue
function renderOrders() {
  if (!adminState.connected) return;

  const filtered =
    adminState.statusFilter === "All"
      ? adminState.orders
      : adminState.orders.filter((o) => o.status === adminState.statusFilter);

  if (filtered.length === 0) {
    ordersList.innerHTML = `
      <div class="empty-state">
        <p class="empty-emoji" aria-hidden="true">📋</p>
        <h3>No ${adminState.statusFilter === "All" ? "" : escapeHtml(adminState.statusFilter) + " "}orders yet</h3>
        <p>New orders placed by students on <strong>index.html</strong> will appear here automatically.</p>
      </div>
    `;
    return;
  }

  ordersList.innerHTML = filtered
    .map((order) => {
      const status = order.status || "Pending";
      const statusSlug = status.toLowerCase();
      const itemsHtml = (order.items || [])
        .map(
          (item) => `
          <li>
            <span>${item.qty}× ${escapeHtml(item.name)}</span>
            <span>${formatPrice(item.price * item.qty)}</span>
          </li>
        `
        )
        .join("");

      return `
        <article class="order-ticket status-border-${statusSlug}">
          <div class="ticket-top">
            <div>
              <span class="ticket-token">${escapeHtml(order.token || "#SC-000")}</span>
              <h3 class="ticket-student">${escapeHtml(order.studentName || "Student")}</h3>
            </div>
            <span class="order-status-pill status-${statusSlug}">${escapeHtml(status)}</span>
          </div>

          <div class="ticket-meta">
            <span>🕒 Slot: <strong>${escapeHtml(order.slotTime || "ASAP")}</strong></span>
            <span>Ordered: ${escapeHtml(formatTimestamp(order.createdAt))}</span>
          </div>

          <ul class="ticket-items">
            ${itemsHtml}
          </ul>

          <div class="ticket-footer">
            <div class="ticket-total">
              <span>Total</span>
              <strong>${formatPrice(order.totalAmount || 0)}</strong>
            </div>

            <div class="ticket-actions">
              ${
                status === "Pending"
                  ? `<button class="btn btn-sm btn-secondary status-action-btn" data-id="${escapeHtml(order.id)}" data-next="Preparing" type="button">Start Preparing</button>`
                  : ""
              }
              ${
                status === "Pending" || status === "Preparing"
                  ? `<button class="btn btn-sm btn-primary status-action-btn" data-id="${escapeHtml(order.id)}" data-next="Ready" type="button">Mark Ready</button>`
                  : ""
              }
              ${
                status === "Ready"
                  ? `<button class="btn btn-sm btn-success status-action-btn" data-id="${escapeHtml(order.id)}" data-next="Completed" type="button">Complete Pickup</button>`
                  : ""
              }
              ${
                status === "Completed"
                  ? `<button class="btn btn-sm btn-secondary status-action-btn" data-id="${escapeHtml(order.id)}" data-next="Pending" type="button">Reopen</button>`
                  : ""
              }
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// Render Menu Items Manager
function renderAdminMenu() {
  const disabledAttr = adminState.connected ? "" : "disabled";

  adminMenuList.innerHTML = adminState.menuItems
    .map((item) => {
      const isAvailable = item.available !== false;
      return `
        <div class="admin-menu-row ${isAvailable ? "" : "row-sold-out"}" data-id="${escapeHtml(item.id)}" data-name="${escapeHtml(item.name)}">
          <div class="admin-menu-info">
            <span class="admin-emoji" aria-hidden="true">${escapeHtml(item.emoji || "🍽️")}</span>
            <div>
              <strong>${escapeHtml(item.name)}</strong>
              <span class="admin-item-cat">${escapeHtml(item.category)}</span>
            </div>
          </div>

          <div class="admin-menu-controls">
            <label class="inline-field">
              <span>₹</span>
              <input
                type="number"
                class="edit-price-input"
                min="1"
                value="${Number(item.price)}"
                aria-label="Price for ${escapeHtml(item.name)}"
                ${disabledAttr}
              />
            </label>

            <label class="inline-field">
              <span>⏱</span>
              <input
                type="text"
                class="edit-prep-input"
                value="${escapeHtml(item.prepTime || "10 min")}"
                aria-label="Prep time for ${escapeHtml(item.name)}"
                ${disabledAttr}
              />
            </label>

            <button class="btn btn-sm btn-secondary save-item-btn" type="button" ${disabledAttr}>
              Save
            </button>

            <button
              class="btn btn-sm ${isAvailable ? "btn-avail" : "btn-soldout"} toggle-avail-btn"
              data-available="${isAvailable}"
              type="button"
              ${disabledAttr}
            >
              ${isAvailable ? "Available" : "Sold Out"}
            </button>

            <button
              class="btn btn-sm btn-delete delete-item-btn"
              type="button"
              title="Remove item from menu"
              ${disabledAttr}
            >
              Delete
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

// Render Pickup Slots Manager
function renderAdminSlots() {
  const disabledAttr = adminState.connected ? "" : "disabled";

  adminSlotsList.innerHTML = adminState.pickupSlots
    .map((slot) => {
      const isEnabled = slot.enabled !== false;
      return `
        <div class="admin-slot-row">
          <div>
            <strong>${escapeHtml(slot.time)}</strong>
            <span class="slot-tag">${escapeHtml(slot.tag)}</span>
          </div>
          <button
            type="button"
            class="btn btn-sm ${isEnabled ? "btn-avail" : "btn-soldout"} toggle-slot-btn"
            data-slot-id="${escapeHtml(slot.id)}"
            data-enabled="${isEnabled}"
            ${disabledAttr}
          >
            ${isEnabled ? "Enabled" : "Paused"}
          </button>
        </div>
      `;
    })
    .join("");
}

// Tab Switching
adminTabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.adminTab;
    adminState.activeTab = target;

    adminTabButtons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });

    ordersPanel.classList.toggle("hidden", target !== "orders");
    menuPanel.classList.toggle("hidden", target !== "menu");
  });
});

// Order Status Filter Chips
orderFilterChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    adminState.statusFilter = chip.dataset.status;
    orderFilterChips.forEach((c) => c.classList.toggle("active", c === chip));
    renderOrders();
  });
});

// Admin Login Form Submit
adminLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!adminState.configured || !adminState.auth) return;

  const email = adminEmailInput.value.trim();
  const password = adminPasswordInput.value;
  if (!email || !password) {
    showAuthError("Please enter both your admin email and password.");
    return;
  }

  clearAuthError();
  adminLoginBtn.disabled = true;
  adminLoginBtn.textContent = "Signing in...";

  try {
    await adminState.auth.signInWithEmailAndPassword(email, password);
    adminPasswordInput.value = "";
  } catch (error) {
    let message = error.message;
    if (
      error.code === "auth/invalid-credential" ||
      error.code === "auth/wrong-password" ||
      error.code === "auth/user-not-found"
    ) {
      message = "Incorrect email or password. Please check your admin credentials in Firebase Authentication.";
    } else if (error.code === "auth/operation-not-allowed") {
      message = "Email/Password sign-in is not enabled yet in Firebase Authentication.";
    }
    showAuthError(message);
  } finally {
    adminLoginBtn.disabled = false;
    adminLoginBtn.textContent = "Sign In to Dashboard";
  }
});

// Sign Out Handlers
async function handleSignOut() {
  if (!adminState.auth) return;
  try {
    await adminState.auth.signOut();
  } catch (error) {
    showFeedback(`Sign out error: ${error.message}`, true);
  }
}

adminSignOutBtn.addEventListener("click", handleSignOut);
retrySignOutBtn.addEventListener("click", handleSignOut);

// Update Order Status
ordersList.addEventListener("click", async (event) => {
  const btn = event.target.closest(".status-action-btn");
  if (!btn || !adminState.connected) return;

  const orderId = btn.dataset.id;
  const nextStatus = btn.dataset.next;
  btn.disabled = true;

  try {
    await DB.updateOrderStatus(adminState.db, orderId, nextStatus);
    showFeedback(`Order updated to "${nextStatus}".`);
  } catch (error) {
    showFeedback(`Failed to update order: ${error.message}`, true);
    btn.disabled = false;
  }
});

// Save Item Price/Prep, Toggle Availability, or Delete Item
adminMenuList.addEventListener("click", async (event) => {
  if (!adminState.connected) return;

  const row = event.target.closest(".admin-menu-row");
  if (!row) return;
  const itemId = row.dataset.id;
  const itemName = row.dataset.name;

  const saveBtn = event.target.closest(".save-item-btn");
  if (saveBtn) {
    const priceVal = Number(row.querySelector(".edit-price-input").value);
    const prepVal = row.querySelector(".edit-prep-input").value.trim();

    if (!priceVal || priceVal < 1) {
      showFeedback("Please enter a valid price greater than 0.", true);
      return;
    }

    saveBtn.disabled = true;
    try {
      await DB.updateMenuItem(adminState.db, itemId, {
        price: priceVal,
        prepTime: prepVal || "10 min"
      });
      showFeedback("Menu item updated! Student menu synced.");
    } catch (error) {
      showFeedback(`Could not update item: ${error.message}`, true);
    } finally {
      saveBtn.disabled = false;
    }
    return;
  }

  const availBtn = event.target.closest(".toggle-avail-btn");
  if (availBtn) {
    const currentlyAvailable = availBtn.dataset.available === "true";
    availBtn.disabled = true;
    try {
      await DB.updateMenuItem(adminState.db, itemId, {
        available: !currentlyAvailable
      });
      showFeedback(
        !currentlyAvailable ? "Item marked Available." : "Item marked Sold Out."
      );
    } catch (error) {
      showFeedback(`Could not toggle availability: ${error.message}`, true);
      availBtn.disabled = false;
    }
    return;
  }

  const deleteBtn = event.target.closest(".delete-item-btn");
  if (deleteBtn) {
    const confirmed = window.confirm(
      `Remove "${itemName}" from the canteen menu? Students will no longer see it.`
    );
    if (!confirmed) return;

    deleteBtn.disabled = true;
    try {
      await DB.deleteMenuItem(adminState.db, itemId);
      showFeedback(`"${itemName}" removed from menu.`);
    } catch (error) {
      showFeedback(`Could not delete item: ${error.message}`, true);
      deleteBtn.disabled = false;
    }
  }
});

// Add New Food Item
addItemForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!adminState.connected) return;

  const name = newItemName.value.trim();
  const category = newItemCategory.value;
  const price = Number(newItemPrice.value);
  const prepTime = newItemPrepTime.value.trim() || "10 min";
  const emoji = newItemEmoji.value.trim() || "🍽️";
  const description = newItemDesc.value.trim();

  if (!name || !price || price < 1 || !description) {
    showFeedback("Please fill in item name, valid price, and description.", true);
    return;
  }

  addItemSubmitBtn.disabled = true;
  addItemSubmitBtn.textContent = "Adding...";

  try {
    await DB.addMenuItem(adminState.db, {
      name,
      category,
      price,
      prepTime,
      emoji,
      description
    });
    addItemForm.reset();
    newItemPrepTime.value = "10 min";
    newItemEmoji.value = "🍽️";
    showFeedback(`"${name}" added to the live menu!`);
  } catch (error) {
    showFeedback(`Could not add item: ${error.message}`, true);
  } finally {
    addItemSubmitBtn.disabled = false;
    addItemSubmitBtn.textContent = "+ Add to Menu";
  }
});

// Toggle Pickup Slot Enabled/Paused
adminSlotsList.addEventListener("click", async (event) => {
  const btn = event.target.closest(".toggle-slot-btn");
  if (!btn || !adminState.connected) return;

  const slotId = btn.dataset.slotId;
  const currentlyEnabled = btn.dataset.enabled === "true";
  btn.disabled = true;

  try {
    await DB.togglePickupSlot(adminState.db, slotId, !currentlyEnabled);
    showFeedback(
      !currentlyEnabled ? "Pickup slot enabled." : "Pickup slot paused."
    );
  } catch (error) {
    showFeedback(`Could not update slot: ${error.message}`, true);
    btn.disabled = false;
  }
});

// Toggle Kitchen Open/Closed
toggleKitchenBtn.addEventListener("click", async () => {
  if (!adminState.connected) return;
  const currentlyOpen = adminState.settings.isOpen !== false;
  toggleKitchenBtn.disabled = true;

  try {
    await DB.updateCanteenSettings(adminState.db, { isOpen: !currentlyOpen });
    showFeedback(
      !currentlyOpen ? "Canteen kitchen is now OPEN." : "Canteen kitchen is now CLOSED."
    );
  } catch (error) {
    showFeedback(`Could not update kitchen status: ${error.message}`, true);
  } finally {
    toggleKitchenBtn.disabled = false;
  }
});

// Start real-time Firestore listeners once admin is authenticated & verified
async function startAuthorizedSession(user) {
  try {
    const isAdmin = await DB.checkIsAdmin(adminState.db, user.uid);
    if (!isAdmin) {
      showNotAdminState(user);
      return;
    }

    await DB.seedDefaultsIfEmpty(adminState.db);
    showAuthorizedDashboard(user);

    stopRealtimeListeners();
    adminState.unsubscribers.push(
      DB.subscribeOrders(
        adminState.db,
        (orders) => {
          adminState.orders = orders;
          renderStats();
          renderOrders();
        },
        (err) => showFeedback(`Order sync error: ${err.message}`, true)
      ),
      DB.subscribeMenu(
        adminState.db,
        (items) => {
          if (items.length > 0) {
            adminState.menuItems = items;
            renderAdminMenu();
          }
        },
        (err) => showFeedback(`Menu sync error: ${err.message}`, true)
      ),
      DB.subscribeSlots(
        adminState.db,
        (slots) => {
          if (slots.length > 0) {
            adminState.pickupSlots = slots;
            renderAdminSlots();
          }
        },
        (err) => showFeedback(`Slots sync error: ${err.message}`, true)
      ),
      DB.subscribeSettings(
        adminState.db,
        (settings) => {
          adminState.settings = settings;
          renderSettings();
        },
        (err) => showFeedback(`Settings sync error: ${err.message}`, true)
      )
    );
  } catch (error) {
    showFeedback(
      `Firestore access error: ${error.message}. Ensure firestore.rules are published.`,
      true
    );
    showSignedOutState();
  }
}

// Initialize Admin Portal
function initAdminDashboard() {
  const result = DB.initDatabase("adminApp");

  if (!result.connected) {
    setDatabaseConfiguredUI(false, result.reason);
    return;
  }

  setDatabaseConfiguredUI(true);
  adminState.db = result.db;
  adminState.auth = result.auth;

  // Watch Firebase Authentication state
  adminState.auth.onAuthStateChanged((user) => {
    if (!user || user.isAnonymous) {
      showSignedOutState();
    } else {
      startAuthorizedSession(user);
    }
  });
}

initAdminDashboard();
