(() => {
  "use strict";

  const stepDuration = 1 / 60;

  // Fixed simulation steps keep movement consistent across refresh rates.
  function createLoop(step, render) {
    let animationFrame = 0;
    let previousTime = 0;
    let accumulator = 0;
    let running = false;

    function frame(time) {
      if (!running) {
        return;
      }

      if (document.hidden) {
        previousTime = 0;
        accumulator = 0;
        return;
      }
      animationFrame = window.requestAnimationFrame(frame);

      const currentTime = time / 1000;
      if (previousTime === 0) {
        previousTime = currentTime;
      }

      accumulator = Math.min(accumulator + currentTime - previousTime, 0.12);
      previousTime = currentTime;

      while (accumulator >= stepDuration) {
        step(stepDuration);
        accumulator -= stepDuration;
      }

      render(accumulator / stepDuration);
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        window.cancelAnimationFrame(animationFrame);
        previousTime = 0;
        accumulator = 0;
      } else if (running) {
        previousTime = 0;
        animationFrame = window.requestAnimationFrame(frame);
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return {
      start() {
        if (running) {
          return;
        }
        running = true;
        previousTime = 0;
        accumulator = 0;
        animationFrame = window.requestAnimationFrame(frame);
      },
      stop() {
        running = false;
        window.cancelAnimationFrame(animationFrame);
      },
    };
  }

  window.SkyLoop = { createLoop };
})();