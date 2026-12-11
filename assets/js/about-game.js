(() => {
  "use strict";

  const gameData = window.ABOUT_GAME_DATA;
  const storageKey = "jeyhun-profile-journey-v1";
  const elements = {
    gameExperience: document.querySelector("#game-experience"),
    plainProfile: document.querySelector("#plain-profile"),
    profileToggle: document.querySelector("#profile-toggle"),
    restartButton: document.querySelector("#restart-game"),
    hudLevelTitle: document.querySelector("#hud-level-title"),
    hudLevelSubtitle: document.querySelector("#hud-level-subtitle"),
    xpCount: document.querySelector("#xp-count"),
    xpTrack: document.querySelector("#xp-track"),
    xpFill: document.querySelector("#xp-fill"),
    journeyPath: document.querySelector("#journey-path"),
    playerMarker: document.querySelector("#player-marker"),
    levelStage: document.querySelector("#level-stage"),
    challengeContent: document.querySelector("#challenge-content"),
    levelFeedback: document.querySelector("#level-feedback"),
    profileCount: document.querySelector("#profile-count"),
    profileReveals: document.querySelector("#profile-reveals"),
    completionScreen: document.querySelector("#completion-screen"),
    finalXp: document.querySelector("#final-xp"),
    confettiContainer: document.querySelector("#confetti-container"),
    storageNotice: document.querySelector("#storage-notice"),
  };
  const state = {
    completedCount: 0,
    quizQuestionIndex: 0,
    gateIndex: 0,
    switches: { A: false, B: false },
    orbStarted: false,
    orbSeconds: 0,
    collectedOrbs: new Set(),
    orbTimerId: null,
    shotsTaken: 0,
    goalsScored: 0,
    completionCelebrated: false,
  };

  function initializeGame() {
    const missingElement = Object.entries(elements).find(([, element]) => !element);
    if (!gameData || !Array.isArray(gameData.levels) || gameData.levels.length !== 5 || missingElement) {
      console.error("The About journey could not start because its data or required page element is missing.");
      return;
    }

    state.completedCount = loadProgress();
    elements.gameExperience.hidden = false;
    elements.plainProfile.hidden = true;
    elements.profileToggle.hidden = false;
    renderGame();
    attachEventListeners();
  }

  function loadProgress() {
    let savedValue;
    try {
      savedValue = window.localStorage.getItem(storageKey);
    } catch (error) {
      reportStorageIssue("read", error);
      return 0;
    }

    if (!savedValue) {
      return 0;
    }

    let savedProgress;
    try {
      savedProgress = JSON.parse(savedValue);
    } catch (error) {
      reportStorageIssue("read", error);
      return 0;
    }

    if (
      !savedProgress
      || savedProgress.version !== 1
      || !Number.isInteger(savedProgress.completedCount)
      || savedProgress.completedCount < 0
    ) {
      return 0;
    }

    return Math.min(savedProgress.completedCount, gameData.levels.length);
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({
        version: 1,
        completedCount: state.completedCount,
      }));
      elements.storageNotice.hidden = true;
      elements.storageNotice.textContent = "";
    } catch (error) {
      reportStorageIssue("save", error);
    }
  }

  function reportStorageIssue(action, error) {
    console.error(`Could not ${action} About journey progress.`, error);
    elements.storageNotice.hidden = false;
    const actionDescription = {
      read: "read saved progress",
      save: "save progress",
      clear: "clear saved progress",
    }[action];
    elements.storageNotice.textContent = `This browser could not ${actionDescription}. Your current run will continue until you close the page.`;
  }

  function renderGame(newlyCompletedIndex = -1) {
    renderHud();
    renderJourneyPath();
    renderProfilePanel(newlyCompletedIndex);

    if (state.completedCount >= gameData.levels.length) {
      renderCompletionScreen();
      if (!state.completionCelebrated) {
        state.completionCelebrated = true;
        launchConfetti();
      }
      return;
    }

    elements.completionScreen.hidden = true;
    renderCurrentLevel();
  }

  function renderHud() {
    const levelIndex = Math.min(state.completedCount, gameData.levels.length - 1);
    const level = gameData.levels[levelIndex];
    const maxXp = gameData.levels.length * gameData.xpPerLevel;
    const xp = state.completedCount * gameData.xpPerLevel;

    elements.hudLevelTitle.textContent = state.completedCount === gameData.levels.length
      ? `Journey complete · ${gameData.levels.length} of ${gameData.levels.length}`
      : `Level ${levelIndex + 1} of ${gameData.levels.length} · ${level.title}`;
    elements.hudLevelSubtitle.textContent = state.completedCount === gameData.levels.length
      ? "All five profile pieces unlocked."
      : level.subtitle;
    elements.xpCount.textContent = `${xp} / ${maxXp} XP`;
    elements.xpTrack.setAttribute("aria-valuemax", String(maxXp));
    elements.xpTrack.setAttribute("aria-valuenow", String(xp));
    elements.xpFill.style.width = `${(xp / maxXp) * 100}%`;
  }

  function renderJourneyPath() {
    const path = document.createDocumentFragment();
    const lastIndex = gameData.levels.length - 1;
    const playerStep = Math.min(state.completedCount, lastIndex);
    const pathProgress = lastIndex === 0 ? 100 : Math.min((state.completedCount / lastIndex) * 100, 100);

    elements.journeyPath.style.setProperty("--path-fill-width", `${pathProgress * 0.8}%`);
    elements.journeyPath.style.setProperty("--path-fill-height", `${state.completedCount * 4.4}rem`);
    elements.journeyPath.style.setProperty("--player-x", `${10 + (playerStep * 80) / lastIndex}%`);
    elements.journeyPath.style.setProperty("--player-y", `${1.85 + (playerStep * 4.4)}rem`);

    gameData.levels.forEach((level, index) => {
      const stop = document.createElement("li");
      const isComplete = index < state.completedCount;
      const isCurrent = index === state.completedCount && state.completedCount < gameData.levels.length;
      const status = isComplete ? "complete" : isCurrent ? "current" : "locked";
      stop.className = "level-stop";
      stop.classList.add(isComplete ? "is-complete" : isCurrent ? "is-current" : "is-locked");
      stop.setAttribute("aria-label", `Level ${index + 1}, ${level.title}: ${status}`);
      if (isCurrent) {
        stop.setAttribute("aria-current", "step");
      }

      const node = createElement("span", "level-node");
      node.setAttribute("aria-hidden", "true");
      if (isComplete) {
        node.textContent = "✓";
      } else if (isCurrent) {
        node.textContent = String(index + 1);
      } else {
        node.append(createElement("span", "level-lock"));
      }
      const label = createElement("span", "level-label", level.title);
      stop.append(node, label);
      path.append(stop);
    });

    elements.journeyPath.replaceChildren(path);
  }

  function renderProfilePanel(newlyCompletedIndex) {
    elements.profileCount.textContent = `${state.completedCount} / ${gameData.levels.length}`;
    const existingRevealCount = elements.profileReveals.querySelectorAll(".profile-reveal").length;
    const firstLevelIndex = newlyCompletedIndex > 0 && newlyCompletedIndex === existingRevealCount
      ? existingRevealCount
      : 0;
    if (firstLevelIndex === 0) {
      elements.profileReveals.replaceChildren();
    }

    if (state.completedCount === 0) {
      elements.profileReveals.append(
        createElement("p", "profile-empty", "Finish Origins to reveal the first piece."),
      );
      return;
    }

    gameData.levels.slice(firstLevelIndex, state.completedCount).forEach((level, index) => {
      const levelIndex = index + firstLevelIndex;
      const reveal = createElement("article", "profile-reveal");
      if (levelIndex === newlyCompletedIndex && !prefersReducedMotion()) {
        reveal.classList.add("is-new");
        reveal.addEventListener("animationend", () => reveal.classList.remove("is-new"), { once: true });
      }

      const heading = createElement("div", "profile-reveal-heading");
      const levelLabel = createElement("p", "profile-level-label", `LEVEL ${levelIndex + 1} · ${level.title}`);
      const title = createElement("h3", "profile-reveal-title", level.profileTitle);
      heading.append(levelLabel, title);

      const details = document.createElement("ul");
      level.reveal.forEach((line) => details.append(createElement("li", "", line)));
      reveal.append(heading, details);
      elements.profileReveals.append(reveal);
    });
  }

  function renderCurrentLevel(focusSelector = null) {
    const level = gameData.levels[state.completedCount];
    elements.levelFeedback.textContent = "";
    elements.completionScreen.hidden = true;
    elements.challengeContent.replaceChildren();

    const heading = createElement("div", "stage-heading");
    const overline = createElement("p", "card-eyebrow", `LEVEL ${state.completedCount + 1} · ${level.title}`);
    const title = createElement("h2", "stage-title", level.title);
    title.id = "stage-title";
    title.tabIndex = -1;
    const intro = createElement("p", "stage-intro", level.intro);
    heading.append(overline, title, intro);

    const challenge = createElement("div", "challenge-area");
    switch (level.challenge.type) {
      case "door":
        renderDoorChallenge(challenge, level);
        break;
      case "quiz":
        renderQuizChallenge(challenge, level);
        break;
      case "circuits":
        renderCircuitChallenge(challenge, level);
        break;
      case "orbs":
        renderOrbChallenge(challenge, level);
        break;
      case "penalty":
        renderPenaltyChallenge(challenge, level);
        break;
      default:
        console.error(`Unknown About journey challenge type: ${level.challenge.type}`);
    }

    elements.challengeContent.append(heading, challenge);
    elements.levelStage.setAttribute("aria-labelledby", title.id);
    animateLevelEntry();
    if (focusSelector) {
      const focusTarget = elements.challengeContent.querySelector(focusSelector);
      if (focusTarget) {
        focusTarget.focus();
      }
    }
  }

  function renderDoorChallenge(container, level) {
    const instruction = createElement("p", "challenge-instruction", level.challenge.instruction);
    const room = createElement("div", "door-room");
    const door = createButton("", "enter-door", "glowing-door");
    door.setAttribute("aria-label", "Enter the glowing door to complete Origins");
    door.append(
      createElement("span", "door-light"),
      createElement("span", "door-handle"),
      createElement("span", "door-label", "ENTER"),
    );
    room.append(door);
    container.append(instruction, room);
  }

  function renderQuizChallenge(container, level) {
    const questions = level.challenge.questions;
    const question = questions[state.quizQuestionIndex];
    const progress = createElement("p", "challenge-progress", `QUESTION ${state.quizQuestionIndex + 1} OF ${questions.length}`);
    const prompt = createElement("h3", "challenge-prompt", question.prompt);
    const options = createElement("div", "answer-options");
    options.setAttribute("role", "group");
    options.setAttribute("aria-label", "Answer choices");

    question.options.forEach((option, index) => {
      const button = createButton(option, "quiz-answer", "answer-option");
      button.dataset.answerIndex = String(index);
      options.append(button);
    });

    container.append(progress, prompt, options);
  }

  function renderCircuitChallenge(container, level) {
    const gate = level.challenge.gates[state.gateIndex];
    const progress = createElement("p", "challenge-progress", `GATE ${state.gateIndex + 1} OF ${level.challenge.gates.length}`);
    const prompt = createElement("h3", "challenge-prompt", `${gate.name} gate`);
    const rule = createElement("p", "challenge-instruction", gate.rule);
    const circuit = createElement("div", "circuit-board");
    const inputs = createElement("div", "switch-row");
    inputs.setAttribute("role", "group");
    inputs.setAttribute("aria-label", `${gate.name} gate input switches`);

    ["A", "B"].forEach((inputName) => {
      const isOn = state.switches[inputName];
      const button = createButton("", "toggle-switch", `switch-control${isOn ? " is-on" : ""}`);
      button.dataset.input = inputName;
      button.setAttribute("aria-pressed", String(isOn));
      const label = createElement("span", "switch-name", `Input ${inputName}`);
      const value = createElement("span", "switch-value", isOn ? "ON" : "OFF");
      button.append(label, value);
      inputs.append(button);
    });

    const outputValue = calculateGate(gate.name, state.switches.A, state.switches.B);
    const output = createElement("div", `logic-output${outputValue ? " is-high" : ""}`);
    output.setAttribute("aria-live", "polite");
    output.append(
      createElement("span", "output-label", "OUTPUT"),
      createElement("strong", "output-value", outputValue ? "1" : "0"),
    );
    const submit = createButton("Lock output 1", "lock-gate-output", "action-button action-button-primary");
    submit.disabled = !outputValue;
    circuit.append(inputs, output);
    container.append(progress, prompt, rule, circuit, submit);
  }

  function calculateGate(name, inputA, inputB) {
    switch (name) {
      case "AND":
        return inputA && inputB;
      case "OR":
        return inputA || inputB;
      case "XOR":
        return inputA !== inputB;
      default:
        console.error(`Unknown logic gate in About journey: ${name}`);
        return false;
    }
  }

  function renderOrbChallenge(container, level) {
    if (!state.orbStarted) {
      container.append(
        createElement("p", "challenge-instruction", `Collect ${level.challenge.count} knowledge orbs before the timer runs out.`),
        createButton(`Start ${level.challenge.seconds}-second hunt`, "start-orb-hunt", "action-button action-button-primary"),
      );
      return;
    }

    const orbCount = createElement("p", "challenge-progress", `ORBS ${state.collectedOrbs.size} OF ${level.challenge.count}`);
    const countdown = createElement("p", "orb-countdown");
    countdown.append(
      document.createTextNode("TIME LEFT "),
      createElement("strong", "", String(state.orbSeconds)),
      document.createTextNode("s"),
    );
    countdown.setAttribute("role", "timer");
    countdown.setAttribute("aria-live", "off");

    const field = createElement("div", "orb-field");
    field.setAttribute("role", "group");
    field.setAttribute("aria-label", "Collect the floating knowledge orbs");
    for (let index = 0; index < level.challenge.count; index += 1) {
      const orb = createButton(`Orb ${index + 1}`, "collect-orb", "knowledge-orb");
      orb.dataset.orbIndex = String(index);
      orb.setAttribute("aria-label", `Collect knowledge orb ${index + 1}`);
      orb.hidden = state.collectedOrbs.has(index);
      field.append(orb);
    }

    container.append(orbCount, countdown, field);
  }

  function renderPenaltyChallenge(container, level) {
    const progress = createElement("p", "challenge-progress", `SHOT ${state.shotsTaken + 1} OF ${level.challenge.shots} · ${state.goalsScored} SCORED`);
    const instruction = createElement("p", "challenge-instruction", "Choose a corner. The keeper will guess one at random.");
    const goal = createElement("div", "penalty-goal");
    goal.setAttribute("aria-hidden", "true");
    goal.append(
      createElement("span", "goal-corner goal-corner-top-left"),
      createElement("span", "goal-corner goal-corner-top-right"),
      createElement("span", "goal-corner goal-corner-bottom-left"),
      createElement("span", "goal-corner goal-corner-bottom-right"),
      createElement("span", "goalkeeper", "GK"),
    );

    const choices = createElement("div", "penalty-choices");
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-label", "Choose where to shoot");
    level.challenge.corners.forEach((corner, index) => {
      const button = createButton(corner, "take-shot", "penalty-choice");
      button.dataset.cornerIndex = String(index);
      choices.append(button);
    });

    container.append(progress, instruction, goal, choices);
  }

  function completeLevel() {
    if (state.completedCount >= gameData.levels.length) {
      return;
    }

    const completedIndex = state.completedCount;
    const finishedLevel = gameData.levels[completedIndex];
    state.completedCount += 1;
    clearOrbTimer();
    resetChallengeState();
    saveProgress();
    renderGame(completedIndex);
    const nextFocusTarget = state.completedCount === gameData.levels.length
      ? elements.completionScreen.querySelector("#completion-title")
      : elements.challengeContent.querySelector("#stage-title");
    if (nextFocusTarget) {
      nextFocusTarget.focus();
    }

    if (state.completedCount < gameData.levels.length) {
      const nextLevel = gameData.levels[state.completedCount];
      setFeedback(`${finishedLevel.title} complete. +${gameData.xpPerLevel} XP. Next up: ${nextLevel.title}.`);
    }
  }

  function resetChallengeState() {
    state.quizQuestionIndex = 0;
    state.gateIndex = 0;
    state.switches = { A: false, B: false };
    state.orbStarted = false;
    state.orbSeconds = 0;
    state.collectedOrbs.clear();
    state.shotsTaken = 0;
    state.goalsScored = 0;
  }

  function renderGameAfterChallengeUpdate(focusSelector = null) {
    renderCurrentLevel(focusSelector);
  }

  function handleChallengeAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button || button.disabled) {
      return;
    }

    switch (button.dataset.action) {
      case "enter-door":
        completeLevel();
        break;
      case "quiz-answer":
        handleQuizAnswer(Number(button.dataset.answerIndex));
        break;
      case "toggle-switch":
        state.switches[button.dataset.input] = !state.switches[button.dataset.input];
        renderGameAfterChallengeUpdate(`[data-action="toggle-switch"][data-input="${button.dataset.input}"]`);
        break;
      case "lock-gate-output":
        handleGateOutput();
        break;
      case "start-orb-hunt":
        startOrbHunt();
        break;
      case "collect-orb":
        collectOrb(Number(button.dataset.orbIndex));
        break;
      case "take-shot":
        takePenaltyShot(Number(button.dataset.cornerIndex));
        break;
      default:
        console.error(`Unknown About journey action: ${button.dataset.action}`);
    }
  }

  function handleQuizAnswer(answerIndex) {
    const level = gameData.levels[state.completedCount];
    const question = level.challenge.questions[state.quizQuestionIndex];
    if (answerIndex !== question.answer) {
      setFeedback("Not quite. Try another answer; there is no penalty.");
      return;
    }

    state.quizQuestionIndex += 1;
    if (state.quizQuestionIndex === level.challenge.questions.length) {
      completeLevel();
      return;
    }

    renderGameAfterChallengeUpdate('[data-action="quiz-answer"]');
    setFeedback("That's right. Next question.");
  }

  function handleGateOutput() {
    const level = gameData.levels[state.completedCount];
    state.gateIndex += 1;
    if (state.gateIndex === level.challenge.gates.length) {
      completeLevel();
      return;
    }

    state.switches = { A: false, B: false };
    renderGameAfterChallengeUpdate('[data-action="toggle-switch"][data-input="A"]');
    setFeedback(`${level.challenge.gates[state.gateIndex - 1].name} output locked. Next: ${level.challenge.gates[state.gateIndex].name}.`);
  }

  function startOrbHunt() {
    const challenge = gameData.levels[state.completedCount].challenge;
    clearOrbTimer();
    state.orbStarted = true;
    state.orbSeconds = challenge.seconds;
    state.collectedOrbs.clear();
    renderGameAfterChallengeUpdate('[data-action="collect-orb"]');
    setFeedback("Go! Collect all five orbs.");

    state.orbTimerId = window.setInterval(() => {
      state.orbSeconds -= 1;
      const countdown = document.querySelector("#orb-countdown strong");
      if (countdown) {
        countdown.textContent = String(Math.max(state.orbSeconds, 0));
      }

      if (state.orbSeconds <= 0) {
        clearOrbTimer();
        state.orbStarted = false;
        renderGameAfterChallengeUpdate('[data-action="start-orb-hunt"]');
        setFeedback("Time ran out. Start another hunt when you are ready.");
      }
    }, 1000);
  }

  function collectOrb(orbIndex) {
    if (!state.orbStarted || state.collectedOrbs.has(orbIndex)) {
      return;
    }

    state.collectedOrbs.add(orbIndex);
    const orb = elements.challengeContent.querySelector(`[data-orb-index="${orbIndex}"]`);
    if (orb) {
      orb.hidden = true;
    }

    const challenge = gameData.levels[state.completedCount].challenge;
    if (state.collectedOrbs.size === challenge.count) {
      clearOrbTimer();
      state.orbStarted = false;
      completeLevel();
      return;
    }

    const count = state.collectedOrbs.size;
    elements.challengeContent.querySelector(".challenge-progress").textContent = `ORBS ${count} OF ${challenge.count}`;
    const nextOrb = elements.challengeContent.querySelector('[data-action="collect-orb"]:not([hidden])');
    if (nextOrb) {
      nextOrb.focus();
    }
    setFeedback(`${count} of ${challenge.count} orbs collected.`);
  }

  function takePenaltyShot(cornerIndex) {
    const challenge = gameData.levels[state.completedCount].challenge;
    const goalkeeperIndex = Math.floor(Math.random() * challenge.corners.length);
    const scored = cornerIndex !== goalkeeperIndex;
    const chosenCorner = challenge.corners[cornerIndex];
    const guessedCorner = challenge.corners[goalkeeperIndex];
    state.shotsTaken += 1;
    if (scored) {
      state.goalsScored += 1;
    }

    const message = scored
      ? `Goal! I shot ${chosenCorner.toLowerCase()} and the keeper guessed ${guessedCorner.toLowerCase()}.`
      : `Saved. I shot ${chosenCorner.toLowerCase()} and the keeper guessed right.`;

    if (state.shotsTaken === challenge.shots) {
      setFeedback(`${message} Final whistle.`);
      completeLevel();
      return;
    }

    renderGameAfterChallengeUpdate('[data-action="take-shot"]');
    setFeedback(message);
  }

  function renderCompletionScreen() {
    elements.completionScreen.hidden = false;
    elements.levelFeedback.textContent = "";
    elements.finalXp.textContent = `${gameData.levels.length * gameData.xpPerLevel} / ${gameData.levels.length * gameData.xpPerLevel} XP`;
    elements.levelStage.setAttribute("aria-labelledby", "completion-title");
    elements.challengeContent.replaceChildren();
    elements.challengeContent.append(elements.completionScreen);
  }

  function launchConfetti() {
    if (prefersReducedMotion()) {
      return;
    }

    const colors = ["#c2f970", "#f2f1ed", "#77b7ff", "#ffba6b"];
    const confetti = document.createDocumentFragment();
    for (let index = 0; index < 42; index += 1) {
      const piece = createElement("span", "confetti-piece");
      piece.style.backgroundColor = colors[index % colors.length];
      piece.style.setProperty("--confetti-left", `${Math.random() * 100}%`);
      piece.style.setProperty("--confetti-delay", `${Math.random() * 500}ms`);
      piece.style.setProperty("--confetti-drift", `${Math.random() * 140 - 70}px`);
      piece.style.setProperty("--confetti-rotation", `${Math.random() * 720 - 360}deg`);
      confetti.append(piece);
    }

    elements.confettiContainer.replaceChildren(confetti);
    window.setTimeout(() => elements.confettiContainer.replaceChildren(), 3200);
  }

  function animateLevelEntry() {
    elements.levelStage.classList.remove("is-entering");
    void elements.levelStage.offsetWidth;
    elements.levelStage.classList.add("is-entering");
    elements.levelStage.addEventListener("animationend", () => {
      elements.levelStage.classList.remove("is-entering");
    }, { once: true });
  }

  function toggleProfileView() {
    const showFullProfile = elements.plainProfile.hidden;
    if (showFullProfile && state.orbStarted) {
      clearOrbTimer();
      state.orbStarted = false;
      state.collectedOrbs.clear();
      renderCurrentLevel();
      setFeedback("The orb hunt paused. Start a fresh run when you return.");
    }

    elements.gameExperience.hidden = showFullProfile;
    elements.plainProfile.hidden = !showFullProfile;
    elements.profileToggle.setAttribute("aria-expanded", String(showFullProfile));
    elements.profileToggle.textContent = showFullProfile ? "Return to game" : "Skip game / show full profile";
    if (showFullProfile) {
      elements.plainProfile.querySelector("h2").focus();
    } else {
      const heading = state.completedCount === gameData.levels.length
        ? elements.completionScreen.querySelector("#completion-title")
        : elements.challengeContent.querySelector("#stage-title");
      if (heading) {
        heading.focus();
      }
    }
  }

  function restartJourney() {
    if (!window.confirm("Restart the journey and clear saved level progress?")) {
      return;
    }

    clearOrbTimer();
    state.completedCount = 0;
    state.completionCelebrated = false;
    resetChallengeState();
    try {
      window.localStorage.removeItem(storageKey);
    } catch (error) {
      reportStorageIssue("clear", error);
    }
    elements.confettiContainer.replaceChildren();
    renderGame();
    const heading = elements.challengeContent.querySelector("#stage-title");
    if (heading) {
      heading.focus();
    }
    setFeedback("Fresh run. Enter Origins when you are ready.");
  }

  function clearOrbTimer() {
    if (state.orbTimerId !== null) {
      window.clearInterval(state.orbTimerId);
      state.orbTimerId = null;
    }
  }

  function setFeedback(message) {
    elements.levelFeedback.textContent = message;
  }

  function createElement(tagName, className = "", text = "") {
    const element = document.createElement(tagName);
    if (className) {
      element.className = className;
    }
    if (text) {
      element.textContent = text;
    }
    return element;
  }

  function createButton(text, action, className = "") {
    const button = createElement("button", className, text);
    button.type = "button";
    button.dataset.action = action;
    return button;
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function attachEventListeners() {
    elements.levelStage.addEventListener("click", handleChallengeAction);
    elements.profileToggle.addEventListener("click", toggleProfileView);
    elements.restartButton.addEventListener("click", restartJourney);
  }

  initializeGame();
})();
