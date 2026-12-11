const PROFILE_DATA = {
  character: {
    level: 1,
    levelLabel: "First year",
    xpPerQuest: 20,
  },
  stats: [
    { name: "Programming", value: 40 },
    { name: "Problem Solving", value: 75 },
    { name: "Teamwork", value: 85 },
    { name: "Creativity", value: 70 },
  ],
  quests: [
    {
      id: "education",
      title: "Education",
      icon: "🎓",
      category: "Learning path",
      description: "The places and classes shaping my engineering route.",
      details: [
        "School No. 94, Baku",
        "First-year Electrical Engineering student at ADA University",
        "Taking SITE 1101 this semester",
      ],
    },
    {
      id: "skills",
      title: "Skills",
      icon: "🧰",
      category: "Current loadout",
      description: "A mix of tools I’m learning and interests I’m building on.",
      details: [
        "Python — beginner",
        "Microsoft Excel — intermediate",
        "HTML, CSS, and vanilla JavaScript — used for this portfolio",
      ],
    },
    {
      id: "activities",
      title: "Activities",
      icon: "🧭",
      category: "Guild activity",
      description: "Learning outside the lecture hall matters too.",
      details: [
        "Member of the Azerbaijan Engineers Union",
        "Taking part in the union’s internships and volunteering activities",
      ],
    },
    {
      id: "achievements",
      title: "Achievements",
      icon: "🏅",
      category: "Milestones",
      description: "A couple of milestones I’m proud to have earned.",
      details: [
        "Scored 666.3 out of 700 on the national university entrance exam (DIM)",
        "Graduated 11th grade with an honors diploma (red certificate)",
      ],
    },
    {
      id: "hobbies",
      title: "Hobbies",
      icon: "🎮",
      category: "Off the clock",
      description: "What I get up to when I’m not studying or tinkering.",
      details: [
        "Playing football",
        "Playing video games",
        "Interested in electronics, circuits, robotics, and building things that work",
      ],
    },
  ],
  inventory: [
    { name: "Python", icon: "🐍", tooltip: "Beginner-level programming" },
    { name: "Excel", icon: "📊", tooltip: "Intermediate-level spreadsheet skills" },
    { name: "HTML", icon: "〈/〉", tooltip: "Used to structure this portfolio" },
    { name: "CSS", icon: "🎨", tooltip: "Used to style this portfolio" },
    { name: "JavaScript", icon: "⚙️", tooltip: "Vanilla JavaScript for site interactions" },
    { name: "Electronics", icon: "🔌", tooltip: "An area I’m interested in exploring" },
    { name: "Circuits", icon: "⚡", tooltip: "An area I’m interested in exploring" },
    { name: "Robotics", icon: "🤖", tooltip: "An area I’m interested in exploring" },
  ],
};

const state = {
  unlockedQuestIds: new Set(),
  activeQuestId: null,
  focusedQuestIndex: 0,
  completionCelebrated: false,
};

const elements = {
  experienceToggle: document.querySelector("#experience-toggle"),
  gameExperience: document.querySelector("#game-experience"),
  plainProfile: document.querySelector("#plain-profile"),
  characterLevel: document.querySelector("#character-level"),
  xpCount: document.querySelector("#xp-count"),
  xpTrack: document.querySelector("#xp-track"),
  xpFill: document.querySelector("#xp-fill"),
  statList: document.querySelector("#stat-list"),
  questMap: document.querySelector("#quest-map"),
  questDetailsStatus: document.querySelector("#quest-details-status"),
  questDetailsTitle: document.querySelector("#quest-details-title"),
  questDetailsContent: document.querySelector("#quest-details-content"),
  completionBadge: document.querySelector("#completion-badge"),
  confettiContainer: document.querySelector("#confetti-container"),
  inventoryGrid: document.querySelector("#inventory-grid"),
};

function initializeAboutGame() {
  if (Object.values(elements).some((element) => !element)) {
    return;
  }

  elements.gameExperience.hidden = false;
  elements.plainProfile.hidden = true;
  elements.experienceToggle.hidden = false;
  const levelLabel = document.createElement("span");
  levelLabel.textContent = ` · ${PROFILE_DATA.character.levelLabel}`;
  elements.characterLevel.replaceChildren(
    document.createTextNode(String(PROFILE_DATA.character.level)),
    levelLabel,
  );

  renderStats();
  renderQuestMap();
  renderInventory();
  renderCharacterProgress();
  attachEventListeners();
}

