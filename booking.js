/* Shared by inner pages (loaded from site.js).
   Turns "Book ..." WhatsApp buttons in the page body into a "Book by Form" link to the
   consultation booking page, and keeps WhatsApp as a second option. */
(function () {
  if (window.__opcBooking) return; // never run twice on one page
  window.__opcBooking = true;
  var BOOK = "/consult.html";
  function wire() {
    var links = document.querySelectorAll("main a[href*='wa.me/2347035749180']");
    Array.prototype.forEach.call(links, function (a) {
      if (a.dataset.booking || !/book/i.test(a.textContent)) return;
      a.dataset.booking = "form";
      var waHref = a.href;
      a.href = BOOK;
      a.removeAttribute("target");
      a.removeAttribute("rel");
      a.textContent = "Book by Form";
      var alt = document.createElement("a");
      alt.className = "btn alt";
      alt.href = waHref;
      alt.target = "_blank";
      alt.rel = "noopener";
      alt.textContent = "Book on WhatsApp";
      alt.dataset.booking = "alt";
      a.insertAdjacentElement("afterend", alt);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
})();
