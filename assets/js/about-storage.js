(() => {
  "use strict";

  const storageKey = "jeyhun-sky-islands-progress-v1";

  // Keep only lasting discoveries and settings; movement state is rebuilt on load.
  function emptyProgress() {
    return {
      discovered: [],
      stars: [],
      achievements: [],
      soundEnabled: false,
      tutorialSeen: false,
    };
  }

  function normalizeProgress(value) {
    const defaults = emptyProgress();
    if (!value || typeof value !== "object") {
      return defaults;
    }

    return {
      discovered: strings(value.discovered),
      stars: strings(value.stars),
      achievements: strings(value.achievements),
      soundEnabled: value.soundEnabled === true,
      tutorialSeen: value.tutorialSeen === true,
    };
  }

  function strings(value) {
    return Array.isArray(value)
      ? value.filter((item) => typeof item === "string")
      : [];
  }

  function load() {
    try {
      const saved = window.localStorage.getItem(storageKey);
      return { progress: saved ? normalizeProgress(JSON.parse(saved)) : emptyProgress(), error: null };
    } catch (error) {
      return { progress: emptyProgress(), error };
    }
  }

  function save(progress) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(normalizeProgress(progress)));
      return { saved: true, error: null };
    } catch (error) {
      return { saved: false, error };
    }
  }

  function clear() {
    try {
      window.localStorage.removeItem(storageKey);
      return { cleared: true, error: null };
    } catch (error) {
      return { cleared: false, error };
    }
  }

  window.SkyStorage = { clear, emptyProgress, load, save };
})();