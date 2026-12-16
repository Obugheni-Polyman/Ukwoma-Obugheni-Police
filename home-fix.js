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

  // 3. "Book" buttons open the consultation booking page; WhatsApp stays as another option
  var BOOK = "/consult.html";
  function wireBookingButtons() {
    var links = document.querySelectorAll("a[href*='wa.me/2347035749180']");
    Array.prototype.forEach.call(links, function (a) {
      if (a.dataset.booking || !/book/i.test(a.textContent)) return;
      a.dataset.booking = "form";
      var waHref = a.href;
      a.href = BOOK;
      a.removeAttribute("target");
      if (a.closest("header")) {
        a.textContent = "Book by Form";
        var alt = document.createElement("a");
        alt.className = "btn alt";
        alt.href = waHref;
        alt.target = "_blank";
        alt.rel = "noopener";
        alt.textContent = "Book on WhatsApp";
        alt.dataset.booking = "alt";
        a.insertAdjacentElement("afterend", alt);
      }
    });
  }

  function init() { addEmails(); wireBookingButtons(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
