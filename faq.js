/* Smooth open and close for the FAQ answers on faq.html.
   The browser cannot animate a open/close by itself, so this script
   grows and shrinks the height of each answer. */

(function () {
  const DURATION = "260ms";

  /* Some people ask the system to turn motion off. Keep the plain behaviour. */
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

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

    let busy = false;

    summary.addEventListener("click", (event) => {
      event.preventDefault();
      if (busy) return;
      busy = true;

      body.style.transition = "height " + DURATION + " ease";

      if (item.open) {
        body.style.height = body.scrollHeight + "px";
        requestAnimationFrame(() => {
          body.style.height = "0px";
        });
        settle(() => {
          item.open = false;
          body.style.height = "0px";
        });
      } else {
        item.open = true;
        const target = body.scrollHeight;
        body.style.height = "0px";
        requestAnimationFrame(() => {
          body.style.height = target + "px";
        });
        settle(() => {
          body.style.height = "";
        });
      }
    });

    /* Run the end step once, either when the height stops moving or after a
       short wait, in case the browser sends no event. */
    function settle(end) {
      let done = false;
      const timer = setTimeout(finish, 500);
      body.addEventListener("transitionend", onChange);

      function onChange(e) {
        if (e.propertyName === "height") finish();
      }

      function finish() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        body.removeEventListener("transitionend", onChange);
        body.style.transition = "";
        end();
        busy = false;
      }
    }
  });
})();
