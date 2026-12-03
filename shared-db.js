// ============================================================================
// CampusBite — Shared Database & Auth Helper (Firebase Auth + Firestore)
// Used by both the Student Website (index.html) and Admin Dashboard (admin.html)
// ============================================================================

(function (global) {
  // Default Menu Data (preserves all 12 original student website items)
  const DEFAULT_MENU_ITEMS = [
    // Snacks
    {
      id: "1",
      sortOrder: 1,
      name: "Crispy Veg Samosa (2 pcs)",
      category: "Snacks",
      price: 30,
      prepTime: "5 min",
      emoji: "🥟",
      description: "Golden pastry stuffed with spiced potatoes, served with mint chutney.",
      available: true
    },
    {
      id: "2",
      sortOrder: 2,
      name: "Masala Maggi Bowl",
      category: "Snacks",
      price: 45,
      prepTime: "8 min",
      emoji: "🍜",
      description: "Hot classic campus-style Maggi cooked with veggies and butter.",
      available: true
    },
    {
      id: "3",
      sortOrder: 3,
      name: "Grilled Cheese Sandwich",
      category: "Snacks",
      price: 60,
      prepTime: "8 min",
      emoji: "🥪",
      description: "Toasted bread layered with melted cheddar, sweet corn, and herbs.",
      available: true
    },
    {
      id: "4",
      sortOrder: 4,
      name: "Paneer Kathi Roll",
      category: "Snacks",
      price: 85,
      prepTime: "10 min",
      emoji: "🌯",
      description: "Soft paratha wrapped around smoky paneer cubes and crunchy onions.",
      available: true
    },

    // Meals
    {
      id: "5",
      sortOrder: 5,
      name: "Veg Biryani Bowl",
      category: "Meals",
      price: 110,
      prepTime: "12 min",
      emoji: "🍛",
      description: "Fragrant basmati rice cooked with mixed vegetables and cool raita.",
      available: true
    },
    {
      id: "6",
      sortOrder: 6,
      name: "Chole Bhature Combo",
      category: "Meals",
      price: 95,
      prepTime: "10 min",
      emoji: "🫓",
      description: "Spicy Amritsari chickpeas served with two fluffy bhature & pickle.",
      available: true
    },
    {
      id: "7",
      sortOrder: 7,
      name: "Rajma Chawal Box",
      category: "Meals",
      price: 90,
      prepTime: "10 min",
      emoji: "🍲",
      description: "Comforting homestyle red kidney bean curry over steamed rice.",
      available: true
    },
    {
      id: "8",
      sortOrder: 8,
      name: "Mini Veg Thali",
      category: "Meals",
      price: 130,
      prepTime: "12 min",
      emoji: "🍽️",
      description: "Dal, seasonal sabzi, 2 rotis, jeera rice, and gulab jamun.",
      available: true
    },

    // Drinks
    {
      id: "9",
      sortOrder: 9,
      name: "Classic Cold Coffee",
      category: "Drinks",
      price: 55,
      prepTime: "5 min",
      emoji: "🧋",
      description: "Chilled creamy blended coffee topped with chocolate drizzle.",
      available: true
    },
    {
      id: "10",
      sortOrder: 10,
      name: "Fresh Lime Soda",
      category: "Drinks",
      price: 35,
      prepTime: "3 min",
      emoji: "🍋",
      description: "Sparkling sweet & salted nimbu pani to refresh between classes.",
      available: true
    },
    {
      id: "11",
      sortOrder: 11,
      name: "Hot Masala Chai",
      category: "Drinks",
      price: 20,
      prepTime: "4 min",
      emoji: "☕",
      description: "Freshly brewed ginger-cardamom milk tea.",
      available: true
    },
    {
      id: "12",
      sortOrder: 12,
      name: "Mango Lassi",
      category: "Drinks",
      price: 50,
      prepTime: "4 min",
      emoji: "🥭",
      description: "Thick chilled yogurt smoothie blended with sweet Alphonso mango.",
      available: true
    }
  ];

  // Default Pickup Time Slots (preserves all 6 original slots)
  const DEFAULT_PICKUP_SLOTS = [
    { id: "asap", sortOrder: 1, time: "ASAP (10–12 min)", tag: "Express counter", enabled: true },
    { id: "1030", sortOrder: 2, time: "10:30 AM", tag: "Morning break", enabled: true },
    { id: "1230", sortOrder: 3, time: "12:30 PM", tag: "Lunch slot 1", enabled: true },
    { id: "1315", sortOrder: 4, time: "01:15 PM", tag: "Lunch slot 2", enabled: true },
    { id: "1530", sortOrder: 5, time: "03:30 PM", tag: "Afternoon break", enabled: true },
    { id: "1645", sortOrder: 6, time: "04:45 PM", tag: "Evening snack", enabled: true }
  ];

  const DEFAULT_CANTEEN_SETTINGS = {
    isOpen: true,
    hoursText: "8:00 AM – 6:00 PM"
  };

  // Check whether firebase-config.js has real values (not placeholders)
  function isFirebaseConfigured() {
    const cfg = global.FIREBASE_CONFIG;
    if (!cfg || typeof cfg !== "object") return false;

    const requiredKeys = ["apiKey", "authDomain", "projectId", "appId"];
    return requiredKeys.every((key) => {
      const value = cfg[key];
      return (
        typeof value === "string" &&
        value.trim().length > 0 &&
        !value.includes("YOUR_") &&
        !value.includes("PLACEHOLDER")
      );
    });
  }

  // Initialize Firebase + Firestore + Auth ONLY when real config is present.
  // Passing a distinct appName (e.g. "adminApp" vs default) keeps student and
  // admin auth sessions separate if both pages are open in the same browser.
  function initDatabase(appName) {
    if (!isFirebaseConfigured()) {
      return {
        connected: false,
        reason: "Firebase config is using placeholder values in firebase-config.js."
      };
    }

    if (
      typeof global.firebase === "undefined" ||
      typeof global.firebase.firestore !== "function" ||
      typeof global.firebase.auth !== "function"
    ) {
      return {
        connected: false,
        reason: "Firebase Auth/Firestore SDK scripts could not be loaded (check internet connection)."
      };
    }

    try {
      const targetName = appName || "[DEFAULT]";
      const existing = global.firebase.apps.find((a) => a.name === targetName);
      const app = existing
        ? existing
        : appName
          ? global.firebase.initializeApp(global.FIREBASE_CONFIG, appName)
          : global.firebase.initializeApp(global.FIREBASE_CONFIG);

      return {
        connected: true,
        app,
        db: app.firestore(),
        auth: app.auth()
      };
    } catch (error) {
      return {
        connected: false,
        reason: error.message || "Failed to initialize Firebase."
      };
    }
  }

  // Ensure the student has an anonymous Firebase Auth session (no login form needed)
  async function ensureStudentAuth(auth) {
    if (auth.currentUser) {
      return auth.currentUser;
    }
    const credential = await auth.signInAnonymously();
    return credential.user;
  }

  // Verify whether a signed-in user UID exists in the "admins" collection
  async function checkIsAdmin(db, uid) {
    if (!uid) return false;
    const adminDoc = await db.collection("admins").doc(String(uid)).get();
    return adminDoc.exists;
  }

  // Seed initial menu, pickup slots, and settings into Firestore (admin only)
  async function seedDefaultsIfEmpty(db) {
    const menuRef = db.collection("menu_items");
    const menuSnap = await menuRef.limit(1).get();
    if (menuSnap.empty) {
      const batch = db.batch();
      DEFAULT_MENU_ITEMS.forEach((item) => {
        const { id, ...data } = item;
        batch.set(menuRef.doc(id), data);
      });
      await batch.commit();
    }

    const slotsRef = db.collection("pickup_slots");
    const slotsSnap = await slotsRef.limit(1).get();
    if (slotsSnap.empty) {
      const batch = db.batch();
      DEFAULT_PICKUP_SLOTS.forEach((slot) => {
        const { id, ...data } = slot;
        batch.set(slotsRef.doc(id), data);
      });
      await batch.commit();
    }

    const settingsRef = db.collection("settings").doc("canteen");
    const settingsSnap = await settingsRef.get();
    if (!settingsSnap.exists) {
      await settingsRef.set(DEFAULT_CANTEEN_SETTINGS);
    }
  }

  // Real-time listeners
  function subscribeMenu(db, onUpdate, onError) {
    return db.collection("menu_items").onSnapshot(
      (snapshot) => {
        const items = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        }));
        items.sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999));
        onUpdate(items);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  }

  function subscribeSlots(db, onUpdate, onError) {
    return db.collection("pickup_slots").onSnapshot(
      (snapshot) => {
        const slots = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        }));
        slots.sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999));
        onUpdate(slots);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  }

  function subscribeSettings(db, onUpdate, onError) {
    return db
      .collection("settings")
      .doc("canteen")
      .onSnapshot(
        (doc) => {
          if (doc.exists) {
            onUpdate({ ...DEFAULT_CANTEEN_SETTINGS, ...doc.data() });
          } else {
            onUpdate({ ...DEFAULT_CANTEEN_SETTINGS });
          }
        },
        (err) => {
          if (onError) onError(err);
        }
      );
  }

  function subscribeOrders(db, onUpdate, onError) {
    return db
      .collection("orders")
      .orderBy("createdAt", "desc")
      .onSnapshot(
        (snapshot) => {
          const orders = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data()
          }));
          onUpdate(orders);
        },
        (err) => {
          if (onError) onError(err);
        }
      );
  }

  // Database Write Operations
  async function createOrder(db, auth, orderData) {
    const user = await ensureStudentAuth(auth);
    const docRef = await db.collection("orders").add({
      ...orderData,
      ownerUid: user.uid,
      status: "Pending",
      createdAt: global.firebase.firestore.FieldValue.serverTimestamp()
    });
    return docRef.id;
  }

  async function updateOrderStatus(db, orderId, newStatus) {
    await db.collection("orders").doc(String(orderId)).update({
      status: newStatus
    });
  }

  async function addMenuItem(db, itemData) {
    const docRef = await db.collection("menu_items").add({
      ...itemData,
      sortOrder: Date.now(),
      available: true
    });
    return docRef.id;
  }

  async function updateMenuItem(db, itemId, updates) {
    await db.collection("menu_items").doc(String(itemId)).update(updates);
  }

  async function deleteMenuItem(db, itemId) {
    await db.collection("menu_items").doc(String(itemId)).delete();
  }

  async function togglePickupSlot(db, slotId, enabled) {
    await db.collection("pickup_slots").doc(String(slotId)).update({
      enabled: Boolean(enabled)
    });
  }

  async function updateCanteenSettings(db, updates) {
    await db.collection("settings").doc("canteen").set(updates, { merge: true });
  }

  global.CampusBiteDB = {
    DEFAULT_MENU_ITEMS,
    DEFAULT_PICKUP_SLOTS,
    DEFAULT_CANTEEN_SETTINGS,
    isFirebaseConfigured,
    initDatabase,
    ensureStudentAuth,
    checkIsAdmin,
    seedDefaultsIfEmpty,
    subscribeMenu,
    subscribeSlots,
    subscribeSettings,
    subscribeOrders,
    createOrder,
    updateOrderStatus,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    togglePickupSlot,
    updateCanteenSettings
  };
})(window);
