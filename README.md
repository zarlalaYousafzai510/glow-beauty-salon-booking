# Glow Beauty Salon Booking System

A responsive React-based booking interface for Glow Beauty Salon. Customers can explore salon services, view available staff, select an appointment date and time, and book appointments online.

## Features

- View available salon services and prices.
- View salon staff and their specializations.
- Select a service and preferred staff member.
- Choose an appointment date and time.
- Submit bookings through the Laravel REST API.
- Display successful booking messages.
- Show errors when a booking slot is unavailable.
- Responsive design for desktop and mobile devices.

## Technologies Used

- React.js
- Vite
- JavaScript
- Tailwind CSS
- Axios
- Laravel REST API
- MySQL

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/zarlalaYousafzai510/glow-beauty-salon-booking.git
```

### 2. Open the project folder

```bash
cd glow-beauty-salon-booking
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

`http://localhost:5173`

## Backend API

This frontend connects to a Laravel REST API.

The backend must be running for services, staff, and booking functionality to work.

API endpoints:

- `GET /api/services` – Fetch salon services.
- `GET /api/staff` – Fetch salon staff.
- `POST /api/bookings` – Create a new booking.

The API base URL is configured in `src/api.js`.

## Project Structure

```text
glow-salon-frontend/
│
├── public/
├── src/
│   ├── App.jsx
│   ├── api.js
│   ├── index.css
│   └── main.jsx
│
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## Developer

Developed as part of the Ezitech Full Stack Development Internship.