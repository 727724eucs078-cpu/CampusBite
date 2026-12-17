# CampusBite – Complete Full-Stack Campus Canteen Ordering App

A complete student project with:
- React Native + Expo mobile application
- Express + Node.js REST API
- MongoDB + Mongoose database
- JWT-based student/admin authentication
- Food menu, search and category filters
- Cart, checkout and order history
- Admin menu and order management
- Demo mode for frontend testing without a backend

## 1. Requirements
- Node.js 20 LTS or newer
- npm
- MongoDB Community Server or MongoDB Atlas
- Expo Go on your phone (optional), or Android Studio emulator

## 2. Project folders
- `mobile/` – Expo React Native application
- `server/` – Express API and MongoDB models

## 3. Start the backend
Open a terminal:

```bash
cd server
cp .env.example .env
npm install
```

Edit `server/.env` and set `MONGODB_URI` and a long `JWT_SECRET`.

Start MongoDB locally first, or use a MongoDB Atlas connection string.

Seed sample food items:

```bash
npm run seed
```

Start the API:

```bash
npm run dev
```

API health check: `http://localhost:5000/api/health`

### Create an admin account
Register a normal account through the app or API, then promote it in MongoDB:
- Open the `users` collection.
- Find your user document.
- Change `role` from `student` to `admin`.

Never expose the MongoDB URI or JWT secret in the mobile app.

## 4. Start the mobile app
Open another terminal:

```bash
cd mobile
npm install
```

Create `mobile/.env` from `.env.example`.

Set `EXPO_PUBLIC_API_URL`:
- iOS simulator: `http://localhost:5000/api`
- Android emulator: `http://10.0.2.2:5000/api`
- Physical phone: `http://YOUR_MAC_LAN_IP:5000/api`

For physical phone testing, the phone and Mac must be on the same Wi-Fi. Find your Mac IP in System Settings > Wi-Fi > Details, or run `ipconfig getifaddr en0`.

Start Expo:

```bash
npx expo start
```

Scan the QR code with Expo Go.

## 5. Demo mode
If the backend is not running, the app starts in local demo mode with sample menu items. In demo mode, cart and demo orders are stored only in app memory and are not sent to MongoDB. To use real authentication and persistent orders, start the server and set the correct API URL.

## 6. Main API endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/foods`
- `POST /api/foods` (admin)
- `PUT /api/foods/:id` (admin)
- `DELETE /api/foods/:id` (admin)
- `POST /api/orders`
- `GET /api/orders/my`
- `GET /api/orders` (admin)
- `PATCH /api/orders/:id/status` (admin)

## 7. Important project notes
- Checkout is cash-at-counter / pay-at-pickup demonstration only. No real payment gateway is connected.
- This is an academic starter project, not a production-ready food commerce system.
- Before public deployment, add rate limiting, stronger validation, HTTPS, secure secret management, audit logs, backups, and production-grade authorization.
