(() => {
  "use strict";

  const islandColors = ["#7bc6a3", "#74b8c2", "#a6a2df", "#91bd78", "#e5aa70"];

  function createUI(data, callbacks) {
    const elements = {
      game: document.getElementById("sky-game"),
      canvas: document.getElementById("sky-canvas"),
      prompt: document.getElementById("game-prompt"),
      toast: document.getElementById("game-toast"),
      announcer: document.getElementById("game-announcer"),
      explorationCount: document.getElementById("exploration-count"),
      explorationProgress: document.getElementById("exploration-progress"),
      explorationFill: document.getElementById("exploration-fill"),
      starCount: document.getElementById("star-count"),
      islandPath: document.getElementById("island-path"),
      minimapTrack: document.getElementById("minimap-track"),
      minimapPlayer: document.getElementById("minimap-player"),
      quickProfile: document.getElementById("quick-profile"),
      quickProfileGrid: document.getElementById("quick-profile-grid"),
      profileToggle: document.getElementById("quick-view-button"),
      backToGame: document.getElementById("back-to-game-button"),
      landmarkDialog: document.getElementById("landmark-dialog"),
      howToDialog: document.getElementById("how-to-dialog"),
      pauseDialog: document.getElementById("pause-dialog"),
      achievementsDialog: document.getElementById("achievements-dialog"),
      resetDialog: document.getElementById("reset-dialog"),
      completionDialog: document.getElementById("completion-dialog"),
      landmarkTitle: document.getElementById("landmark-title"),
      landmarkContent: document.getElementById("landmark-content"),
      achievementList: document.getElementById("achievement-list"),
      completionStars: document.getElementById("completion-stars"),
      soundButton: document.getElementById("sound-button"),
      pauseSoundButton: document.getElementById("pause-sound-button"),
    };
    const keys = new Set();
    const pressed = { jump: false, dash: false };
    const touch = { left: false, right: false };
    let activeIsland = null;
    let toastTimer = 0;
    let lastDialogTrigger = null;
    let quickViewIsOpen = false;
    let currentState = null;

    buildPath();
    buildMinimap();
    buildQuickView();
    bindButtons();
    bindKeyboard();
    bindDialogs();
    bindTouchControls();

    function bindButtons() {
      document.getElementById("how-to-button").addEventListener("click", openHowTo);
      document.getElementById("quick-view-button").addEventListener("click", openQuickView);
      elements.backToGame.addEventListener("click", closeQuickView);
      document.getElementById("pause-button").addEventListener("click", requestPause);
      document.getElementById("pause-sound-button").addEventListener("click", callbacks.onSoundToggle);
      elements.soundButton.addEventListener("click", callbacks.onSoundToggle);
      document.getElementById("achievements-button").addEventListener("click", openAchievements);
      document.getElementById("fullscreen-button").addEventListener("click", toggleFullscreen);
      document.getElementById("reset-game-button").addEventListener("click", requestReset);
      document.getElementById("pause-reset-button").addEventListener("click", requestReset);
      document.getElementById("confirm-reset-button").addEventListener("click", () => {
        closeDialog(elements.resetDialog);
        callbacks.onReset();
      });
      document.getElementById("resume-button").addEventListener("click", () => {
        closeDialog(elements.pauseDialog);
        callbacks.onResume();
      });
      document.getElementById("pause-how-to-button").addEventListener("click", () => {
        closeDialog(elements.pauseDialog);
        openHowTo();
      });
      document.getElementById("pause-quick-view-button").addEventListener("click", openQuickView);
      document.getElementById("completion-close-button").addEventListener("click", () => closeDialog(elements.completionDialog));
      window.addEventListener("resize", positionMinimapPlayer);
      document.addEventListener("fullscreenchange", updateFullscreenButton);
    }

    function bindKeyboard() {
      document.addEventListener("keydown", (event) => {
        if (isDialogOpen() || quickViewIsOpen) {
          return;
        }

        const key = event.key.toLowerCase();
        const target = event.target instanceof Element ? event.target : null;
        const isControl = target && target.closest("button, a, input, select, textarea, [contenteditable='true']");
        if (isControl && [" ", "spacebar", "enter"].includes(key)) {
          return;
        }
        if (["arrowleft", "arrowright", "arrowup", " ", "spacebar"].includes(key)) {
          event.preventDefault();
        }

        if (key === "escape") {
          event.preventDefault();
          requestPause();
          return;
        }
        if (key === "e" && !event.repeat) {
          callbacks.onInteract();
          return;
        }
        if ([" ", "spacebar", "w", "arrowup"].includes(key) && !event.repeat) {
          pressed.jump = true;
        }
        if (key === "shift" && !event.repeat) {
          pressed.dash = true;
        }
        keys.add(key);
      });

      document.addEventListener("keyup", (event) => {
        keys.delete(event.key.toLowerCase());
      });

      window.addEventListener("blur", () => {
        keys.clear();
        touch.left = false;
        touch.right = false;
      });
    }

    function bindTouchControls() {
      document.querySelectorAll("[data-control]").forEach((button) => {
        const control = button.dataset.control;
        button.addEventListener("pointerdown", (event) => {
          event.preventDefault();
          button.setPointerCapture(event.pointerId);
          if (control === "left" || control === "right") {
            touch[control] = true;
          } else if (control === "jump") {
            pressed.jump = true;
          } else if (control === "interact") {
            callbacks.onInteract();
          }
        });
        button.addEventListener("click", () => {
          if (control === "left" || control === "right") {
            touch[control] = true;
            window.setTimeout(() => {
              touch[control] = false;
            }, 180);
          } else if (control === "jump") {
            pressed.jump = true;
          } else if (control === "interact" && event.detail === 0) {
            callbacks.onInteract();
          }
        });
        const release = () => {
          if (control === "left" || control === "right") {
            touch[control] = false;
          }
        };
        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("lostpointercapture", release);
      });
    }

    function bindDialogs() {
      document.querySelectorAll("dialog").forEach((dialog) => {
        dialog.addEventListener("cancel", (event) => {
          event.preventDefault();
          closeDialog(dialog);
        });
        dialog.addEventListener("click", (event) => {
          if (event.target === dialog) {
            closeDialog(dialog);
          }
        });
        dialog.addEventListener("close", () => {
          if (dialog === elements.howToDialog) {
            callbacks.onTutorialSeen();
          }
          if (!isDialogOpen() && !quickViewIsOpen) {
            callbacks.onResume();
          }
          if (!isDialogOpen() && !quickViewIsOpen) {
            if (dialog === elements.pauseDialog || dialog === elements.howToDialog) {
              elements.canvas.focus();
            } else if (lastDialogTrigger && document.contains(lastDialogTrigger)) {
              lastDialogTrigger.focus();
            }
          }
        });
        dialog.addEventListener("keydown", (event) => {
          if (event.key !== "Tab") {
            return;
          }
          const focusable = Array.from(dialog.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )).filter((element) => !element.hidden);
          if (focusable.length === 0) {
            event.preventDefault();
            return;
          }
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        });
      });

      document.querySelectorAll("[data-close-dialog]").forEach((button) => {
        button.addEventListener("click", () => closeDialog(button.closest("dialog")));
      });
    }

    function buildPath() {
      const islands = data.islands.map((island, index) => ({ ...island, index, secret: false }));
      elements.islandPath.replaceChildren(...islands.map((island) => {
        const item = document.createElement("li");
        item.className = "island-node";
        item.dataset.islandId = island.id;
        item.style.setProperty("--island-color", islandColors[island.index]);
        const dot = document.createElement("span");
        dot.className = "island-dot";
        dot.setAttribute("aria-hidden", "true");
        const label = document.createElement("span");
        label.className = "island-node-label";
        label.textContent = island.title.replace(" Island", "");
        item.append(dot, label);
        return item;
      }));
    }

    function buildMinimap() {
      data.islands.forEach((island) => {
        const marker = document.createElement("span");
        marker.className = "minimap-node";
        marker.dataset.islandId = island.id;
        marker.style.left = `${(island.x / data.world.width) * 100}%`;
        marker.title = island.title;
        elements.minimapTrack.append(marker);
      });
      const secret = document.createElement("span");
      secret.className = "minimap-node minimap-secret";
      secret.dataset.islandId = data.hiddenIsland.id;
      secret.style.left = `${(data.hiddenIsland.x / data.world.width) * 100}%`;
      secret.setAttribute("aria-label", "Hidden island");
      elements.minimapTrack.append(secret);
      positionMinimapPlayer();
    }

    function buildQuickView() {
      const cards = data.islands.map((island) => {
        const card = document.createElement("article");
        card.className = "quick-profile-card";
        const heading = document.createElement("h3");
        heading.textContent = island.title.replace(" Island", "");
        card.append(heading);
        appendContent(card, island.content);
        return card;
      });
      elements.quickProfileGrid.replaceChildren(...cards);
    }

    function appendContent(container, content) {
      (content.paragraphs || []).forEach((paragraph) => {
        const element = document.createElement("p");
        element.textContent = paragraph;
        container.append(element);
      });
      if (content.items && content.items.length) {
        const list = document.createElement("ul");
        content.items.forEach((item) => {
          const listItem = document.createElement("li");
          listItem.textContent = item;
          list.append(listItem);
        });
        container.append(list);
      }
      if (content.link) {
        const link = document.createElement("a");
        link.className = "text-link";
        link.href = content.link.href;
        link.textContent = content.link.label;
        container.append(link);
      }
    }

    function update(state, player, nearbyIsland) {
      currentState = state;
      const discoveredCount = state.discovered.size;
      const totalIslands = data.islands.length;
      elements.explorationCount.textContent = `${discoveredCount} / ${totalIslands} islands`;
      elements.explorationProgress.setAttribute("aria-valuenow", String(discoveredCount));
      elements.explorationFill.style.width = `${(discoveredCount / totalIslands) * 100}%`;
      elements.starCount.textContent = `${state.collectedStars.size} / ${data.stars.length}`;
      elements.prompt.hidden = !nearbyIsland;
      elements.prompt.classList.toggle("is-visible", Boolean(nearbyIsland));
      if (nearbyIsland && activeIsland !== nearbyIsland.id) {
        activeIsland = nearbyIsland.id;
        announce(`${nearbyIsland.title}. Press E or tap the interact button to open.`);
      } else if (!nearbyIsland) {
        activeIsland = null;
      }

      document.querySelectorAll(".island-node").forEach((node) => {
        const unlocked = state.discovered.has(node.dataset.islandId);
        node.classList.toggle("is-discovered", unlocked);
        node.setAttribute("aria-label", `${node.querySelector(".island-node-label").textContent}, ${unlocked ? "discovered" : "locked"}`);
      });
      document.querySelectorAll(".minimap-node").forEach((node) => {
        const id = node.dataset.islandId;
        node.classList.toggle("is-discovered", state.discovered.has(id) || id === "hidden" && state.secretFound);
        node.classList.toggle("is-hidden", id === "hidden" && !state.secretFound);
      });
      elements.minimapPlayer.style.left = `${(player.x / data.world.width) * 100}%`;
    }

    function updateAchievements(state) {
      const items = data.achievements.map((achievement) => {
        const unlocked = state.achievements.has(achievement.id);
        const item = document.createElement("li");
        item.className = unlocked ? "achievement-item is-unlocked" : "achievement-item";
        const icon = document.createElement("span");
        icon.className = "achievement-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = unlocked ? "✦" : "◇";
        const body = document.createElement("span");
        const title = document.createElement("strong");
        title.textContent = achievement.hidden && !unlocked ? "???" : achievement.title;
        const description = document.createElement("span");
        description.textContent = achievement.hidden && !unlocked ? "A secret milestone is waiting somewhere." : achievement.description;
        body.append(title, description);
        item.append(icon, body);
        return item;
      });
      elements.achievementList.replaceChildren(...items);
    }

    function openLandmark(island) {
      elements.landmarkTitle.textContent = island.title;
      elements.landmarkContent.replaceChildren();
      appendContent(elements.landmarkContent, island.content);
      callbacks.onPause();
      showDialog(elements.landmarkDialog);
      announce(`${island.title} opened.`);
    }

    function openHowTo() {
      callbacks.onPause();
      showDialog(elements.howToDialog);
    }

    function openAchievements() {
      if (currentState) {
        updateAchievements(currentState);
      }
      callbacks.onPause();
      showDialog(elements.achievementsDialog);
    }

    function showPause() {
      syncSoundButtons(currentState ? currentState.soundEnabled : false);
      showDialog(elements.pauseDialog);
    }

    function requestPause() {
      if (isDialogOpen() || quickViewIsOpen) {
        return;
      }
      callbacks.onPause();
      showPause();
    }

    function requestReset() {
      if (elements.pauseDialog.open) {
        closeDialog(elements.pauseDialog);
      }
      callbacks.onPause();
      showDialog(elements.resetDialog);
    }

    function showDialog(dialog) {
      if (!dialog || dialog.open) {
        return;
      }
      lastDialogTrigger = document.activeElement;
      keys.clear();
      touch.left = false;
      touch.right = false;
      dialog.showModal();
      const firstFocusable = dialog.querySelector("button, a[href]");
      if (firstFocusable) {
        firstFocusable.focus();
      }
    }

    function closeDialog(dialog) {
      if (dialog && dialog.open) {
        dialog.close();
      }
    }

    function isDialogOpen() {
      return Array.from(document.querySelectorAll("dialog")).some((dialog) => dialog.open);
    }

    function openQuickView() {
      if (elements.pauseDialog.open) {
        closeDialog(elements.pauseDialog);
      }
      if (isDialogOpen()) {
        document.querySelectorAll("dialog[open]").forEach((dialog) => closeDialog(dialog));
      }
      callbacks.onPause();
      quickViewIsOpen = true;
      elements.game.hidden = true;
      elements.quickProfile.hidden = false;
      elements.quickProfile.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
      elements.backToGame.focus();
    }

    function closeQuickView() {
      quickViewIsOpen = false;
      elements.quickProfile.hidden = true;
      elements.game.hidden = false;
      callbacks.onResume();
      elements.canvas.focus();
    }

    function showCompletion(state) {
      elements.completionStars.textContent = `Stars collected: ${state.collectedStars.size} / ${data.stars.length}`;
      callbacks.onPause();
      showDialog(elements.completionDialog);
      announce("Journey complete. All five main islands discovered.");
    }

    function showMessage(message, duration) {
      window.clearTimeout(toastTimer);
      elements.toast.textContent = message;
      elements.toast.hidden = false;
      elements.toast.classList.add("is-visible");
      toastTimer = window.setTimeout(() => {
        elements.toast.classList.remove("is-visible");
        elements.toast.hidden = true;
      }, duration || 2200);
    }

    function showStorageError() {
      showMessage("Progress could not be saved in this browser. You can still play this visit.", 4200);
    }

    function announce(message) {
      elements.announcer.textContent = "";
      window.setTimeout(() => {
        elements.announcer.textContent = message;
      }, 30);
    }

    function syncSoundButtons(enabled) {
      elements.soundButton.setAttribute("aria-pressed", String(enabled));
      elements.soundButton.setAttribute("aria-label", enabled ? "Turn sound off" : "Turn sound on");
      elements.soundButton.title = enabled ? "Sound on" : "Sound off";
      elements.pauseSoundButton.setAttribute("aria-pressed", String(enabled));
      elements.pauseSoundButton.textContent = enabled ? "Sound on" : "Sound off";
    }

    function toggleFullscreen() {
      const target = elements.game;
      if ((!document.fullscreenElement && typeof target.requestFullscreen !== "function")
        || (document.fullscreenElement && typeof document.exitFullscreen !== "function")) {
        showMessage("Fullscreen is unavailable in this browser.", 2600);
        return;
      }
      const operation = document.fullscreenElement
        ? document.exitFullscreen()
        : target.requestFullscreen();
      Promise.resolve(operation).catch(() => showMessage("Fullscreen is unavailable in this browser.", 2600));
    }

    function updateFullscreenButton() {
      const isFullscreen = Boolean(document.fullscreenElement);
      const button = document.getElementById("fullscreen-button");
      button.setAttribute("aria-label", isFullscreen ? "Exit fullscreen" : "Enter fullscreen");
      button.title = isFullscreen ? "Exit fullscreen" : "Fullscreen";
    }

    function positionMinimapPlayer() {
      if (!elements.minimapPlayer) {
        return;
      }
      elements.minimapPlayer.style.left = "0%";
    }

    function consumeInput() {
      const input = {
        left: keys.has("a") || keys.has("arrowleft") || touch.left,
        right: keys.has("d") || keys.has("arrowright") || touch.right,
        jumpPressed: pressed.jump,
        dashPressed: pressed.dash,
      };
      pressed.jump = false;
      pressed.dash = false;
      return input;
    }

    function openFirstVisitTutorial() {
      openHowTo();
    }

    return {
      announce,
      consumeInput,
      openFirstVisitTutorial,
      openLandmark,
      showCompletion,
      showMessage,
      showStorageError,
      syncSoundButtons,
      update,
      updateAchievements,
    };
  }

  window.SkyUI = { createUI };
})();