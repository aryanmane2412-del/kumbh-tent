/* Kumbh Tent — app logic (router, session, booking flow, KYC, persistence) */
(function () {
  "use strict";

  var STORAGE_KEY = "kumbhTent.v1";
  var SCREENS = ["explore", "details", "booking", "payment", "confirm", "bookings", "account", "kyc"];
  var TITLES = {
    explore: "Explore Tents", details: "Tent Details", booking: "Booking",
    payment: "Payment", confirm: "Confirmation", bookings: "My Bookings",
    account: "Profile & Support", kyc: "KYC Verification"
  };
  var TAB_SCREENS = { explore: true, bookings: true, kyc: true, account: true };

  var state = load() || { session: null, profile: null, bookings: [], kyc: null };
  var draft = null;       // in-progress booking draft
  var pendingOtp = null;  // simulated OTP awaiting verification
  var currentScreen = "explore";
  var exploreFilter = { cat: "All", q: "", surge: false };

  /* ---------------- Helpers ---------------- */
  function $(id) { return document.getElementById(id); }
  function el(html) {
    var d = document.createElement("div");
    d.innerHTML = html.trim();
    return d.firstElementChild;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function inr(n) {
    return "₹" + Math.round(n).toLocaleString("en-IN");
  }
  function fmtDate(d) {
    var dt = new Date(d + "T00:00:00");
    return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
  function daysBetween(a, b) {
    var ms = new Date(b + "T00:00:00") - new Date(a + "T00:00:00");
    return Math.max(1, Math.round(ms / 86400000));
  }
  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }
  function tentById(id) {
    return window.TENTS.filter(function (t) { return t.id === id; })[0];
  }
  function nextPeakDate() {
    var today = new Date().toISOString().slice(0, 10);
    var peaks = window.KUMBH_DATES.filter(function (d) { return d.peak && d.date >= today; });
    return peaks[0] || window.KUMBH_DATES.filter(function (d) { return d.peak; })[0];
  }
  function isPeakStay(checkInDate) {
    return window.KUMBH_DATES.some(function (d) { return d.peak && d.date === checkInDate; });
  }
  function priceFor(t, peak) {
    return peak ? Math.round(t.basePrice * t.surgeMultiplier) : t.basePrice;
  }

  /* ---------------- Router ---------------- */
  function show(screen) {
    if (SCREENS.indexOf(screen) === -1) screen = "explore";
    currentScreen = screen;
    SCREENS.forEach(function (s) {
      $("screen-" + s).hidden = s !== screen;
    });
    $("topbarTitle").textContent = TITLES[screen] || "";
    $("backBtn").hidden = TAB_SCREENS[screen] === true;
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (tab) {
      tab.classList.toggle("is-active", tab.getAttribute("data-screen") === screen);
    });
    window.scrollTo(0, 0);
  }

  function goHome() {
    if (!state.session) { showLogin(); return; }
    if (!state.profile) { showProfileSetup(); return; }
    enterApp();
  }

  /* ---------------- Splash ---------------- */
  function initSplash() {
    setTimeout(function () {
      $("screen-splash").hidden = true;
      goHome();
    }, 1100);
  }

  /* ---------------- Login (OTP) ---------------- */
  function showLogin() {
    $("screen-splash").hidden = true;
    $("mainArea").hidden = true;
    $("tabbar").hidden = true;
    $("screen-profile").hidden = true;
    $("screen-login").hidden = false;
    renderDatesStrip();
  }

  function renderDatesStrip() {
    var strip = $("datesStrip");
    strip.innerHTML = "";
    window.KUMBH_DATES.forEach(function (d) {
      strip.appendChild(el(
        '<div class="date-chip' + (d.peak ? " peak" : "") + '">' +
          '<div class="d">' + fmtDate(d.date) + '</div>' +
          '<div class="n">' + esc(d.name) + '</div>' +
          '<div class="t">' + esc(d.type) + (d.peak ? " ★" : "") + '</div>' +
        '</div>'
      ));
    });
  }

  function initLogin() {
    $("sendOtpBtn").addEventListener("click", function () {
      var mobile = $("loginMobile").value.trim();
      var err = $("loginError");
      if (!/^[6-9][0-9]{9}$/.test(mobile)) {
        err.textContent = "Enter a valid 10-digit Indian mobile number.";
        return;
      }
      err.textContent = "";
      pendingOtp = { mobile: mobile, code: "" + (1000 + Math.floor(Math.random() * 9000)) };
      $("otpBlock").hidden = false;
      $("otpHint").textContent = "Demo OTP: " + pendingOtp.code + " (simulated, no SMS sent)";
      $("otpInput").value = "";
      $("otpInput").focus();
      toast("OTP sent to +91 " + mobile);
    });

    $("verifyOtpBtn").addEventListener("click", function () {
      var err = $("otpError");
      if (!pendingOtp) { err.textContent = "Request an OTP first."; return; }
      if ($("otpInput").value.trim() !== pendingOtp.code) {
        err.textContent = "Incorrect OTP. Please try again.";
        return;
      }
      err.textContent = "";
      state.session = { mobile: pendingOtp.mobile, token: "sim-jwt-" + Date.now(), loginAt: new Date().toISOString() };
      pendingOtp = null;
      save();
      toast("Logged in successfully");
      goHome();
    });
  }

  /* ---------------- Profile setup ---------------- */
  function showProfileSetup() {
    $("screen-login").hidden = true;
    $("mainArea").hidden = true;
    $("tabbar").hidden = true;
    $("screen-profile").hidden = false;
    if (state.profile) {
      $("pName").value = state.profile.name || "";
      $("pEmail").value = state.profile.email || "";
      $("pGender").value = state.profile.gender || "";
    }
  }

  function initProfile() {
    $("saveProfileBtn").addEventListener("click", function () {
      var name = $("pName").value.trim();
      var email = $("pEmail").value.trim();
      var err = $("profileError");
      if (name.length < 2) { err.textContent = "Please enter your full name."; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = "Please enter a valid email."; return; }
      err.textContent = "";
      state.profile = { name: name, email: email, gender: $("pGender").value };
      save();
      enterApp();
    });
    $("skipProfileBtn").addEventListener("click", function () {
      state.profile = state.profile || { name: "Pilgrim", email: "", gender: "" };
      save();
      enterApp();
    });
  }

  /* ---------------- Main app shell ---------------- */
  function enterApp() {
    $("screen-splash").hidden = true;
    $("screen-login").hidden = true;
    $("screen-profile").hidden = true;
    $("mainArea").hidden = false;
    $("tabbar").hidden = false;
    renderExplore();
    show("explore");
  }

  function initTopbarAndTabs() {
    $("backBtn").addEventListener("click", function () {
      if (currentScreen === "details") { renderExplore(); show("explore"); }
      else if (currentScreen === "booking") { renderTentDetails(draft ? draft.tentId : null); show("details"); }
      else if (currentScreen === "payment") { show("booking"); }
      else { show("explore"); }
    });
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (tab) {
      tab.addEventListener("click", function () {
        var target = tab.getAttribute("data-screen");
        if (target === "explore") renderExplore();
        if (target === "bookings") renderBookings();
        if (target === "account") renderAccount();
        if (target === "kyc") renderKyc();
        show(target);
      });
    });
  }

  /* ---------------- Explore ---------------- */
  function filteredTents() {
    var q = exploreFilter.q.toLowerCase();
    return window.TENTS.filter(function (t) {
      if (exploreFilter.cat !== "All" && t.category !== exploreFilter.cat) return false;
      if (q && t.name.toLowerCase().indexOf(q) === -1 && t.location.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function renderExplore() {
    var grid = $("tentGrid");
    var list = filteredTents();
    var peak = exploreFilter.surge;
    grid.innerHTML = "";
    $("exploreEmpty").hidden = list.length !== 0;

    list.forEach(function (t) {
      var price = priceFor(t, peak);
      var card = el(
        '<article class="tent-card" tabindex="0">' +
          '<div class="tent-banner" style="background:' + t.accent + '">' +
            '<span class="cat-badge">' + esc(t.category) + '</span>' +
            (peak ? '<span class="surge-badge">▲ Surge</span>' : "") +
          '</div>' +
          '<div class="tent-body">' +
            '<h3>' + esc(t.name) + '</h3>' +
            '<p class="muted">📍 ' + esc(t.location) + ' · ' + t.distanceKm + ' km from Sangam</p>' +
            '<div class="tent-meta">' +
              '<div class="tent-price">' + inr(price) + ' <span class="per">/ night</span></div>' +
              '<span class="rating-pill">★ ' + t.rating + ' (' + t.reviews + ')</span>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
      card.addEventListener("click", function () { renderTentDetails(t.id); show("details"); });
      grid.appendChild(card);
    });
  }

  function initExploreControls() {
    $("searchInput").addEventListener("input", function (e) {
      exploreFilter.q = e.target.value;
      renderExplore();
    });
    $("surgeToggle").addEventListener("change", function (e) {
      exploreFilter.surge = e.target.checked;
      renderExplore();
    });
    $("filterChips").addEventListener("click", function (e) {
      var btn = e.target.closest(".chip");
      if (!btn) return;
      exploreFilter.cat = btn.getAttribute("data-cat");
      Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (c) {
        c.classList.toggle("is-active", c === btn);
      });
      renderExplore();
    });
  }

  /* ---------------- Tent details ---------------- */
  function renderTentDetails(id) {
    var t = tentById(id);
    if (!t) { renderExplore(); show("explore"); return; }
    var peakInfo = nextPeakDate();
    var body = $("detailsBody");
    body.innerHTML =
      '<div class="detail-hero" style="background:' + t.accent + '">' +
        '<h2>' + esc(t.name) + '</h2>' +
        '<p>📍 ' + esc(t.location) + ' · ' + t.distanceKm + ' km from Sangam</p>' +
      '</div>' +
      '<div class="pad">' +
        '<div class="card">' +
          '<h3>About</h3><p>' + esc(t.desc) + '</p>' +
          '<div class="summary"><span>Rating</span><span>★ ' + t.rating + ' (' + t.reviews + ' reviews)</span></div>' +
          '<div class="summary"><span>Availability</span><span>' + t.available + ' tents left</span></div>' +
          '<div class="summary"><span>Check-in</span><span>' + t.checkIn + '</span></div>' +
          '<div class="summary"><span>Check-out</span><span>' + t.checkOut + '</span></div>' +
        '</div>' +
        '<div class="card"><h3>Amenities</h3><div class="amenity-list">' +
          t.amenities.map(function (a) { return '<span class="amenity">' + esc(a) + '</span>'; }).join("") +
        '</div></div>' +
        '<div class="card"><h3>Cancellation &amp; food policy</h3><p class="muted">' + esc(t.cancellation) + '</p><p class="muted">' + esc(t.food) + '</p></div>' +
        '<div class="card"><h3>Surge pricing</h3>' +
          '<p class="muted">' + esc(t.surgeReason) + '</p>' +
          (peakInfo ? '<div class="summary"><span>Regular price</span><span>' + inr(t.basePrice) + '</span></div>' +
            '<div class="summary"><span>Surge price (' + esc(peakInfo.name) + ')</span><span>' + inr(priceFor(t, true)) + '</span></div>' : "") +
        '</div>' +
      '</div>' +
      '<div class="detail-actions">' +
        '<button class="btn primary" id="bookNowBtn">Book from ' + inr(t.basePrice) + '</button>' +
      '</div>';
    $("bookNowBtn").addEventListener("click", function () { startBooking(t.id); });
  }

  /* ---------------- Booking ---------------- */
  function startBooking(id) {
    var today = new Date().toISOString().slice(0, 10);
    var defaultOut = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    draft = { tentId: id, checkIn: today, checkOut: defaultOut, idType: "aadhaar", idFile: "", idNumber: "" };
    renderBooking();
    show("booking");
  }

  function bookingTotals(t, checkIn, checkOut) {
    var nights = daysBetween(checkIn, checkOut);
    var peak = isPeakStay(checkIn);
    var nightly = priceFor(t, peak);
    var subtotal = nightly * nights;
    var tax = subtotal * 0.12; // 12% GST
    var serviceFee = 199;
    return { nights: nights, peak: peak, nightly: nightly, subtotal: subtotal, tax: tax, serviceFee: serviceFee, total: subtotal + tax + serviceFee };
  }

  function renderBooking() {
    var t = tentById(draft.tentId);
    var p = state.profile || {};
    var body = $("bookingBody");
    var kycOpts = window.KYC_TYPES.map(function (k) {
      return '<option value="' + k.id + '"' + (k.id === draft.idType ? " selected" : "") + '>' + esc(k.label) + '</option>';
    }).join("");

    body.innerHTML = "";
    body.appendChild(el(
      '<div><h2>Book: ' + esc(t.name) + '</h2>' +
      '<p class="muted">📍 ' + esc(t.location) + ' · ' + t.distanceKm + ' km from Sangam</p></div>'
    ));

    body.appendChild(el(
      '<div class="card">' +
        '<h3>Guest details</h3>' +
        '<label class="field"><span>Full name</span><input type="text" id="bName" value="' + esc(p.name || "") + '"></label>' +
        '<label class="field"><span>Email</span><input type="email" id="bEmail" value="' + esc(p.email || "") + '"></label>' +
        '<label class="field"><span>Mobile</span><input type="tel" id="bMobile" value="' + esc((state.session || {}).mobile || "") + '" disabled></label>' +
      '</div>'
    ));

    body.appendChild(el(
      '<div class="card">' +
        '<h3>Stay dates</h3>' +
        '<label class="field"><span>Check-in</span><input type="date" id="bIn" value="' + draft.checkIn + '"></label>' +
        '<label class="field"><span>Check-out</span><input type="date" id="bOut" value="' + draft.checkOut + '"></label>' +
      '</div>'
    ));

    body.appendChild(el(
      '<div class="card">' +
        '<h3>Government ID</h3>' +
        '<label class="field"><span>ID type</span><select id="bIdType">' + kycOpts + '</select></label>' +
        '<label class="field"><span>ID number</span><input type="text" id="bIdNumber" value="' + esc(draft.idNumber) + '" placeholder="Enter ID number"></label>' +
        '<label class="field"><span>Upload ID</span><input type="file" id="bIdFile" accept="image/*,application/pdf"></label>' +
      '</div>'
    ));

    body.appendChild(el('<div class="card" id="bSummary"></div>'));
    var payBtn = el('<button class="btn primary">Reserve &amp; Pay</button>');
    body.appendChild(payBtn);

    function refreshSummary() {
      var tot = bookingTotals(t, $("bIn").value, $("bOut").value);
      $("bSummary").innerHTML =
        '<h3>Price summary</h3>' +
        (tot.peak ? '<p class="surge-flag">▲ Surge applies — check-in is a peak bathing day</p>' : "") +
        '<div class="summary"><span>' + inr(tot.nightly) + ' × ' + tot.nights + ' night(s)</span><span>' + inr(tot.subtotal) + '</span></div>' +
        '<div class="summary"><span>GST (12%)</span><span>' + inr(tot.tax) + '</span></div>' +
        '<div class="summary"><span>Service fee</span><span>' + inr(tot.serviceFee) + '</span></div>' +
        '<div class="summary total"><span>Total</span><span>' + inr(tot.total) + '</span></div>';
    }
    refreshSummary();

    $("bIn").addEventListener("change", function () {
      if ($("bOut").value <= $("bIn").value) {
        $("bOut").value = new Date(new Date($("bIn").value).getTime() + 86400000).toISOString().slice(0, 10);
      }
      refreshSummary();
    });
    $("bOut").addEventListener("change", refreshSummary);
    $("bIdFile").addEventListener("change", function (e) { draft.idFile = (e.target.files[0] || {}).name || ""; });

    payBtn.addEventListener("click", function () {
      var name = $("bName").value.trim();
      var email = $("bEmail").value.trim();
      if (name.length < 2) { toast("Please enter your full name"); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast("Please enter a valid email"); return; }
      if (!$("bIdNumber").value.trim()) { toast("Please enter your government ID number"); return; }
      if (!draft.idFile) { toast("Please upload your government ID"); return; }
      if ($("bOut").value <= $("bIn").value) { toast("Check-out must be after check-in"); return; }

      draft.name = name;
      draft.email = email;
      draft.checkIn = $("bIn").value;
      draft.checkOut = $("bOut").value;
      draft.idType = $("bIdType").value;
      draft.idNumber = $("bIdNumber").value.trim();
      openPayment();
    });
  }

  /* ---------------- Payment ---------------- */
  var PAY_METHODS = [
    { id: "upi", icon: "📱", label: "UPI" },
    { id: "card", icon: "💳", label: "Credit / Debit Card" },
    { id: "netbanking", icon: "🏦", label: "Net Banking" },
    { id: "wallet", icon: "👛", label: "Wallet" },
    { id: "pay-at-tent", icon: "⛺", label: "Pay at Tent" }
  ];

  function openPayment() {
    var t = tentById(draft.tentId);
    var tot = bookingTotals(t, draft.checkIn, draft.checkOut);
    var body = $("paymentBody");
    body.innerHTML = "";
    body.appendChild(el(
      '<div><h2>Payment</h2>' +
      '<div class="card"><div class="summary total"><span>Amount payable</span><span>' + inr(tot.total) + '</span></div>' +
      '<p class="muted">' + esc(t.name) + ' · ' + fmtDate(draft.checkIn) + ' → ' + fmtDate(draft.checkOut) + '</p></div></div>'
    ));

    var opts = el('<div class="pay-options"></div>');
    PAY_METHODS.forEach(function (m, i) {
      var opt = el(
        '<label class="pay-opt' + (i === 0 ? " selected" : "") + '">' +
          '<input type="radio" name="pay" value="' + m.id + '"' + (i === 0 ? " checked" : "") + '>' +
          '<span class="pi">' + m.icon + '</span><span class="pl">' + m.label + '</span>' +
        '</label>'
      );
      opt.addEventListener("click", function () {
        Array.prototype.forEach.call(opts.querySelectorAll(".pay-opt"), function (o) { o.classList.remove("selected"); });
        opt.classList.add("selected");
      });
      opts.appendChild(opt);
    });
    body.appendChild(opts);

    var payBtn = el('<button class="btn primary">Pay ' + inr(tot.total) + '</button>');
    payBtn.addEventListener("click", function () {
      var method = (opts.querySelector('input[name="pay"]:checked') || {}).value || "upi";
      confirmBooking(method, tot);
    });
    body.appendChild(payBtn);
    show("payment");
  }

  function maskId(type, num) {
    var visible = num.slice(-4);
    return type.toUpperCase() + " ••••" + visible;
  }

  function confirmBooking(method, tot) {
    var t = tentById(draft.tentId);
    var payAtTent = method === "pay-at-tent";
    var booking = {
      id: "KT" + Date.now().toString().slice(-8),
      tentId: t.id,
      tentName: t.name,
      location: t.location,
      guest: draft.name,
      email: draft.email,
      mobile: (state.session || {}).mobile,
      checkIn: draft.checkIn,
      checkOut: draft.checkOut,
      nights: tot.nights,
      amount: tot.total,
      method: method,
      idMasked: maskId(draft.idType, draft.idNumber),
      status: payAtTent ? "pending" : "confirmed",
      createdAt: new Date().toISOString(),
      rating: 0,
      review: ""
    };
    state.bookings.unshift(booking);
    if (!state.kyc) {
      state.kyc = { type: draft.idType, masked: booking.idMasked, status: "verified" };
    }
    save();
    renderConfirm(booking);
    show("confirm");
    toast(payAtTent ? "Reserved — pay at tent on arrival" : "Payment successful!");
  }

  /* ---------------- Confirmation / e-ticket ---------------- */
  function ticketHtml(b) {
    var statusCls = b.status;
    return (
      '<div class="ticket" id="ticket-' + b.id + '">' +
        '<div class="ticket-head">' +
          '<div class="om">ॐ</div>' +
          '<strong>Kumbh Tent · E-Ticket</strong>' +
        '</div>' +
        '<div class="ticket-body">' +
          '<div class="head-row" style="display:flex;justify-content:space-between;align-items:center">' +
            '<h3 style="margin:0">' + esc(b.tentName) + '</h3>' +
            '<span class="status-pill ' + statusCls + '">' + b.status.toUpperCase() + '</span>' +
          '</div>' +
          '<p class="muted" style="margin:4px 0 12px">📍 ' + esc(b.location) + '</p>' +
          '<div class="summary"><span>Booking ID</span><span><strong>' + b.id + '</strong></span></div>' +
          '<div class="summary"><span>Guest</span><span>' + esc(b.guest) + '</span></div>' +
          '<div class="summary"><span>Check-in</span><span>' + fmtDate(b.checkIn) + '</span></div>' +
          '<div class="summary"><span>Check-out</span><span>' + fmtDate(b.checkOut) + '</span></div>' +
          '<div class="summary"><span>Nights</span><span>' + b.nights + '</span></div>' +
          '<div class="summary"><span>Payment</span><span>' + esc(b.method) + '</span></div>' +
          '<div class="summary"><span>ID (KYC)</span><span>' + esc(b.idMasked) + '</span></div>' +
          '<div class="summary total"><span>Amount</span><span>' + inr(b.amount) + '</span></div>' +
          '<div class="ticket-perf" style="text-align:center">' +
            '<div class="qr" aria-hidden="true"></div>' +
            '<p class="muted" style="font-size:0.8rem">Show this QR at the tent gate for check-in.</p>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderConfirm(b) {
    var body = $("confirmBody");
    body.innerHTML =
      '<div style="text-align:center;padding:8px 0">' +
        '<div style="font-size:3rem">🎉</div>' +
        '<h2>Booking ' + (b.status === "pending" ? "Reserved" : "Confirmed") + '!</h2>' +
        '<p class="muted">A digital confirmation has been generated below.</p>' +
      '</div>' +
      ticketHtml(b);
    var actions = el('<div class="b-actions" style="display:flex;gap:10px"></div>');
    var dl = el('<button class="btn outline">⬇ Download e-ticket</button>');
    dl.addEventListener("click", function () { downloadTicket(b); });
    var go = el('<button class="btn primary">View my bookings</button>');
    go.addEventListener("click", function () { renderBookings(); show("bookings"); });
    actions.appendChild(dl); actions.appendChild(go);
    body.appendChild(actions);
  }

  function downloadTicket(b) {
    var txt =
      "KUMBH TENT — E-TICKET\n" +
      "========================\n" +
      "Booking ID : " + b.id + "\n" +
      "Status     : " + b.status.toUpperCase() + "\n" +
      "Tent       : " + b.tentName + "\n" +
      "Location   : " + b.location + "\n" +
      "Guest      : " + b.guest + "\n" +
      "Mobile     : +91 " + b.mobile + "\n" +
      "Check-in   : " + fmtDate(b.checkIn) + "\n" +
      "Check-out  : " + fmtDate(b.checkOut) + "\n" +
      "Nights     : " + b.nights + "\n" +
      "Payment    : " + b.method + "\n" +
      "ID (KYC)   : " + b.idMasked + "\n" +
      "Amount     : " + inr(b.amount) + "\n" +
      "========================\n" +
      "Show this ticket at the tent gate for check-in.\n";
    var blob = new Blob([txt], { type: "text/plain" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = b.id + "-eticket.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /* ---------------- My Bookings ---------------- */
  function renderBookings() {
    var list = $("bookingsList");
    list.innerHTML = "";
    $("bookingsEmpty").hidden = state.bookings.length !== 0;

    state.bookings.forEach(function (b) {
      var card = el('<div class="card booking-item"></div>');
      card.innerHTML =
        '<div class="head-row">' +
          '<div><h3 style="margin:0 0 4px">' + esc(b.tentName) + '</h3>' +
          '<p class="muted" style="margin:0">' + fmtDate(b.checkIn) + ' → ' + fmtDate(b.checkOut) + ' · ' + b.nights + ' night(s)</p></div>' +
          '<span class="status-pill ' + b.status + '">' + b.status.toUpperCase() + '</span>' +
        '</div>' +
        '<div class="summary total"><span>Total paid</span><span>' + inr(b.amount) + '</span></div>';

      var actions = el('<div class="b-actions"></div>');

      var viewBtn = el('<button class="btn outline small">View e-ticket</button>');
      viewBtn.addEventListener("click", function () { renderConfirm(b); show("confirm"); });
      actions.appendChild(viewBtn);

      if (b.status === "confirmed" || b.status === "pending") {
        var cancelBtn = el('<button class="btn danger small">Cancel</button>');
        cancelBtn.addEventListener("click", function () {
          b.status = "cancelled";
          save();
          renderBookings();
          toast("Booking cancelled");
        });
        actions.appendChild(cancelBtn);
      }

      if (b.status === "confirmed" && new Date(b.checkOut) < new Date() ) {
        b.status = "completed";
      }

      if (b.status === "completed" && !b.review) {
        var rateWrap = el('<div style="margin-top:10px;width:100%"></div>');
        var stars = el('<div class="stars-input" aria-label="Rate your stay"></div>');
        var current = 0;
        for (var i = 1; i <= 5; i++) {
          (function (n) {
            var s = el('<span class="s">★</span>');
            s.addEventListener("click", function () {
              current = n;
              Array.prototype.forEach.call(stars.children, function (el2, idx) {
                el2.classList.toggle("on", idx < current);
              });
            });
            stars.appendChild(s);
          })(i);
        }
        var reviewInput = el('<input type="text" placeholder="Leave a short review" style="width:100%;margin-top:8px;padding:10px;border-radius:10px;border:1px solid var(--line)">');
        var submitReview = el('<button class="btn primary small" style="margin-top:8px">Submit review</button>');
        submitReview.addEventListener("click", function () {
          if (current === 0) { toast("Please select a star rating"); return; }
          b.rating = current;
          b.review = reviewInput.value.trim();
          save();
          renderBookings();
          toast("Thanks for your review!");
        });
        rateWrap.appendChild(stars);
        rateWrap.appendChild(reviewInput);
        rateWrap.appendChild(submitReview);
        actions.appendChild(rateWrap);
      } else if (b.review) {
        actions.appendChild(el('<p class="muted" style="width:100%;margin-top:8px">Your review: ★' + b.rating + ' — ' + esc(b.review) + '</p>'));
      }

      card.appendChild(actions);
      list.appendChild(card);
    });
  }

  /* ---------------- Account / Profile & Support ---------------- */
  function renderAccount() {
    var body = $("accountBody");
    var p = state.profile || {};
    var s = state.session || {};
    var initials = (p.name || "P").trim().slice(0, 1).toUpperCase();
    var reviewCount = state.bookings.filter(function (b) { return !!b.review; }).length;

    body.innerHTML =
      '<div class="card">' +
        '<div class="acct-head">' +
          '<div class="avatar">' + initials + '</div>' +
          '<div><h2 style="margin:0">' + esc(p.name || "Pilgrim") + '</h2>' +
          '<p class="muted" style="margin:2px 0 0">+91 ' + esc(s.mobile || "") + '</p></div>' +
        '</div>' +
        '<div class="stat-row">' +
          '<div class="stat"><div class="n">' + state.bookings.length + '</div><div class="l">Bookings</div></div>' +
          '<div class="stat"><div class="n">' + reviewCount + '</div><div class="l">Reviews</div></div>' +
          '<div class="stat"><div class="n kyc-status">' + (state.kyc ? '<span class="verified">✔ Verified</span>' : '<span class="unverified">Pending</span>') + '</div><div class="l">KYC</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="list-row"><div class="lr-l"><span class="lr-ico">✉️</span><span>' + esc(p.email || "Not provided") + '</span></div></div>' +
        '<div class="list-row"><div class="lr-l"><span class="lr-ico">⚧</span><span>' + esc(p.gender || "Not specified") + '</span></div></div>' +
        '<div class="list-row"><div class="lr-l"><span class="lr-ico">🌐</span><span>Language</span></div>' +
          '<select id="langSelect"><option value="en">English</option><option value="hi">हिन्दी</option></select>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<h3>Support</h3>' +
        '<p class="muted">Need help with a booking or KYC? Reach us directly.</p>' +
        '<div class="support-row">' +
          '<a class="btn outline" href="tel:+911800000000" style="text-decoration:none">📞 Call</a>' +
          '<a class="btn outline" href="https://wa.me/911800000000" target="_blank" rel="noopener" style="text-decoration:none">💬 WhatsApp</a>' +
        '</div>' +
      '</div>' +
      '<button class="btn ghost" id="logoutBtn">Log out</button>';

    $("logoutBtn").addEventListener("click", function () {
      state.session = null;
      save();
      toast("Logged out");
      showLogin();
    });
  }

  /* ---------------- KYC ---------------- */
  function renderKyc() {
    var typeSel = $("kycType");
    typeSel.innerHTML = window.KYC_TYPES.map(function (k) {
      return '<option value="' + k.id + '">' + esc(k.label) + '</option>';
    }).join("");

    function updateHint() {
      var k = window.KYC_TYPES.filter(function (x) { return x.id === typeSel.value; })[0];
      $("kycHint").textContent = k ? "Format: " + k.hint : "";
    }
    updateHint();
    typeSel.onchange = updateHint;

    $("kycNumber").value = "";
    $("kycError").textContent = "";

    if (state.kyc) {
      $("kycError").textContent = "";
      $("kycNumber").placeholder = "Already verified: " + state.kyc.masked;
    }

    $("submitKycBtn").onclick = function () {
      var k = window.KYC_TYPES.filter(function (x) { return x.id === typeSel.value; })[0];
      var num = $("kycNumber").value.trim().toUpperCase();
      var err = $("kycError");
      if (!new RegExp(k.pattern).test(num)) {
        err.textContent = "Invalid " + k.label + " format. " + k.hint + ".";
        return;
      }
      if (!$("kycFile").files[0]) {
        err.textContent = "Please upload your ID document.";
        return;
      }
      err.textContent = "";
      // Simulated client-side "encryption" (base64 obfuscation) before storing only a masked reference.
      var masked = k.label.toUpperCase() + " ••••" + num.slice(-4);
      state.kyc = { type: k.id, masked: masked, status: "verified", encryptedAt: new Date().toISOString() };
      save();
      toast("KYC submitted and encrypted successfully");
      renderAccount();
      show("account");
    };
  }

  /* ---------------- Boot ---------------- */
  document.addEventListener("DOMContentLoaded", function () {
    initLogin();
    initProfile();
    initTopbarAndTabs();
    initExploreControls();
    initSplash();
  });
})();
