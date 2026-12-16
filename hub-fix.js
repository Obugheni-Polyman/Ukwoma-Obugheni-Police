(function () {
  if (window.__opcHub) return; // never run twice on one page
  window.__opcHub = true;

  // 1. Premium look (added last so it wins over the page's own styles)
  var css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/hub-premium.css";
  document.head.appendChild(css);

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  // 2. Replace the three hand-activated monthly tiers with one card that leads to the shop's VIP plans
  var wrap = document.querySelector("#membership .wrap");
  if (wrap) {
    wrap.textContent = "";
    wrap.appendChild(el("h2", "", "VIP Membership"));
    wrap.appendChild(el("p", "intro",
      "One membership, three plans. Join in the shop and your access starts automatically after payment. " +
      "VIP does not renew by itself, and we email you a reminder before it ends."));

    var grid = el("div", "grid");
    grid.style.maxWidth = "520px";
    grid.style.margin = "0 auto";

    var card = el("div", "card");
    card.style.border = "2px solid var(--g)";
    card.appendChild(el("span", "badge", "Automatic access"));
    card.appendChild(el("h3", "", "VIP Membership"));
    var price = el("div", "price", "From ₦5,000");
    var small = el("small", "", " / 30 days");
    small.style.cssText = "font-size:.9rem;font-weight:400";
    price.appendChild(small);
    card.appendChild(price);

    var ul = el("ul", "l");
    [
      "Free access to selected products",
      "50% off our other products",
      "Members-only downloads area",
      "WhatsApp support and early access to new releases",
      "Quarterly (90 days) and yearly (365 days) plans save more",
      "No auto-renewal, with an email reminder before it ends"
    ].forEach(function (t) { ul.appendChild(el("li", "", t)); });
    card.appendChild(ul);

    var push = el("div", "push");
    var join = el("a", "btn", "See VIP plans");
    join.href = "/shop.html";
    var ask = el("a", "btn alt", "Ask on WhatsApp");
    ask.href = "https://wa.me/2347035749180?text=" + encodeURIComponent("Hello, I have a question about VIP membership.");
    ask.target = "_blank";
    ask.rel = "noopener";
    push.appendChild(join);
    push.appendChild(ask);
    card.appendChild(push);

    grid.appendChild(card);
    wrap.appendChild(grid);
  }

  // 3. The "Shop" menu link goes to the new shop
  var shop = document.querySelector(".navbar a[href='/resources.html']");
  if (shop) shop.href = "/shop.html";
})();
