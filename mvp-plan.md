# MVP Plan: Emergency Service Request App

## Description
A mobile-first web app where users submit emergency service requests with photo uploads, track assigned technicians in real-time on a map, receive and accept quotes, pay via mobile money, and rate technicians.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Emergency request submission — form with issue description, category selection, and multi-photo upload for issue and ID proof
2. Real-time technician tracking — live map (Leaflet.js) showing assigned technician's simulated GPS movement toward user location
3. Quote reception & acceptance — technician sends quote with breakdown; user accepts or declines with one tap
4. Mobile money payment — payment screen supporting MTN, Telecel, and Airtel Tigo with phone number entry and mock confirmation flow
5. Technician rating — post-service star rating and comment submitted after job completion

## Pages
- Home / New Request
- My Requests
- Track Technician
- Quote & Payment
- Rate Technician

## API Endpoints
- POST /api/requests — create emergency service request
- GET /api/requests — list all requests for user
- GET /api/requests/:id — get request details with status
- POST /api/requests/:id/photos — upload issue/ID photos
- GET /api/technicians/:id/location — get technician GPS coordinates
- POST /api/requests/:id/quote — technician submits a quote
- PUT /api/requests/:id/quote/accept — user accepts quote
- POST /api/requests/:id/payment — initiate mobile money payment
- POST /api/requests/:id/rating — submit technician rating and comment

## Data Models
### Request
Fields: id, userId, category, description, status, technicianId, createdAt

### Photo
Fields: id, requestId, type, url, createdAt

### Technician
Fields: id, name, specialty, phone, lat, lng, avgRating

### Quote
Fields: id, requestId, technicianId, amount, breakdown, status, createdAt

### Payment
Fields: id, requestId, amount, provider, phoneNumber, status, createdAt

### Rating
Fields: id, requestId, technicianId, score, comment, createdAt
