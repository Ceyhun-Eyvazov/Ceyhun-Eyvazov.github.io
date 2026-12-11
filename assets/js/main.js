const navToggle = document.querySelector("[data-nav-toggle]");
const siteNav = document.querySelector("[data-nav]");

if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const isOpen = navToggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  siteNav.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      navToggle.focus();
    }
  });

  function setMenuOpen(isOpen) {
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
    siteNav.dataset.open = String(isOpen);
  }
}

const typingText = document.querySelector("[data-typing-text]");

if (typingText && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const phrases = [
    "first-year Electrical Engineering student",
    "hands-on electronics and robotics enthusiast",
    "football fan",
  ];
  let phraseIndex = 0;
  let characterIndex = phrases[0].length;
  let deleting = true;

  function typeNextCharacter() {
    const phrase = phrases[phraseIndex];
    characterIndex += deleting ? -1 : 1;
    typingText.textContent = phrase.slice(0, characterIndex);

    let delay = deleting ? 55 : 90;
    if (!deleting && characterIndex === phrase.length) {
      deleting = true;
      delay = 1400;
    } else if (deleting && characterIndex === 0) {
      deleting = false;
      phraseIndex = (phraseIndex + 1) % phrases.length;
      delay = 350;
    }

    window.setTimeout(typeNextCharacter, delay);
  }

  window.setTimeout(typeNextCharacter, 1400);
}
