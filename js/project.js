const projectList = Object.values(window.portfolioProjects ?? {}).flat();
const projectId = new URLSearchParams(window.location.search).get("id");
const project = projectList.find((item) => item.id === projectId);
const titleElement = document.querySelector("#project-title");
const categoryElement = document.querySelector("#project-category");
const visualsElement = document.querySelector("#project-visuals");
const backLink = document.querySelector("#project-back");
const switcher = document.querySelector("#project-switcher");
const lightbox = document.querySelector("#image-lightbox");
const lightboxImage = document.querySelector("#image-lightbox-image");
const lightboxViewport = document.querySelector("#image-lightbox-viewport");
const zoomLevel = document.querySelector("#image-zoom-level");
let zoom = 1;
let fitWidth = 0;
let triggerImage = null;
const activePointers = new Map();
let pinchStart = null;
let dragStart = null;

function applyZoom(nextZoom, focusPoint = null) {
  if (!lightboxImage || !lightboxViewport || !lightboxImage.naturalWidth) return;

  const previousWidth = lightboxImage.getBoundingClientRect().width;
  const nextWidth = fitWidth * Math.min(4, Math.max(0.5, nextZoom));
  let imageRatioAtFocus = 0.5;
  if (focusPoint && previousWidth > 0) {
    const imageLeft = lightboxImage.getBoundingClientRect().left;
    imageRatioAtFocus = Math.min(1, Math.max(0, (focusPoint.x - imageLeft) / previousWidth));
  }

  zoom = nextWidth / fitWidth;
  lightboxImage.style.width = `${nextWidth}px`;
  if (zoomLevel) zoomLevel.textContent = `${Math.round(zoom * 100)}%`;

  if (focusPoint) {
    requestAnimationFrame(() => {
      lightboxViewport.scrollLeft = imageRatioAtFocus * nextWidth - focusPoint.x + lightboxViewport.getBoundingClientRect().left;
    });
  }
}

function fitLightboxImage() {
  if (!lightboxImage || !lightboxViewport || !lightboxImage.naturalWidth) return;
  const availableWidth = Math.max(160, lightboxViewport.clientWidth - 40);
  const availableHeight = Math.max(160, lightboxViewport.clientHeight - 24);
  const fitScale = Math.min(availableWidth / lightboxImage.naturalWidth, availableHeight / lightboxImage.naturalHeight, 1);
  fitWidth = lightboxImage.naturalWidth * fitScale;
  applyZoom(1);
  lightboxViewport.scrollTo({ left: 0, top: 0 });
  if (zoomLevel) zoomLevel.textContent = "Fit";
}

function openLightbox(image) {
  if (!lightbox || !lightboxImage) return;
  triggerImage = image;
  lightboxImage.src = image.currentSrc || image.src;
  lightboxImage.alt = image.alt;
  if (!lightbox.open) lightbox.showModal();

  if (lightboxImage.complete && lightboxImage.naturalWidth) fitLightboxImage();
  else lightboxImage.addEventListener("load", fitLightboxImage, { once: true });
}

document.querySelector("#image-zoom-in")?.addEventListener("click", () => applyZoom(zoom + 0.25));
document.querySelector("#image-zoom-out")?.addEventListener("click", () => applyZoom(zoom - 0.25));
document.querySelector("#image-zoom-fit")?.addEventListener("click", fitLightboxImage);
document.querySelector("#image-lightbox-close")?.addEventListener("click", () => lightbox?.close());
lightbox?.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});
lightbox?.addEventListener("close", () => {
  triggerImage?.focus({ preventScroll: true });
  triggerImage = null;
});
lightbox?.addEventListener("keydown", (event) => {
  if (event.key === "+" || event.key === "=") applyZoom(zoom + 0.25);
  if (event.key === "-") applyZoom(zoom - 0.25);
  if (event.key === "0") fitLightboxImage();
});

lightboxViewport?.addEventListener("pointerdown", (event) => {
  if (event.target !== lightboxImage) return;
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  lightboxViewport.setPointerCapture(event.pointerId);

  if (activePointers.size === 2) {
    const [first, second] = [...activePointers.values()];
    pinchStart = {
      zoom,
      distance: Math.hypot(second.x - first.x, second.y - first.y),
      focus: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    };
    dragStart = null;
  } else if (activePointers.size === 1 && zoom > 1) {
    dragStart = { x: event.clientX, y: event.clientY, left: lightboxViewport.scrollLeft, top: lightboxViewport.scrollTop };
  }
});

