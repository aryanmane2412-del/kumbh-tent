/* Kumbh Tent — sample data (tents, Kumbh calendar, KYC options) */
(function () {
  "use strict";

  // Important Kumbh bathing dates (Shahi Snan / peak days)
  window.KUMBH_DATES = [
    { date: "2027-01-14", name: "Makar Sankranti", type: "Shahi Snan", peak: true },
    { date: "2027-01-29", name: "Paush Purnima", type: "Snan", peak: false },
    { date: "2027-02-09", name: "Mauni Amavasya", type: "Shahi Snan", peak: true },
    { date: "2027-02-16", name: "Basant Panchami", type: "Shahi Snan", peak: true },
    { date: "2027-02-24", name: "Maghi Purnima", type: "Snan", peak: false },
    { date: "2027-03-11", name: "Maha Shivratri", type: "Snan", peak: false }
  ];

  // Government ID types accepted for KYC
  window.KYC_TYPES = [
    { id: "aadhaar", label: "Aadhaar", pattern: "^[0-9]{12}$", hint: "12-digit number" },
    { id: "pan", label: "PAN", pattern: "^[A-Z]{5}[0-9]{4}[A-Z]$", hint: "e.g. ABCDE1234F" },
    { id: "passport", label: "Passport", pattern: "^[A-Z][0-9]{7}$", hint: "e.g. A1234567" },
    { id: "voter", label: "Voter ID", pattern: "^[A-Z]{3}[0-9]{7}$", hint: "e.g. ABC1234567" },
    { id: "dl", label: "Driving License", pattern: "^[A-Z0-9]{8,16}$", hint: "8–16 characters" }
  ];

  // Tent inventory. Prices are per night in INR. Surge applies on peak bathing days.
  window.TENTS = [
    {
      id: "t-ganga-101",
      name: "Ganga Serenity Suite",
      category: "Premium",
      location: "Sector 1, Sangam Nose",
      distanceKm: 0.4,
      basePrice: 8500,
      surgeMultiplier: 2.2,
      rating: 4.8,
      reviews: 214,
      available: 6,
      accent: "linear-gradient(135deg, #ff9a3c 0%, #ff6a00 100%)",
      amenities: ["AC", "Wi-Fi", "Attached Bathroom", "Meals Included", "Room Heater", "24/7 Security"],
      checkIn: "12:00 PM",
      checkOut: "10:00 AM",
      cancellation: "Free cancellation up to 48h before check-in. 50% refund within 48h.",
      food: "Pure vegetarian sattvic meals (breakfast, lunch, dinner) included.",
      surgeReason: "Shahi Snan demand — limited riverfront capacity near Sangam.",
      desc: "A capsule-style luxury tent steps from the Sangam confluence with premium bedding, climate control, and round-the-clock concierge."
    },
    {
      id: "t-triveni-202",
      name: "Triveni Comfort Tent",
      category: "Luxury",
      location: "Sector 3, Triveni Marg",
      distanceKm: 1.1,
      basePrice: 5200,
      surgeMultiplier: 1.8,
      rating: 4.5,
      reviews: 168,
      available: 12,
      accent: "linear-gradient(135deg, #f7b733 0%, #fc4a1a 100%)",
      amenities: ["AC", "Wi-Fi", "Attached Bathroom", "Meals Included", "Daily Housekeeping"],
      checkIn: "01:00 PM",
      checkOut: "11:00 AM",
      cancellation: "Free cancellation up to 24h before check-in. Non-refundable after.",
      food: "Vegetarian buffet meals included; à la carte available on request.",
      surgeReason: "Peak crowd day pricing set by mela administration guidelines.",
      desc: "Spacious luxury tent with attached facilities, a short walk to the ghats, ideal for families on pilgrimage."
    },
    {
      id: "t-sangam-303",
      name: "Sangam Riverfront Deluxe",
      category: "Luxury",
      location: "Sector 2, Riverfront",
      distanceKm: 0.7,
      basePrice: 6400,
      surgeMultiplier: 2.0,
      rating: 4.6,
      reviews: 191,
      available: 4,
      accent: "linear-gradient(135deg, #ff512f 0%, #dd2476 100%)",
      amenities: ["AC", "Wi-Fi", "Attached Bathroom", "Meals Included", "River View", "Power Backup"],
      checkIn: "12:00 PM",
      checkOut: "10:00 AM",
      cancellation: "Free cancellation up to 48h before check-in.",
      food: "Vegetarian meals included; special satvik thali on bathing days.",
      surgeReason: "Riverfront view tents are in highest demand during Shahi Snan.",
      desc: "Deluxe tent with a direct river view and quick ghat access — comfort and darshan convenience combined."
    },
    {
      id: "t-akshaya-404",
      name: "Akshaya Regular Stay",
      category: "Regular",
      location: "Sector 6, Main Road",
      distanceKm: 2.3,
      basePrice: 2200,
      surgeMultiplier: 1.5,
      rating: 4.1,
      reviews: 96,
      available: 20,
      accent: "linear-gradient(135deg, #f2994a 0%, #f2c94c 100%)",
      amenities: ["Wi-Fi", "Shared Bathroom", "Meals Available", "Blankets"],
      checkIn: "02:00 PM",
      checkOut: "11:00 AM",
      cancellation: "Free cancellation up to 24h before check-in.",
      food: "Vegetarian meals available at community dining (chargeable).",
      surgeReason: "Modest surge to manage occupancy on high-footfall days.",
      desc: "Clean, budget-friendly tent for pilgrims who want a simple, safe base close to mela transport."
    },
    {
      id: "t-kalpvas-505",
      name: "Kalpvas Premium Villa Tent",
      category: "Premium",
      location: "Sector 1, VIP Enclave",
      distanceKm: 0.5,
      basePrice: 11500,
      surgeMultiplier: 2.4,
      rating: 4.9,
      reviews: 132,
      available: 3,
      accent: "linear-gradient(135deg, #ee9ca7 0%, #ff7e5f 100%)",
      amenities: ["AC", "Wi-Fi", "Attached Bathroom", "Meals Included", "Private Lounge", "Butler Service", "Room Heater"],
      checkIn: "12:00 PM",
      checkOut: "12:00 PM",
      cancellation: "Free cancellation up to 72h before check-in. 50% within 72h.",
      food: "Curated sattvic fine-dining, in-tent service included.",
      surgeReason: "Ultra-premium VIP enclave — capped inventory during peak snan.",
      desc: "Our flagship villa-style capsule tent with a private lounge and dedicated butler for an elevated pilgrimage stay."
    },
    {
      id: "t-shanti-606",
      name: "Shanti Regular Dormitory Tent",
      category: "Regular",
      location: "Sector 8, Transit Hub",
      distanceKm: 3.0,
      basePrice: 1500,
      surgeMultiplier: 1.4,
      rating: 3.9,
      reviews: 74,
      available: 30,
      accent: "linear-gradient(135deg, #f7971e 0%, #ffd200 100%)",
      amenities: ["Wi-Fi", "Shared Bathroom", "Lockers", "Blankets"],
      checkIn: "02:00 PM",
      checkOut: "10:00 AM",
      cancellation: "Non-refundable.",
      food: "Community bhandara nearby; meals not included.",
      surgeReason: "Minimal surge to keep affordable options available on peak days.",
      desc: "Economical dormitory-style tent near the transit hub — a practical choice for short pilgrimage visits."
    }
  ];
})();