(() => {
  "use strict";

  const data = window.SKY_ISLANDS_DATA;
  const canvas = document.getElementById("sky-canvas");
  if (!data || !canvas || !window.SkyPhysics || !window.SkyRenderer || !window.SkyUI || !window.SkyStorage) {
    console.error("Sky Islands could not start because a required game module is missing.");
    return;
  }

  const loaded = window.SkyStorage.load();
  const islandIds = new Set(data.islands.map((island) => island.id));
  const starIds = new Set(data.stars.map((star) => star.id));
  const achievementIds = new Set(data.achievements.map((achievement) => achievement.id));
  const state = {
    discovered: new Set(loaded.progress.discovered.filter((id) => islandIds.has(id))),
    collectedStars: new Set(loaded.progress.stars.filter((id) => starIds.has(id))),
    achievements: new Set(loaded.progress.achievements.filter((id) => achievementIds.has(id))),
    soundEnabled: loaded.progress.soundEnabled,
    tutorialSeen: loaded.progress.tutorialSeen,
    secretFound: false,
    paused: false,
    journeyComplete: false,
    endingProgress: 0,
    endingTime: 0,
    endingDialogShown: false,
  };
  state.secretFound = state.achievements.has("cloudfinder");

  let platforms = window.SkyPhysics.createPlatforms(data);
  let player = window.SkyPhysics.createPlayer(data.playerStart);
  let checkpoint = getResumeCheckpoint(loaded.progress.discovered);
  if (state.discovered.size > 0) {
    player.x = checkpoint.x;
    player.y = checkpoint.y - player.height;
  }
  const renderer = window.SkyRenderer.createRenderer(canvas, data);
  renderer.resetCamera(player);
  const audio = window.SkyAudio.createAudio(() => {
    state.soundEnabled = false;
    ui.syncSoundButtons(false);
    ui.showMessage("Sound effects are unavailable in this browser.", 2600);
    saveProgress();
  });
  audio.setEnabled(state.soundEnabled);

  const ui = window.SkyUI.createUI(data, {
    onPause() {
      state.paused = true;
    },
    onResume() {
      state.paused = false;
    },
    onInteract: interact,
    onReset: resetGame,
    onSoundToggle: toggleSound,
    onTutorialSeen: markTutorialSeen,
  });

  const physicsCallbacks = {
    onJump(doubleJump) {
      audio.play("jump");
      if (doubleJump) {
        ui.showMessage("Double jump!", 900);
      }
    },
    onDash() {
      audio.play("dash");
    },
    onBounce() {
      audio.play("jump");
      ui.showMessage("Spring cloud!", 1000);
    },
    onHazard() {
      ui.showMessage("A soft gust pushed me back.", 1100);
    },
    onFall() {
      window.SkyPhysics.respawnPlayer(player, checkpoint);
      audio.play("land");
      ui.showMessage("Back to my last island.", 1400);
    },
    onCheckpoint(islandId) {
      setCheckpoint(islandId);
    },
  };

  let elapsedTime = 0;
  const loop = window.SkyLoop.createLoop(step, render);
  loop.start();
  ui.update(state, player, null);
  ui.syncSoundButtons(state.soundEnabled);
  if (state.discovered.size === data.islands.length) {
    awardAchievement("island-surveyor");
    beginEnding();
  }
  if (loaded.error) {
    ui.showStorageError();
  }
  if (!state.tutorialSeen) {
    ui.openFirstVisitTutorial();
  }

  function step(deltaTime) {
    elapsedTime += deltaTime;
    if (state.paused) {
      return;
    }

    window.SkyPhysics.updatePlatforms(platforms, deltaTime);
    const controls = ui.consumeInput();
    window.SkyPhysics.updatePlayer(
      player,
      controls,
      platforms,
      data.hazards,
      data.world,
      deltaTime,
      physicsCallbacks
    );
    renderer.updateCamera(player, deltaTime);
    collectStars();

    const islands = state.secretFound ? [...data.islands, data.hiddenIsland] : data.islands;
    const nearbyIsland = window.SkyPhysics.findNearbyIsland(player, islands);
    ui.update(state, player, nearbyIsland);
    updateEnding(deltaTime);
  }

  function render() {
    renderer.render(player, platforms, state, elapsedTime);
  }

  function setCheckpoint(islandId) {
    if (islandId === data.hiddenIsland.id) {
      checkpoint = { x: player.x, y: data.hiddenIsland.y };
      if (!state.secretFound) {
        state.secretFound = true;
        awardAchievement("cloudfinder");
        audio.play("secret");
        ui.showMessage("Hidden island discovered!", 2400);
        ui.announce("Secret discovery: the Quiet Island. Achievement unlocked: Cloudfinder.");
        saveProgress();
      }
      return;
    }

    const island = data.islands.find((item) => item.id === islandId);
    if (!island) {
      return;
    }

    checkpoint = { x: player.x, y: island.y };
    if (!state.discovered.has(islandId)) {
      state.discovered.add(islandId);
      audio.play("discover");
      ui.showMessage(`${island.title} discovered!`, 2100);
      ui.announce(`${island.title} discovered. Stand near its landmark and interact to read this chapter.`);
      saveProgress();
      if (state.discovered.size === data.islands.length) {
        awardAchievement("island-surveyor");
        beginEnding();
      }
    }
  }

  function collectStars() {
    data.stars.forEach((star) => {
      if (star.hidden && !state.secretFound) {
        return;
      }
      if (state.collectedStars.has(star.id)) {
        return;
      }

      const starBounds = { x: star.x - 9, y: star.y - 9, width: 18, height: 18 };
      if (!window.SkyPhysics.intersects(player, starBounds)) {
        return;
      }

      state.collectedStars.add(star.id);
      audio.play("collect");
      ui.showMessage(`Star collected · ${state.collectedStars.size}/${data.stars.length}`, 1000);
      saveProgress();
      if (state.collectedStars.size === data.stars.length) {
        awardAchievement("star-cartographer");
      }
    });
  }

  function interact() {
    if (state.paused) {
      return;
    }
    const islands = state.secretFound ? [...data.islands, data.hiddenIsland] : data.islands;
    const island = window.SkyPhysics.findNearbyIsland(player, islands);
    if (island) {
      ui.openLandmark(island);
    } else {
      ui.showMessage("I need to get closer to a landmark.", 1300);
    }
  }

  function awardAchievement(id) {
    if (state.achievements.has(id)) {
      return;
    }
    state.achievements.add(id);
    const achievement = data.achievements.find((item) => item.id === id);
    if (achievement) {
      ui.showMessage(`Achievement unlocked: ${achievement.title}`, 2600);
      ui.announce(`Achievement unlocked: ${achievement.title}.`);
    }
    saveProgress();
  }

  function beginEnding() {
    if (state.journeyComplete) {
      return;
    }
    state.journeyComplete = true;
    state.endingProgress = 0;
    state.endingTime = 0;
    ui.showMessage("Every island is on my map. The sun is coming up.", 2600);
  }

  function updateEnding(deltaTime) {
    if (!state.journeyComplete || state.endingDialogShown) {
      return;
    }
    state.endingTime += deltaTime;
    state.endingProgress = Math.min(1, state.endingTime / 2.4);
    if (state.endingProgress >= 1) {
      state.endingDialogShown = true;
      saveProgress();
      ui.showCompletion(state);
    }
  }

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    audio.setEnabled(state.soundEnabled);
    ui.syncSoundButtons(state.soundEnabled);
    ui.showMessage(state.soundEnabled ? "Sound effects on." : "Sound effects off.", 1300);
    saveProgress();
  }

  function markTutorialSeen() {
    if (state.tutorialSeen) {
      return;
    }
    state.tutorialSeen = true;
    saveProgress();
  }

  function resetGame() {
    const result = window.SkyStorage.clear();
    state.discovered.clear();
    state.collectedStars.clear();
    state.achievements.clear();
    state.soundEnabled = false;
    state.tutorialSeen = false;
    state.secretFound = false;
    state.journeyComplete = false;
    state.endingProgress = 0;
    state.endingTime = 0;
    state.endingDialogShown = false;
    state.paused = false;
    platforms = window.SkyPhysics.createPlatforms(data);
    player = window.SkyPhysics.createPlayer(data.playerStart);
    checkpoint = { x: data.playerStart.x, y: data.islands[0].y };
    renderer.resetCamera(player);
    elapsedTime = 0;
    audio.setEnabled(false);
    ui.syncSoundButtons(false);
    ui.update(state, player, null);
    if (!result.cleared) {
      ui.showStorageError();
    } else {
      ui.showMessage("My sky islands are ready to explore again.", 2000);
    }
    ui.openFirstVisitTutorial();
  }

  function saveProgress() {
    const result = window.SkyStorage.save({
      discovered: Array.from(state.discovered),
      stars: Array.from(state.collectedStars),
      achievements: Array.from(state.achievements),
      soundEnabled: state.soundEnabled,
      tutorialSeen: state.tutorialSeen,
    });
    if (!result.saved) {
      ui.showStorageError();
    }
  }

  function getResumeCheckpoint(savedIslands) {
    const lastIslandId = Array.isArray(savedIslands)
      ? [...savedIslands].reverse().find((id) => islandIds.has(id))
      : null;
    const island = data.islands.find((item) => item.id === lastIslandId) || data.islands[0];
    if (lastIslandId) {
      return { x: island.x + 30, y: island.y };
    }
    return { x: data.playerStart.x, y: data.islands[0].y };
  }
})();
