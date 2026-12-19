(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const payment = byId("payment");
  const months = byId("months");
  function applyDuration() {
    const preset = /^#months-(6|12|24)$/.exec(window.location.hash);
    if (preset) months.value = preset[1];
  }
  const options = Array.from(document.querySelectorAll("[data-months]"));
  const whole = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD", maximumFractionDigits:0});
  const fraction = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD"});
  const money = cents => (cents % 100 === 0 ? whole : fraction).format(cents / 100);

  // Parse dollars once into exact cents. Reject malformed pasted values, never
  // round them or leave an old total visible while the new amount is invalid.
  function centsFrom(text) {
    const cleaned = text.trim().replace(/^\$\s*/, "");
    if (!/^(?:(?:\d{1,6}|\d{1,3},\d{3})(?:\.\d{0,2})?|\.\d{1,2})$/.test(cleaned)) return null;
    const [dollars, cents = ""] = cleaned.replace(",", "").split(".");
    const amount = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
    return amount > 0 ? amount : null;
  }

  // Three houses, twelve windows per house, one light per monthly payment.
  const windows = Array.from({length:36}, (_, index) => {
    const house = Math.floor(index / 12);
    const pane = document.createElementNS("http://www.w3.org/2000/svg", "use");
    pane.setAttribute("href", "#pane");
    pane.setAttribute("x", 100 + house * 153 + (index % 4) * 31);
    pane.setAttribute("y", [78, 59, 83][house] + 43 + Math.floor((index % 12) / 4) * 37);
    byId("windows").append(pane);
    return pane;
  });

  function update() {
    const cents = centsFrom(payment.value);
    const n = Number(months.value);
    const period = n === 1 ? "1 month" : n + " months";
    const valid = cents !== null;
    const total = valid ? money(cents * n) : "—";
    payment.setAttribute("aria-invalid", String(!valid));
    const error = valid ? "" : "Enter $0.01 to $999,999.99 with up to two decimal places.";
    if (byId("error").textContent !== error) byId("error").textContent = error;
    months.setAttribute("aria-valuetext", period);
    byId("period").textContent = period;
    byId("label").textContent = n === 1 ? "One monthly payment" : period + " of payments";
    byId("total").classList.toggle("wide", total.length > 10);
    byId("total").textContent = total;
    const quick = byId("quick-total");
    if (quick) quick.textContent = total;
    byId("equation").textContent = valid ? money(cents) + " × " + period : "Check the payment above.";
    byId("print").disabled = !valid;
    let long = false;
    for (const choice of options) {
      const span = Number(choice.dataset.months);
      const amount = valid ? money(cents * span) : "—";
      choice.setAttribute("aria-pressed", String(n === span));
      choice.querySelector("strong").textContent = amount;
      long ||= amount.length > 10;
    }
    document.querySelector(".compare").classList.toggle("wide", long);
    windows.forEach((pane, i) => pane.classList.toggle("lit", valid && i < n));
    byId("key").hidden = !valid;
  }

  payment.addEventListener("input", update);
  payment.addEventListener("blur", () => {
    const amount = centsFrom(payment.value);
    if (amount !== null) payment.value = money(amount).slice(1);
  });
  months.addEventListener("input", update);
  for (const choice of options) {
    choice.addEventListener("click", () => {
      months.value = choice.dataset.months;
      update();
    });
  }
  byId("reset").addEventListener("click", () => {
    payment.value = payment.defaultValue;
    months.value = months.defaultValue;
    update();
  });
  byId("print").addEventListener("click", () => window.print());
  applyDuration();
  window.addEventListener("hashchange", () => {
    applyDuration();
    update();
  });
  window.addEventListener("pageshow", update);
  update();
  byId("inputs").hidden = false;
})();
