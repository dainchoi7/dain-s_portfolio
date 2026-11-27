const projectList = Object.values(window.portfolioProjects ?? {}).flat();
const projectId = new URLSearchParams(window.location.search).get("id");
const project = projectList.find((item) => item.id === projectId);
const titleElement = document.querySelector("#project-title");
const categoryElement = document.querySelector("#project-category");
const visualsElement = document.querySelector("#project-visuals");
const backLink = document.querySelector("#project-back");

const queryCategory = new URLSearchParams(window.location.search).get("category");
const projectCategory = project?.category === "Video" ? "video" : "design";
const returnCategory = ["design", "video"].includes(queryCategory) ? queryCategory : projectCategory;
if (backLink) backLink.href = `./index.html?category=${returnCategory}#work`;

function makeDetailImage(src, index, title) {
  const image = document.createElement("img");
  image.className = "project-detail__image";
  image.src = src;
  image.alt = `${title} detail image ${index + 1}`;
  image.loading = index === 0 ? "eager" : "lazy";
  image.decoding = "async";
  return image;
}

function renderVerticalPages(pages) {
  const list = document.createElement("div");
  list.className = "project-detail__image-list";
  pages.forEach((src, index) => list.append(makeDetailImage(src, index, project.title)));
  visualsElement.append(list);
}

function renderSlider(pages) {
  if (pages.length < 2) {
    renderVerticalPages(pages);
    return;
  }

  const slider = document.createElement("section");
  slider.className = "detail-slider";
  slider.setAttribute("aria-label", `${project.title} detail pages`);

  const viewport = document.createElement("div");
  viewport.className = "detail-slider__viewport";
  const track = document.createElement("div");
  track.className = "detail-slider__track";
  track.setAttribute("aria-live", "polite");

  pages.forEach((src, index) => {
    const slide = document.createElement("figure");
    slide.className = "detail-slider__slide";
    slide.append(makeDetailImage(src, index, project.title));
    track.append(slide);
  });

  const controls = document.createElement("div");
  controls.className = "detail-slider__controls";
  const previous = document.createElement("button");
  previous.className = "detail-slider__button";
  previous.type = "button";
  previous.setAttribute("aria-label", "Previous detail page");
  previous.textContent = "←";
  const count = document.createElement("span");
  count.className = "detail-slider__count";
  count.setAttribute("aria-live", "polite");
  const next = document.createElement("button");
  next.className = "detail-slider__button";
  next.type = "button";
  next.setAttribute("aria-label", "Next detail page");
  next.textContent = "→";

  let currentPage = 0;
  const updateSlider = () => {
    track.style.transform = `translateX(-${currentPage * 100}%)`;
    count.textContent = `${String(currentPage + 1).padStart(2, "0")} / ${String(pages.length).padStart(2, "0")}`;
    previous.disabled = currentPage === 0;
    next.disabled = currentPage === pages.length - 1;
  };

  previous.addEventListener("click", () => {
    currentPage = Math.max(0, currentPage - 1);
    updateSlider();
  });
  next.addEventListener("click", () => {
    currentPage = Math.min(pages.length - 1, currentPage + 1);
    updateSlider();
  });

  controls.append(previous, count, next);
  viewport.append(track);
  slider.append(viewport, controls);
  visualsElement.append(slider);
  updateSlider();
}

function renderVideo(item, pages) {
  if (pages.length) renderVerticalPages(pages);
  if (!item.video) return;

  const wrapper = document.createElement("div");
  wrapper.className = "project-video-wrap";
  const video = document.createElement("video");
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.poster = item.thumbnail;
  const source = document.createElement("source");
  source.src = item.video;
  source.type = "video/mp4";
  video.append(source);
  wrapper.append(video);
  visualsElement.append(wrapper);
}

if (!project) {
  document.title = "Project not found — DAIN CHOI";
  titleElement.textContent = "Project not found";
  const message = document.createElement("p");
  message.className = "project-message";
  message.textContent = "이 프로젝트를 찾을 수 없습니다. WORK에서 다른 작업을 선택해 주세요.";
  visualsElement.append(message);
} else {
  document.title = `${project.title} — DAIN CHOI`;
  titleElement.textContent = project.title;
  categoryElement.textContent = project.category ?? "Design";

  const pages = project.detailPages ?? [];
  if (project.detailMode === "slider") renderSlider(pages);
  else if (project.detailMode === "video") renderVideo(project, pages);
  else renderVerticalPages(pages);
}
