/* One drop-down motion for the whole site.

   Slide.down(element, done) grows an element from height 0 to its full height.
   Slide.up(element, done) shrinks it back to 0.
   Slide.isBusy(element) says whether a motion is running on that element.

   Rules for the caller:
   - keep the padding on a child element, so a height of 0 hides everything
   - set the page state (open, closed, classes) before or after the motion
   - the element gets overflow hidden and a height of 0 or auto when the
     motion ends */

const Slide = (function () {
  const DURATION = 260;
  const REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const busy = new WeakSet();

  function isBusy(element) {
    return busy.has(element);
  }

  /* Run the end step once: when the height stops moving, or after a wait in
     case the browser sends no event. */
  function settle(element, done) {
    let finished = false;
    const timer = setTimeout(finish, DURATION + 200);
    element.addEventListener("transitionend", onChange);

    function onChange(event) {
      if (event.propertyName === "height") finish();
    }

    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      element.removeEventListener("transitionend", onChange);
      busy.delete(element);
      done();
    }
  }

  function down(element, done) {
    if (!element) return false;
    const end = done || function () {};
    if (busy.has(element)) return false;

    if (REDUCE) {
      element.style.height = "";
      end();
      return true;
    }

    busy.add(element);
    element.style.overflow = "hidden";
    element.style.transition = "height " + DURATION + "ms ease";
    element.style.height = "0px";

    const target = element.scrollHeight;
    requestAnimationFrame(() => {
      element.style.height = target + "px";
    });

    settle(element, () => {
      element.style.transition = "";
      element.style.height = "";
      end();
    });

    return true;
  }

  function up(element, done) {
    if (!element) return false;
    const end = done || function () {};
    if (busy.has(element)) return false;

    if (REDUCE) {
      element.style.height = "0px";
      end();
      return true;
    }

    busy.add(element);
    element.style.overflow = "hidden";
    element.style.transition = "height " + DURATION + "ms ease";
    element.style.height = element.scrollHeight + "px";

    requestAnimationFrame(() => {
      element.style.height = "0px";
    });

    settle(element, () => {
      element.style.transition = "";
      element.style.height = "0px";
      end();
    });

    return true;
  }

  return { down: down, up: up, isBusy: isBusy, duration: DURATION };
})();
