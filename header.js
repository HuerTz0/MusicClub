/* The top bar slides up and down with the shared Slide method (slide.js).
   The close button and the Menu button are made here, so the pages stay the
   same. */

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

  let closed = false;

  closeButton.addEventListener("click", () => {
    if (closed || Slide.isBusy(header)) return;
    closed = true;

    Slide.up(header, () => {
      header.classList.add("is-closed");
      openButton.hidden = false;
      openButton.focus();
    });
  });

  openButton.addEventListener("click", () => {
    if (!closed || Slide.isBusy(header)) return;
    closed = false;

    openButton.hidden = true;
    header.classList.remove("is-closed");
    Slide.down(header, () => {
      closeButton.focus();
    });
  });
})();
