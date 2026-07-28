# Kumbh Tent — Luxury Pilgrimage Stays

A clean, responsive, dependency-free image slideshow built with vanilla HTML, CSS, and JavaScript.
A dependency-free web prototype of the **Kumbh Tent** platform: trusted, government-verified
tent accommodation for pilgrims attending the Kumbh Mela. Built with vanilla HTML, CSS, and
JavaScript so it runs anywhere with no build step.

## Features
> This is a front-end prototype of the platform described in the project brief. OTP, JWT
> sessions, payments, and KYC "encryption" are **simulated in the browser** — no data leaves
> the device (everything is stored in `localStorage`). In production the brief targets a
> Flutter app backed by a Go (Golang) API and PostgreSQL.

- **Auto-advance** with play/pause control (5s interval)
- **Navigation** via arrow buttons, dot indicators, keyboard (← / → / space)
- **Touch / swipe** support on mobile
- **Pause on hover** and when the browser tab is hidden
- **Responsive** 16:9 stage that scales to any screen
- **Accessible**: ARIA roles/labels and reduced-motion support
## What it does

The app walks through the full pilgrim journey as a multi-screen single-page app:

1. **Splash** — Om symbol, tent artwork, saffron theme, animated loader.
2. **Login** — mobile number + OTP, simulated JWT session. Important Kumbh bathing dates
   (with peak/Shahi Snan days highlighted) are shown before login.
3. **Profile setup** — full name, email, gender preference, validated, with skip option.
4. **Explore tents** — search by name/location, filter by Regular / Luxury / Premium, live
   prices, availability, ratings, amenities, and a surge-pricing preview for peak bathing days.
5. **Tent details** — images (gradient art), distance from Sangam, amenities, check-in/out
   timings, cancellation & food policy, and a surge-pricing explanation.
6. **Booking** — confirm personal details, pick dates, upload a government ID, automatic
   price calculation (nightly × nights + GST + service fee, surge-aware).
7. **Payment** — UPI, Card, Net Banking, Wallet, or Pay at Tent. Booking is confirmed only
   after "payment".
8. **Confirmation / e-ticket** — digital ticket with QR placeholder, downloadable as a file.
9. **My Bookings** — view all bookings, status, download e-ticket, cancel, and leave a
   rating + review after checkout.
10. **Profile & Support** — profile, booking history, review count, KYC status, language
    switch, one-tap Call and WhatsApp.
11. **KYC verification** — Aadhaar, PAN, Passport, Voter ID, or Driving License, with
    format validation and simulated encryption before storage.

## Run it

No build step. Just open `index.html` in a browser, or serve the folder:
No build step. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Files

| File | Purpose |
|------|---------|
| `index.html` | All screens (splash, login, explore, details, booking, payment, confirm, bookings, account, KYC) |
| `styles.css` | Saffron spiritual theme, layout, responsive rules |
| `script.js`  | In-page router, session, booking flow, KYC, persistence |
| `data.js`    | Sample tents, Kumbh calendar dates, KYC ID types |

## Customize

- **Slides**: edit the `.slide` figures in `index.html`. Each has a background
  (`.slide-bg`) and a caption (`.slide-caption`). Swap the gradients for
  `<img>` tags or `background-image` URLs to use your own photos.
- **Timing**: change the `INTERVAL` constant at the top of `script.js`.
- **Tents**: edit `window.TENTS` in `data.js` (price, category, amenities, surge multiplier).
- **Kumbh calendar**: edit `window.KUMBH_DATES` in `data.js`.
- **KYC ID types**: edit `window.KYC_TYPES` in `data.js`.
- **Colors**: tweak the CSS variables in `:root` in `styles.css`.

## Files
## Reset

| File | Purpose |
|------|---------|
| `index.html` | Markup and slide content |
| `styles.css` | Layout, transitions, responsive rules |
| `script.js`  | Slideshow logic and controls |
The app remembers your session and bookings in `localStorage` under the key
`kumbhTent.v1`. Clear site data (or run `localStorage.clear()` in the console) to start fresh.