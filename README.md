# 💬 Tars Live Chat

A full-stack real-time chat application built with **Next.js, Clerk, and Convex**.

This project demonstrates authentication, real-time messaging, presence tracking, and modern production deployment.

---

## 🚀 Live Demo

👉 [https://tars-live-chat-six.vercel.app/](https://tars-live-chat-six.vercel.app/)

---

## 🛠 Tech Stack

* **Frontend:** Next.js 16 (App Router)
* **Backend:** Convex (Realtime Database + Server Functions)
* **Authentication:** Clerk
* **Styling:** Tailwind CSS
* **Deployment:** Vercel

---

## ✨ Features

### 🔐 Authentication

* Secure login & signup using Clerk
* Session handling
* Protected chat routes

### 💬 Real-Time Messaging

* Instant message updates
* Auto-scroll to latest message
* Message timestamps
* Empty state handling

### 🟢 Presence System

* Online indicator
* Offline detection (tab switch, logout, browser close)
* Last seen display

### 🔔 Smart UX

* Unread message badge
* Typing indicator
* Search users
* Responsive layout (Mobile + Desktop)

---

## 📂 Project Structure

```
convex/        → Backend (schema, queries, mutations)
src/app/       → Frontend (UI & chat components)
```

---

# 🧑‍💻 Running This Project Locally

If you want to install and use this project locally, follow these steps:

---

## 1️⃣ Clone the Repository

```bash
git clone https://github.com/Ashubegum-11/tars-live-chat.git
cd tars-live-chat
```

---

## 2️⃣ Install Dependencies

```bash
npm install
```

---

## 3️⃣ Setup Environment Variables

Create a file in the root directory:

```
.env.local
```

Add the following:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
NEXT_PUBLIC_CONVEX_URL=your_convex_url
```

You can get:

* Clerk keys → Clerk Dashboard → API Keys
* Convex URL → After running `npx convex deploy`

---

## 4️⃣ Run Convex Backend

```bash
npx convex dev
```

---

## 5️⃣ Start Development Server

```bash
npm run dev
```

App will run at:

```
http://localhost:3000
```

---

# 🚀 Deploying This Project

## Deploy Frontend (Vercel)

1. Push code to GitHub
2. Import project in Vercel
3. Add Environment Variables in Vercel:

   * `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   * `CLERK_SECRET_KEY`
   * `NEXT_PUBLIC_CONVEX_URL`
4. Click Deploy

---

## Deploy Backend (Convex)

```bash
npx convex deploy
```

Copy the production Convex URL and update:

```
NEXT_PUBLIC_CONVEX_URL
```

---

# 🧠 Architecture Overview

1. Clerk handles authentication.
2. On login, user is created or updated in Convex.
3. Conversations are stored in Convex.
4. Messages update in real-time using Convex subscriptions.
5. Presence is handled using visibility and unload browser events.

---

# 🎯 Assignment Goals Covered

* Authentication
* Real-time messaging
* Online/Offline detection
* Typing indicator
* Unread badge
* Smart scroll
* Responsive UI
* Production deployment

---

# 👩‍💻 Author

**Ashu Begum**
GitHub: [https://github.com/Ashubegum-11](https://github.com/Ashubegum-11)
