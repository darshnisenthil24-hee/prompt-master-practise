# CampusBite — Firebase Authentication & Firestore Security Setup Guide

Follow these simple steps to connect and secure your **Student Website (`index.html`)** and **Admin Dashboard (`admin.html`)** using Firebase Authentication and Firestore Security Rules.

---

## Step 1: Create Your Free Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/) and sign in with your Google account.
2. Click **Create a project** (or **Add project**).
3. Enter a project name (for example, `campusbite-canteen`) and click **Continue**.
4. You can turn **off** Google Analytics and click **Create project**.

---

## Step 2: Add Your Web App & Paste `firebaseConfig`

1. On your Firebase project home screen, click the **Web icon (`</>`)**.
2. Enter an app nickname (for example, `CampusBite Web`) and click **Register app**.
3. Copy the `firebaseConfig` object (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
4. Open **`firebase-config.js`** in your project folder and replace the `"YOUR_..."` placeholders with your real values.
5. Save `firebase-config.js`.

---

## Step 3: Turn On Firebase Authentication (For Admin & Students)

1. In the left sidebar, click **Build** → **Authentication** → **Get started**.
2. Open the **Sign-in method** tab and enable **two** providers:
   - **Email/Password**: Click **Email/Password** → toggle **Enable** → **Save**. *(Used by the Canteen Admin to sign in securely on `admin.html`.)*
   - **Anonymous**: Click **Add new provider** → choose **Anonymous** → toggle **Enable** → **Save**. *(Used silently in the background on `index.html` so each student gets a private session ID for their own orders without needing to create an account.)*

---

## Step 4: Create Your Admin User Account

1. Still inside **Authentication**, click the **Users** tab.
2. Click **Add user**.
3. Enter the Canteen Admin's email (for example, `admin@college.edu`) and a strong password, then click **Add user**.
4. Look at the new user row in the table and **copy the User UID** (it looks like a random string such as `xYz123AbC...`). You will need this in Step 6.

---

## Step 5: Create Firestore in Production Mode & Publish Security Rules

1. In the left sidebar, click **Build** → **Firestore Database** → **Create database**.
2. Choose a location near you (for example, `asia-south1`) and click **Next**.
3. Select **Start in production mode** (locked by default — do **not** use insecure test mode) and click **Create**.
4. Open the **Rules** tab at the top of Firestore Database.
5. Open **`firestore.rules`** from your project folder, copy all of its contents, paste them into the Firebase Console Rules editor, and click **Publish**.

### What These Rules Enforce
- **Menu, Pickup Slots, and Kitchen Status:** Anyone can view them, but **only the signed-in admin** can add, edit, mark Sold Out, pause slots, or delete items.
- **Student Orders:** Students can create an order tagged with their own private `ownerUid`, and read **only their own order** status. Students **cannot** list or read other students' orders, and **cannot** alter order prices or statuses.
- **Admin Access:** Only accounts whose UID is stored in the `admins` collection can view all orders or manage the menu.

---

## Step 6: Register Your Admin UID in Firestore

1. Go to **Firestore Database** → **Data** tab.
2. Click **Start collection**.
3. For **Collection ID**, type: `admins` and click **Next**.
4. For **Document ID**, paste the **User UID** you copied in Step 4.
5. Add a field:
   - Field: `role`
   - Type: `string`
   - Value: `admin`
6. Click **Save**.

---

## Step 7: How to Test Security & Functionality

1. **Test Admin Login & Seeding:**
   - Open `admin.html`. You will see the **Canteen Admin Sign In** screen (orders and controls stay hidden until signed in).
   - Sign in with the admin email and password from Step 4.
   - The badge turns green (**`Live Firestore Connected`**), and your 12 original food items + 6 pickup slots are automatically added to Firestore if the database was empty.
2. **Test Student Ordering (`index.html`):**
   - Open `index.html` in another tab (or on a student's phone).
   - Browse categories, search, add items, pick a slot, and click **Place Order**.
   - The order appears live on `admin.html`, and when the admin clicks **Start Preparing** or **Mark Ready**, the confirmation modal on `index.html` updates in real time.
3. **Test Menu Management:**
   - In `admin.html` → **Menu & Pickup Slots**, edit a price, mark an item **Sold Out**, add a new item, or delete an item you added. Check `index.html` to see it sync immediately.
4. **Verify Privacy & Security:**
   - If you sign in on `admin.html` with a non-admin account (whose UID is not in `admins`), access is denied and the dashboard stays hidden.
   - Students on `index.html` cannot list `orders` or edit `menu_items`.
