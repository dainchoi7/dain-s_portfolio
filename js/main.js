const pendingLinks = document.querySelectorAll('.site-nav__link[aria-disabled="true"]');
const categoryTabs = [...document.querySelectorAll(".work-tab")];
const workGrid = document.querySelector("#work-grid");

for (const link of pendingLinks) {
  link.addEventListener("click", (event) => event.preventDefault());
}

function renderProjects(category) {
  if (!workGrid) return;

  const projects = window.portfolioProjects?.[category] ?? [];
  workGrid.replaceChildren();
  workGrid.setAttribute("aria-labelledby", `tab-${category}`);

  for (const project of projects) {
    const card = document.createElement("a");
    card.className = "project-card";
    card.dataset.projectId = project.id;
    card.href = `./project.html?id=${encodeURIComponent(project.id)}&category=${encodeURIComponent(category)}`;
    card.setAttribute("aria-label", `Open ${project.title} details`);

    const figure = document.createElement("figure");
    figure.className = "project-card__media";

    const image = document.createElement("img");
    image.src = project.thumbnail;
    image.alt = `${project.title} thumbnail`;
    image.loading = "lazy";
    image.decoding = "async";

    const title = document.createElement("h3");
    title.className = "project-card__title";
    title.textContent = project.title;

    figure.append(image);
    card.append(figure, title);
    workGrid.append(card);
  }
}

function activateTab(activeTab, moveFocus = false) {
  for (const tab of categoryTabs) {
    const isActive = tab === activeTab;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
  }

  try {
    sessionStorage.setItem("portfolio-work-category", activeTab.dataset.category);
  } catch {
    // The selected category is also carried in the project-page return link.
  }

  if (moveFocus) activeTab.focus();
  renderProjects(activeTab.dataset.category);
}

for (const [index, tab] of categoryTabs.entries()) {
  tab.addEventListener("click", () => activateTab(tab));
  tab.addEventListener("keydown", (event) => {
    let nextIndex = index;

    if (event.key === "ArrowRight") nextIndex = (index + 1) % categoryTabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + categoryTabs.length) % categoryTabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = categoryTabs.length - 1;
    else return;

    event.preventDefault();
    activateTab(categoryTabs[nextIndex], true);
  });
}

if (categoryTabs.length) {
  const requestedCategory = new URLSearchParams(window.location.search).get("category");
  let rememberedCategory = "";
  try {
    rememberedCategory = sessionStorage.getItem("portfolio-work-category") ?? "";
  } catch {
    // Continue with the default DESIGN tab when storage is unavailable.
  }
  const initialCategory = requestedCategory || rememberedCategory;
  const initialTab = categoryTabs.find((tab) => tab.dataset.category === initialCategory) ?? categoryTabs[0];
  activateTab(initialTab);
}

const sectionLinks = new Map(
  [...document.querySelectorAll('.site-nav__link[href^="#"]')]
    .filter((link) => link.getAttribute("aria-disabled") !== "true")
    .map((link) => [link.getAttribute("href").slice(1), link]),
);

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      const visibleSection = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visibleSection) return;

      for (const link of sectionLinks.values()) {
        link.classList.remove("is-current");
        link.removeAttribute("aria-current");
      }

      const activeLink = sectionLinks.get(visibleSection.target.id);
      activeLink?.classList.add("is-current");
      activeLink?.setAttribute("aria-current", "location");
    },
    { threshold: [0.25, 0.5, 0.75] },
  );

  for (const id of sectionLinks.keys()) {
    const section = document.getElementById(id);
    if (section) sectionObserver.observe(section);
  }
}
