# ✈️ SkyPass — Plane Ticketing System

SkyPass is a modern, web-based aviation flight network and ticketing application. It leverages a classic Model-View-Controller (MVC) architecture, MongoDB backend, server-side EJS layouts, and an interactive 3D Globe visualizer powered by Three.js.

---

## 🌟 Key Features

* **3D Interactive Globe Visualizer**:
  * Displays a gorgeous 3D rendering of the earth showing active flights, arc connections, and airport codes.
  * Transitions dynamically to a clouds-and-airplane view during the flight booking flow.
  * Optimized for maximum performance (60 FPS rendering) by utilizing custom procedural toy planes.

* **Live & Fallback Flight Search Engine**:
  * Connects to the **Aviationstack API** to retrieve live flight records.
  * Integrates a cache-first approach that checks local database records or static JSON caches (`cached_flights.json`) before making external HTTP requests.
  * Falls back to a simulated network of 56 flight routes across 25 global airport hubs (including `JNB`, `CPT`, `LHR`, `JFK`, and `NRT`) if API credentials are not set.

* **Transactional Booking Engine**:
  * Utilizes Mongoose database sessions and transactions to ensure atomic check-and-decrement seat allocation.
  * Prevents concurrent race conditions (overbooking) by enforcing MongoDB filter constraints (`availableSeats > 0`).
  * Deducts ticket prices from simulated user wallets and refunds `60%` on cancellations.

* **API Logging & Security**:
  * A custom logging middleware automatically captures incoming API queries (headers, body, query, and IP) and writes them to unique `.txt` files under the `api_requests/` directory.
  * Passwords are safely hashed using `bcryptjs` pre-save schemas.
  * Local paths are cleanly decoupled through `.env` variables.

---

## 🛠️ Tech Stack
* **Frontend**: HTML5, EJS Templating (`express-ejs-layouts`), CSS3, Three.js
* **Backend**: Node.js, Express.js
* **Database**: MongoDB & Mongoose (supports `mongodb-memory-server` replica sets for zero-config local development)
* **Auth & Security**: JSON Web Tokens (JWT), BcryptJS

---

## 🚀 Getting Started

### 1. Configuration
Create a `.env` file in the root of the project:
```env
PORT=2015
MONGO_URI=mongodb://localhost:27017/planeticketing
AVIATIONSTACK_ACCESS_KEY=your_aviationstack_access_key
ASSET_SOURCE_DIR=path_to_assets
```
*(Note: If `MONGO_URI` is left undefined, the project automatically spins up a local in-memory Mongo database replica set for development.)*

### 2. Install & Start
```bash
# Install dependencies
npm install

# Start the server (with hot reload watch)
npm run dev
```

Open your browser to `http://localhost:2015`.

---

## 🎨 Credits
* **3D plane model** created and provided by **cessna_152**.
