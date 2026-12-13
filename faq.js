/* FAQ answers open and close with the shared Slide method (slide.js). */

(function () {
  document.querySelectorAll(".faq-item").forEach((item) => {
    const summary = item.querySelector("summary");
    const body = item.querySelector(".faq-body");
    if (!summary || !body) return;

    /* Put the padding on an inner box, so a height of 0 hides the answer. */
    const inner = document.createElement("div");
    inner.className = "faq-body-inner";
    while (body.firstChild) inner.appendChild(body.firstChild);
    body.appendChild(inner);
    item.classList.add("is-animated");

    if (!item.open) body.style.height = "0px";

    summary.addEventListener("click", (event) => {
      event.preventDefault();
      if (Slide.isBusy(body)) return;

      if (item.open) {
        Slide.up(body, () => {
          item.open = false;
        });
      } else {
        item.open = true;
        Slide.down(body);
      }
    });
  });
})();
