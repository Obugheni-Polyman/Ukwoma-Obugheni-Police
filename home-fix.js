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
    // "Get In Touch" section
    var c = document.querySelector("#contact a[href^='mailto:InfoOPCww']");
    if (c && !document.querySelector("#contact a[href='mailto:" + EMAIL + "']")) {
      var or = document.createElement("span");
      or.textContent = " or ";
      c.insertAdjacentElement("afterend", mail(EMAIL));
      c.insertAdjacentElement("afterend", or);
    }
    // Footer "Reach Us" column
    var f = document.querySelector("footer a[href^='mailto:InfoOPCww']");
    var li = f && f.closest("li");
    if (li && !document.querySelector("footer a[href='mailto:" + EMAIL + "']")) {
      var item = document.createElement("li");
      item.appendChild(mail(EMAIL));
      li.insertAdjacentElement("afterend", item);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addEmails);
  else addEmails();
})();
