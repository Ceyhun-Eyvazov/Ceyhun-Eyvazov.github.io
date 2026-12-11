const projectGrid = document.querySelector("#project-grid");
const projectFilters = document.querySelector("#project-filters");
const projectCount = document.querySelector("#project-count");
const videoDialog = document.querySelector("#video-dialog");
const videoDialogTitle = document.querySelector("#video-dialog-title");
const videoDialogClose = document.querySelector("#video-dialog-close");
const videoFrame = document.querySelector("#video-frame");

if (!projectGrid || !projectFilters || !projectCount || !videoDialog || !videoDialogTitle || !videoDialogClose || !videoFrame) {
  throw new Error("Projects page elements are missing.");
}

if (!Array.isArray(projectsData)) {
  throw new Error("Project data is not available.");
}

let activeFilter = "All";

function renderFilters() {
  const tags = ["All", ...new Set(projectsData.flatMap((project) => project.tags))];
  const fragment = document.createDocumentFragment();

  tags.forEach((tag) => {
    const button = document.createElement("button");
    button.className = "project-filter";
    button.type = "button";
    button.textContent = tag;
    button.dataset.filterTag = tag;
    button.setAttribute("aria-pressed", String(tag === activeFilter));
    fragment.append(button);
  });

  projectFilters.replaceChildren(fragment);
}

function renderProjects() {
  const visibleProjects = activeFilter === "All"
    ? projectsData
    : projectsData.filter((project) => project.tags.includes(activeFilter));
  const fragment = document.createDocumentFragment();

  visibleProjects.forEach((project) => {
    fragment.append(renderProjectCard(project));
  });

  projectGrid.replaceChildren(fragment);
  projectCount.textContent = `${visibleProjects.length} ${visibleProjects.length === 1 ? "project" : "projects"}`;
}

function renderProjectCard(project) {
  const card = document.createElement("article");
  card.className = "project-card";

  const thumbnailWrap = document.createElement("div");
  thumbnailWrap.className = "project-thumbnail-wrap";

  const thumbnail = document.createElement("img");
  thumbnail.className = "project-thumbnail";
  thumbnail.src = `https://img.youtube.com/vi/${encodeURIComponent(project.videoId)}/hqdefault.jpg`;
  thumbnail.alt = `Video thumbnail for ${project.title}`;
  thumbnail.width = 480;
  thumbnail.height = 360;
  thumbnail.loading = "lazy";
  thumbnailWrap.append(thumbnail);

  const body = document.createElement("div");
  body.className = "project-card-body";

  const title = document.createElement("h3");
  title.className = "project-card-title";
  title.textContent = project.title;

  const description = document.createElement("p");
  description.className = "project-description";
  description.textContent = project.description;

  const tags = document.createElement("ul");
  tags.className = "project-tags";
  tags.setAttribute("aria-label", "Project tags");
  project.tags.forEach((tag) => {
    const item = document.createElement("li");
    item.className = "project-tag";
    item.textContent = tag;
    tags.append(item);
  });

  const watchButton = document.createElement("button");
  watchButton.className = "watch-video-button";
  watchButton.type = "button";
  watchButton.dataset.projectId = project.id;
  watchButton.setAttribute("aria-haspopup", "dialog");
  watchButton.setAttribute("aria-label", `Watch video: ${project.title}`);
  watchButton.append(createPlayIcon(), document.createTextNode("Watch video"));

  body.append(title, description, tags, watchButton);
  card.append(thumbnailWrap, body);
  return card;
}

function createPlayIcon() {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("fill", "currentColor");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M8 5.5v13l10-6.5-10-6.5Z");
  icon.append(path);
  return icon;
}

function openProjectVideo(project) {
  videoDialogTitle.textContent = project.title;

  const iframe = document.createElement("iframe");
  iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(project.videoId)}?autoplay=1&rel=0`;
  iframe.title = `${project.title} video`;
  iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  iframe.allowFullscreen = true;
  iframe.loading = "lazy";

  videoFrame.replaceChildren(iframe);
  videoDialog.showModal();
}

function closeProjectVideo() {
  videoFrame.replaceChildren();
  videoDialogTitle.textContent = "Project video";
}

function closeVideoDialog() {
  closeProjectVideo();
  if (videoDialog.open) {
    videoDialog.close();
  }
}

projectFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter-tag]");
  if (!button) {
    return;
  }

  activeFilter = button.dataset.filterTag;
  projectFilters.querySelectorAll("[data-filter-tag]").forEach((filterButton) => {
    filterButton.setAttribute("aria-pressed", String(filterButton.dataset.filterTag === activeFilter));
  });
  renderProjects();
});

projectGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-project-id]");
  if (!button) {
    return;
  }

  const project = projectsData.find((item) => item.id === button.dataset.projectId);
  if (!project) {
    throw new Error(`Project data not found for "${button.dataset.projectId}".`);
  }

  openProjectVideo(project);
});

videoDialogClose.addEventListener("click", closeVideoDialog);
videoDialog.addEventListener("close", closeProjectVideo);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && videoDialog.open) {
    event.preventDefault();
    closeVideoDialog();
  }
}, true);
videoDialog.addEventListener("click", (event) => {
  if (event.target !== videoDialog) {
    return;
  }

  const bounds = videoDialog.getBoundingClientRect();
  const clickedOutsideDialog = event.clientX < bounds.left
    || event.clientX > bounds.right
    || event.clientY < bounds.top
    || event.clientY > bounds.bottom;

  if (clickedOutsideDialog) {
    closeVideoDialog();
  }
});

renderFilters();
renderProjects();