lightboxViewport?.addEventListener("pointermove", (event) => {
  if (!activePointers.has(event.pointerId)) return;
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (activePointers.size === 2 && pinchStart) {
    const [first, second] = [...activePointers.values()];
    const distance = Math.hypot(second.x - first.x, second.y - first.y);
    const focus = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
    applyZoom(pinchStart.zoom * distance / pinchStart.distance, focus);
  } else if (activePointers.size === 1 && dragStart && zoom > 1) {
    lightboxViewport.scrollLeft = dragStart.left - (event.clientX - dragStart.x);
    lightboxViewport.scrollTop = dragStart.top - (event.clientY - dragStart.y);
  }
});

function endLightboxPointer(event) {
  activePointers.delete(event.pointerId);
  if (activePointers.size < 2) pinchStart = null;
  dragStart = null;
  if (activePointers.size === 1 && zoom > 1) {
    const remaining = [...activePointers.values()][0];
    dragStart = { x: remaining.x, y: remaining.y, left: lightboxViewport.scrollLeft, top: lightboxViewport.scrollTop };
  }
}

lightboxViewport?.addEventListener("pointerup", endLightboxPointer);
lightboxViewport?.addEventListener("pointercancel", endLightboxPointer);
window.addEventListener("resize", () => {
  if (lightbox?.open) fitLightboxImage();
});

const queryCategory = new URLSearchParams(window.location.search).get("category");
const projectCategory = project?.category === "Video" ? "video" : "design";
const returnCategory = ["design", "video"].includes(queryCategory) ? queryCategory : projectCategory;
if (backLink) backLink.href = `./index.html?category=${returnCategory}#work`;

backLink?.addEventListener("click", (event) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  try {
    const referrer = new URL(document.referrer);
    const cameFromWorkPage =
      referrer.origin === window.location.origin &&
      (referrer.pathname.endsWith("/index.html") || referrer.pathname.endsWith("/"));

    if (cameFromWorkPage && window.history.length > 1) {
      event.preventDefault();
      window.history.back();
    }
  } catch {
    // Keep the regular WORK link when this page was opened directly.
  }
});

function renderProjectSwitcher(category, currentProject) {
  if (!switcher || !currentProject) return;

  const projects = window.portfolioProjects?.[category] ?? [];
  const currentIndex = projects.findIndex((item) => item.id === currentProject.id);
  if (currentIndex < 0) return;

  const makeLink = (item, direction) => {
    if (!item) return;

    const link = document.createElement("a");
    link.className = `project-switcher__link project-switcher__link--${direction}`;
    link.href = `./project.html?id=${encodeURIComponent(item.id)}&category=${encodeURIComponent(category)}`;
    link.setAttribute("aria-label", `${direction === "previous" ? "Previous" : "Next"} project: ${item.title}`);

    const arrow = document.createElement("span");
    arrow.className = "project-switcher__arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = direction === "previous" ? "←" : "→";

    const copy = document.createElement("span");
    copy.className = "project-switcher__copy";
    const label = document.createElement("span");
    label.className = "project-switcher__label";
    label.textContent = direction === "previous" ? "Previous project" : "Next project";
    const title = document.createElement("span");
    title.className = "project-switcher__title";
    title.textContent = item.title;
    copy.append(label, title);

    if (direction === "previous") link.append(arrow, copy);
    else link.append(copy, arrow);
    switcher.append(link);
  };

  makeLink(projects[currentIndex - 1], "previous");
  makeLink(projects[currentIndex + 1], "next");
}

function makeDetailImage(src, index, title) {
  const image = document.createElement("img");
  image.className = "project-detail__image";
  image.src = src;
  image.alt = `${title} detail image ${index + 1}`;
  image.loading = index === 0 ? "eager" : "lazy";
  image.decoding = "async";
  image.tabIndex = 0;
  image.setAttribute("role", "button");
  image.setAttribute("aria-label", `Open ${title} detail image ${index + 1} enlarged`);
  image.addEventListener("click", () => openLightbox(image));
  image.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    openLightbox(image);
  });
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
  visualsElement.classList.add("project-visuals--video");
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
  renderProjectSwitcher(returnCategory, project);
}
