const career = [
  {
    company: "Intel Corporation",
    position: "System / Embedded Software Development Engineer",
    date: "Nov 2023 - Now"
  },
  {
    company: "ISMA Controlli",
    position: "Embedded Software Engineer",
    date: "Sep 2023 - Oct 2023"
  },
  {
    company: "Intel Corporation",
    position: "Cloud / Embedded Software Development Engineer",
    date: "Nov 2021 - Aug 2022"
  },
  {
    company: "Security and Defense Technologies Center at Gdańsk University of Technology",
    position: "Embedded Software Engineer",
    date: "Jun 2020 - Nov 2021"
  }
];

const timeline = document.getElementById("career-timeline");

career.forEach((role) => {
  const item = document.createElement("article");
  item.className = "timeline-item";
  item.innerHTML = `
    <span class="timeline-node" aria-hidden="true"></span>
    <div class="timeline-main">
      <h3>${role.company}</h3>
      <p>${role.position}</p>
    </div>
    <time class="timeline-date">${role.date}</time>
  `;
  timeline.appendChild(item);
});

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealTargets = document.querySelectorAll(
  ".section-heading, .about-grid, .timeline-item, .skill-row, .contact-section"
);

if (!reduceMotion && "IntersectionObserver" in window) {
  revealTargets.forEach((target) => target.classList.add("reveal"));

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  revealTargets.forEach((target) => revealObserver.observe(target));
}

const navLinks = [...document.querySelectorAll(".nav-links a")];
const observedSections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window) {
  const navObserver = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!visible) return;
    navLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${visible.target.id}`;
      link.toggleAttribute("aria-current", active);
    });
  }, { rootMargin: "-25% 0px -60% 0px", threshold: [0.1, 0.25, 0.5] });

  observedSections.forEach((section) => navObserver.observe(section));
}

const themeToggle = document.getElementById("theme-toggle");
const themeLabel = themeToggle.querySelector(".theme-label");
const themeMeta = document.querySelector('meta[name="theme-color"]');

function updateThemeControl() {
  const isDark = document.documentElement.dataset.theme === "dark";
  themeLabel.textContent = isDark ? "Light" : "Dark";
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
  themeMeta.setAttribute("content", isDark ? "#12191f" : "#f5f6f7");
}

updateThemeControl();

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = nextTheme;
  localStorage.setItem("site-theme", nextTheme);
  updateThemeControl();
});
