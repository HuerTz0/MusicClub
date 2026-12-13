/* Lets a visitor close the top bar, and open it again.
   Both buttons are made here, so the pages stay the same. */

(function () {
  const header = document.querySelector(".site-header");
  const inner = header && header.querySelector(".header-inner");
  if (!header || !inner) return;

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "nav-close";
  closeButton.setAttribute("aria-label", "Close the top bar");
  closeButton.innerHTML = "<span aria-hidden=\"true\">&times;</span>";
  header.appendChild(closeButton);

  const openButton = document.createElement("button");
  openButton.type = "button";
  openButton.className = "nav-reopen";
  openButton.textContent = "Menu";
  openButton.setAttribute("aria-label", "Show the top bar");
  openButton.hidden = true;
  document.body.appendChild(openButton);

  function setBar(open) {
    header.classList.toggle("is-closed", !open);
    openButton.hidden = open;

    if (open) {
      closeButton.focus();
    } else {
      openButton.focus();
    }
  }

  closeButton.addEventListener("click", () => setBar(false));
  openButton.addEventListener("click", () => setBar(true));
})();
