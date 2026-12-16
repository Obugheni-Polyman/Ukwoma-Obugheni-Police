(function () {
  if (window.__opcApply) return; // never run twice on one page
  window.__opcApply = true;

  // 1. Premium look. Added at the very end of the page so it wins over the form's own styles.
  var css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/apply-premium.css";
  document.body.appendChild(css);

  // 2. Link the Privacy Notice and Terms next to the place where details are submitted
  function addLegal() {
    var agree = document.getElementById("opc-agree");
    if (!agree || document.querySelector("#opc-reg .legal")) return;
    var label = agree.closest("label");
    var p = document.createElement("p");
    p.className = "legal";
    p.appendChild(document.createTextNode("By registering you also agree to our "));
    var t = document.createElement("a");
    t.href = "/terms.html"; t.target = "_blank"; t.rel = "noopener"; t.textContent = "Terms and Refunds";
    var and = document.createTextNode(" and our ");
    var v = document.createElement("a");
    v.href = "/privacy.html"; v.target = "_blank"; v.rel = "noopener"; v.textContent = "Privacy Notice";
    p.appendChild(t); p.appendChild(and); p.appendChild(v); p.appendChild(document.createTextNode("."));
    var anchor = label && label.nextElementSibling && label.nextElementSibling.classList.contains("err") ? label.nextElementSibling : label;
    if (anchor) anchor.insertAdjacentElement("afterend", p);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addLegal);
  else addLegal();
})();