function renderStats() {
  const fragment = document.createDocumentFragment();

  PROFILE_DATA.stats.forEach((stat) => {
    const item = document.createElement("div");
    item.className = "stat-item";

    const heading = document.createElement("div");
    heading.className = "stat-heading";

    const label = document.createElement("span");
    label.textContent = stat.name;

    const value = document.createElement("span");
    value.className = "stat-value";
    value.textContent = `${stat.value}%`;

    const track = document.createElement("div");
    track.className = "stat-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", stat.name);
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(stat.value));

    const fill = document.createElement("span");
    fill.className = "stat-fill";
    fill.dataset.value = String(stat.value);
    fill.setAttribute("aria-hidden", "true");

    heading.append(label, value);
    track.append(fill);
    item.append(heading, track);
    fragment.append(item);
  });

  elements.statList.replaceChildren(fragment);
  animateStatsWhenVisible();
}

function animateStatsWhenVisible() {
  const statItems = elements.statList.querySelectorAll(".stat-item");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    statItems.forEach(fillStat);
    return;
  }

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        fillStat(entry.target);
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.35 });

  statItems.forEach((item) => observer.observe(item));
}

function fillStat(item) {
  const fill = item.querySelector(".stat-fill");
  fill.style.width = `${fill.dataset.value}%`;
}

function renderQuestMap() {
  const fragment = document.createDocumentFragment();

  PROFILE_DATA.quests.forEach((quest, index) => {
    const unlocked = state.unlockedQuestIds.has(quest.id);
    const stop = document.createElement("li");
    stop.className = "quest-stop";

    const button = document.createElement("button");
    button.className = `quest-node${unlocked ? " is-unlocked" : ""}`;
    button.type = "button";
    button.dataset.questId = quest.id;
    button.dataset.questIndex = String(index);
    button.tabIndex = index === state.focusedQuestIndex ? 0 : -1;
    button.setAttribute(
      "aria-label",
      unlocked
        ? `${quest.title}, unlocked. View details.`
        : `Unlock ${quest.title} quest. Earn ${PROFILE_DATA.character.xpPerQuest} XP.`,
    );

    if (state.activeQuestId === quest.id) {
      button.setAttribute("aria-current", "step");
    }

    const icon = document.createElement("span");
    icon.className = "quest-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = quest.icon;

    const status = document.createElement("span");
    status.className = "quest-node-status";
    status.setAttribute("aria-hidden", "true");
    status.textContent = unlocked ? "✓" : "+";

    const label = document.createElement("span");
    label.className = "quest-label";
    label.textContent = quest.title;

    const reward = document.createElement("span");
    reward.className = "quest-reward";
    reward.textContent = unlocked ? "Unlocked" : `+${PROFILE_DATA.character.xpPerQuest} XP`;

    button.append(icon, status);
    stop.append(button, label, reward);
    fragment.append(stop);
  });

  elements.questMap.replaceChildren(fragment);
}

function renderQuestDetails(quest, newlyUnlocked) {
  elements.questDetailsStatus.textContent = newlyUnlocked
    ? `${quest.category} · +${PROFILE_DATA.character.xpPerQuest} XP`
    : `${quest.category} · Unlocked · No extra XP`;
  elements.questDetailsTitle.textContent = quest.title;
  elements.questDetailsContent.replaceChildren();

  const description = document.createElement("p");
  description.textContent = quest.description;

  const details = document.createElement("ul");
  details.className = "quest-detail-list";
  quest.details.forEach((detail) => {
    const item = document.createElement("li");
    item.textContent = detail;
    details.append(item);
  });

  elements.questDetailsContent.append(description, details);
}

function renderInventory() {
  const fragment = document.createDocumentFragment();

  PROFILE_DATA.inventory.forEach((item) => {
    const card = document.createElement("li");
    card.className = "inventory-item";
    card.tabIndex = 0;
    card.setAttribute("role", "img");
    card.setAttribute("aria-label", `${item.name}: ${item.tooltip}`);
    card.dataset.tooltip = item.tooltip;

    const icon = document.createElement("span");
    icon.className = "inventory-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = item.icon;

    const name = document.createElement("span");
    name.className = "inventory-name";
    name.textContent = item.name;

    const tooltip = document.createElement("span");
    tooltip.className = "inventory-tooltip";
    tooltip.setAttribute("aria-hidden", "true");
    tooltip.textContent = item.tooltip;

    card.append(icon, name, tooltip);
    fragment.append(card);
  });

  elements.inventoryGrid.replaceChildren(fragment);
}

