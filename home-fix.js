(function () {
  // 1. Premium styles: added last so they win over the home page's own styles
  var link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/home-premium.css";
  document.head.appendChild(link);

  // 2. Add the second email wherever the home page lists the first one
  var EMAIL = "ukwomao@gmail.com";
  function mail(text) {
    var a = document.createElement("a");
    a.href = "mailto:" + EMAIL;
    a.textContent = text;
    return a;
  }
  function addEmails() {
    var c = document.querySelector("#contact a[href^='mailto:InfoOPCww']");
    if (c && !document.querySelector("#contact a[href='mailto:" + EMAIL + "']")) {
      var or = document.createElement("span");
      or.textContent = " or ";
      c.insertAdjacentElement("afterend", mail(EMAIL));
      c.insertAdjacentElement("afterend", or);
    }
    var f = document.querySelector("footer a[href^='mailto:InfoOPCww']");
    var li = f && f.closest("li");
    if (li && !document.querySelector("footer a[href='mailto:" + EMAIL + "']")) {
      var item = document.createElement("li");
      item.appendChild(mail(EMAIL));
      li.insertAdjacentElement("afterend", item);
    }
  }

  // 3. Booking form pop-up (WhatsApp stays available as another option)
  var FORM_URL = "https://formspree.io/f/xbdnyvpb";
  var WA = "https://wa.me/2347035749180?text=" + encodeURIComponent("Hello, I would like to book a consultation.");
  var modal, lastFocus;

  function buildModal() {
    modal = document.createElement("div");
    modal.id = "book-popup";
    modal.className = "modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "book-title");
    modal.innerHTML =
      '<div class="box">' +
      '<h3 id="book-title">Book a consultation</h3>' +
      '<p class="note" style="margin:4px 0 8px">Tell us what you need and when suits you. We confirm by email or WhatsApp within one business day.</p>' +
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
      '<button class="btn" type="submit" style="width:100%;margin-left:0">Request my consultation</button>' +
      '<p id="book-status" role="status" aria-live="polite"></p>' +
      '<p class="note" style="text-align:center">Prefer to talk now? <a href="' + WA + '" target="_blank" rel="noopener">WhatsApp us</a> or <a href="tel:+2347035749180">call +234 703 574 9180</a>.</p>' +
      '<button class="btn cancel" type="button" id="book-close" style="width:100%;margin-left:0">Close</button>' +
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
  function wireBookingButtons() {
    var links = document.querySelectorAll("a[href*='wa.me/2347035749180']");
    Array.prototype.forEach.call(links, function (a) {
      if (!/book/i.test(a.textContent) || a.closest(".modal")) return;
      var waHref = a.href;
      a.href = "#book";
      a.addEventListener("click", function (e) { e.preventDefault(); openBooking(a); });
      if (a.closest("header")) {
        a.textContent = "Book by Form";
        var alt = document.createElement("a");
        alt.className = "btn alt";
        alt.href = waHref;
        alt.target = "_blank";
        alt.rel = "noopener";
        alt.textContent = "Book on WhatsApp";
        a.insertAdjacentElement("afterend", alt);
      }
    });
  }

  function init() { addEmails(); wireBookingButtons(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
