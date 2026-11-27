const aboutData = window.portfolioAbout ?? {};

for (const element of document.querySelectorAll("[data-about]")) {
  const key = element.dataset.about;
  element.textContent = aboutData[key] || "추후 입력";
}

for (const list of document.querySelectorAll("[data-about-list]")) {
  const entries = aboutData[list.dataset.aboutList] ?? [];
  list.replaceChildren();

  for (const entry of entries) {
    const item = document.createElement("li");
    if (typeof entry === "string") {
      item.textContent = entry;
    } else {
      item.className = "resume-entry";
      const period = document.createElement("span");
      period.className = "resume-entry__period";
      period.textContent = entry.period ?? "";
      const content = document.createElement("span");
      content.className = "resume-entry__content";
      content.textContent = entry.content ?? "";
      item.append(period, content);
    }
    list.append(item);
  }
}

const instagramLink = document.querySelector("#instagram-link");
const instagramUrl = aboutData.instagramUrl?.trim();

if (instagramLink && instagramUrl) {
  instagramLink.href = instagramUrl;
  instagramLink.target = "_blank";
  instagramLink.rel = "noreferrer noopener";
  instagramLink.removeAttribute("aria-disabled");
} else if (instagramLink) {
  instagramLink.addEventListener("click", (event) => event.preventDefault());
}