function renderCharacterProgress() {
  const earnedXp = state.unlockedQuestIds.size * PROFILE_DATA.character.xpPerQuest;
  const maxXp = PROFILE_DATA.quests.length * PROFILE_DATA.character.xpPerQuest;

  elements.xpCount.textContent = `${earnedXp} / ${maxXp} XP`;
  elements.xpTrack.setAttribute("aria-valuenow", String(earnedXp));
  elements.xpTrack.setAttribute("aria-valuemax", String(maxXp));
  elements.xpFill.style.width = `${(earnedXp / maxXp) * 100}%`;
}

function activateQuest(questId) {
  const questIndex = PROFILE_DATA.quests.findIndex((quest) => quest.id === questId);
  const quest = PROFILE_DATA.quests[questIndex];

  if (!quest) {
    return;
  }

  const newlyUnlocked = !state.unlockedQuestIds.has(quest.id);
  if (newlyUnlocked) {
    state.unlockedQuestIds.add(quest.id);
  }

  state.activeQuestId = quest.id;
  state.focusedQuestIndex = questIndex;
  renderQuestMap();
  renderQuestDetails(quest, newlyUnlocked);
  renderCharacterProgress();

  const button = elements.questMap.querySelector(`[data-quest-id="${quest.id}"]`);
  button.focus({ preventScroll: true });

  if (newlyUnlocked && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    button.classList.add("is-unlocking");
    button.addEventListener("animationend", () => button.classList.remove("is-unlocking"), { once: true });
  }

  updateCompletionState();
}

function updateCompletionState() {
  const allQuestsUnlocked = state.unlockedQuestIds.size === PROFILE_DATA.quests.length;
  if (!allQuestsUnlocked) {
    return;
  }

  elements.completionBadge.hidden = false;

  if (state.completionCelebrated) {
    return;
  }

  state.completionCelebrated = true;
  renderCompletionBadge();
  launchConfetti();
}

function renderCompletionBadge() {
  const icon = document.createElement("span");
  icon.className = "completion-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "✦";

  const copy = document.createElement("div");
  const title = document.createElement("strong");
  title.className = "completion-title";
  title.textContent = "Profile Complete!";

  const description = document.createElement("p");
  description.className = "completion-copy";
  description.textContent = "All five checkpoints explored. Thanks for taking the tour.";

  copy.append(title, description);
  elements.completionBadge.replaceChildren(icon, copy);
}

function launchConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const colors = ["#c2f970", "#f2f1ed", "#77b7ff", "#ffba6b"];
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < 36; index += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.backgroundColor = colors[index % colors.length];
    piece.style.setProperty("--confetti-left", `${Math.random() * 100}%`);
    piece.style.setProperty("--confetti-delay", `${Math.random() * 450}ms`);
    piece.style.setProperty("--confetti-drift", `${Math.random() * 140 - 70}px`);
    piece.style.setProperty("--confetti-rotation", `${Math.random() * 900 - 450}deg`);
    fragment.append(piece);
  }

  elements.confettiContainer.replaceChildren(fragment);
  window.setTimeout(() => elements.confettiContainer.replaceChildren(), 3200);
}

function setPlainView(showPlainView) {
  elements.gameExperience.hidden = showPlainView;
  elements.plainProfile.hidden = !showPlainView;
  elements.experienceToggle.setAttribute("aria-expanded", String(showPlainView));
  elements.experienceToggle.textContent = showPlainView
    ? "Return to quest map"
    : "Skip game / show plain view";
}

function attachEventListeners() {
  elements.experienceToggle.addEventListener("click", () => {
    const showPlainView = elements.experienceToggle.getAttribute("aria-expanded") !== "true";
    setPlainView(showPlainView);
  });

  elements.questMap.addEventListener("click", (event) => {
    const button = event.target.closest("[data-quest-id]");
    if (button) {
      activateQuest(button.dataset.questId);
    }
  });

  elements.questMap.addEventListener("keydown", (event) => {
    const button = event.target.closest("[data-quest-index]");
    if (!button) {
      return;
    }

    let direction = 0;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      direction = 1;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      direction = -1;
    }

    if (direction === 0) {
      return;
    }

    event.preventDefault();
    const nextIndex = Math.max(
      0,
      Math.min(PROFILE_DATA.quests.length - 1, Number(button.dataset.questIndex) + direction),
    );
    state.focusedQuestIndex = nextIndex;

    elements.questMap.querySelectorAll("[data-quest-index]").forEach((node) => {
      node.tabIndex = Number(node.dataset.questIndex) === nextIndex ? 0 : -1;
    });

    elements.questMap.querySelector(`[data-quest-index="${nextIndex}"]`).focus();
  });
}

initializeAboutGame();
