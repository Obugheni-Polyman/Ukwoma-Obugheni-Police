/* Shared booking form for inner pages. Add to any page with:
   <script src="/booking.js" defer></script>
   It turns "Book ..." WhatsApp buttons in the page body into a "Book by Form" pop-up
   and keeps WhatsApp as a second option. */
(function () {
  var FORM_URL = "https://formspree.io/f/xbdnyvpb";
  var WA = "https://wa.me/2347035749180?text=" + encodeURIComponent("Hello, I would like to book a consultation.");
  var modal, lastFocus;

  var css = document.createElement("style");
  css.textContent =
    "#book-popup{position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:2000;display:none;align-items:center;justify-content:center;padding:20px}" +
    "#book-popup.on{display:flex}" +
    "#book-popup .box{background:#fff;color:#222;padding:28px;border-radius:18px;max-width:520px;width:100%;max-height:92vh;overflow:auto;box-shadow:0 30px 60px -20px rgba(0,0,0,.6)}" +
    "#book-popup h3{color:#0A2342;font-size:1.35rem;margin:0 0 4px}" +
    "#book-popup label{display:block;font-weight:600;color:#0A2342;margin-top:6px;font-size:.92rem}" +
    "#book-popup input,#book-popup select,#book-popup textarea{width:100%;padding:13px;margin:6px 0 8px;border:1px solid #cfc8b3;border-radius:12px;font:inherit;background:#fff;color:#222}" +
    "#book-popup .row2{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}" +
    "@media(max-width:480px){#book-popup .row2{grid-template-columns:1fr}}" +
    "#book-popup .hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}" +
    "#book-popup .note{font-size:.9rem;color:#555;margin:4px 0 8px}" +
    "#book-popup .cancel{background:#ddd;color:#000;box-shadow:none}" +
    "#book-popup .btn{display:block;width:100%;text-align:center;margin:8px 0 0}" +
    "#book-status{margin:10px 0;font-weight:600}";
  document.head.appendChild(css);

  function buildModal() {
    modal = document.createElement("div");
    modal.id = "book-popup";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "book-title");
    modal.innerHTML =
      '<div class="box">' +
      '<h3 id="book-title">Book a consultation</h3>' +
      '<p class="note">Tell us what you need and when suits you. We confirm by email or WhatsApp within one business day.</p>' +
      '<form id="book-form">' +
      '<input type="hidden" name="_subject" value="New consultation booking request">' +
      '<input class="hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label for="bk-name">Full name</label><input id="bk-name" name="name" autocomplete="name" required>' +
      '<div class="row2"><div><label for="bk-email">Email</label><input id="bk-email" type="email" name="email" autocomplete="email" required></div>' +
      '<div><label for="bk-phone">Phone or WhatsApp</label><input id="bk-phone" type="tel" name="phone" autocomplete="tel" required></div></div>' +
      '<label for="bk-service">What do you need help with?</label>' +
      '<select id="bk-service" name="service"><option>Consulting</option><option>Research support</option><option>Special education and IEP</option><option>EV training</option><option>Website setup</option><option>Something else</option></select>' +
      '<label for="bk-meet">How would you like to meet?</label>' +
      '<select id="bk-meet" name="meeting"><option>Phone call</option><option>WhatsApp chat</option><option>Video call</option></select>' +
      '<div class="row2"><div><label for="bk-date">Preferred date</label><input id="bk-date" type="date" name="date"></div>' +
      '<div><label for="bk-time">Preferred time</label><select id="bk-time" name="time"><option>Morning</option><option>Afternoon</option><option>Evening</option></select></div></div>' +
      '<label for="bk-msg">Anything we should know? (optional)</label><textarea id="bk-msg" name="message" rows="3"></textarea>' +
      '<button class="btn" type="submit">Request my consultation</button>' +
      '<p id="book-status" role="status" aria-live="polite"></p>' +
      '<p class="note" style="text-align:center">Prefer to talk now? <a href="' + WA + '" target="_blank" rel="noopener">WhatsApp us</a> or <a href="tel:+2347035749180">call +234 703 574 9180</a>.</p>' +
      '<button class="btn cancel" type="button" id="book-close">Close</button>' +
      '</form></div>';
    document.body.appendChild(modal);

    var d = new Date();
    document.getElementById("bk-date").min =
      d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

    var form = document.getElementById("book-form"), status = document.getElementById("book-status");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      status.style.color = "";
      status.textContent = "Sending…";
      fetch(FORM_URL, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) {
          if (r.ok) {
            form.reset();
            status.style.color = "#0f6b46";
            status.textContent = "Request received. We will confirm your booking by email or WhatsApp within one business day.";
          } else {
            status.style.color = "#b3261e";
            status.textContent = "Something went wrong. Please use the WhatsApp link below.";
          }
        })
        .catch(function () {
          status.style.color = "#b3261e";
          status.textContent = "Network error. Please use the WhatsApp link below.";
        })
        .finally(function () { btn.disabled = false; });
    });
    document.getElementById("book-close").addEventListener("click", closeBooking);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeBooking(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeBooking(); });
  }
  function openBooking(from) {
    if (!modal) buildModal();
    lastFocus = from || document.activeElement;
    modal.classList.add("on");
    document.body.style.overflow = "hidden";
    document.getElementById("bk-name").focus();
  }
  function closeBooking() {
    if (!modal || !modal.classList.contains("on")) return;
    modal.classList.remove("on");
    document.body.style.overflow = "auto";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function wire() {
    var links = document.querySelectorAll("main a[href*='wa.me/2347035749180']");
    Array.prototype.forEach.call(links, function (a) {
      if (!/book/i.test(a.textContent)) return;
      var waHref = a.href;
      a.href = "#book";
      a.removeAttribute("target");
      a.textContent = "Book by Form";
      a.addEventListener("click", function (e) { e.preventDefault(); openBooking(a); });
      var alt = document.createElement("a");
      alt.className = "btn alt";
      alt.href = waHref;
      alt.target = "_blank";
      alt.rel = "noopener";
      alt.textContent = "Book on WhatsApp";
      a.insertAdjacentElement("afterend", alt);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
})();
