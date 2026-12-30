(() => {
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("site-theme");

  if (savedTheme === "light") root.dataset.theme = savedTheme;

  const initializeThemeToggle = () => {
    const toggle = document.getElementById("theme-toggle");
    if (!toggle) return;

    const { translate } = window.SiteLanguage;
    const label = toggle.querySelector(".theme-label");
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    const updateControl = () => {
      const isDark = root.dataset.theme === "dark";
      label.textContent = translate(isDark ? "Light" : "Dark");
      toggle.setAttribute("aria-label", translate(`Switch to ${isDark ? "light" : "dark"} theme`));
      themeMeta.setAttribute("content", isDark ? "#12191f" : "#f5f6f7");
    };

    updateControl();
    document.addEventListener("site-language-change", updateControl);

    toggle.addEventListener("click", () => {
      const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = nextTheme;
      localStorage.setItem("site-theme", nextTheme);
      updateControl();
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeThemeToggle, { once: true });
  } else {
    initializeThemeToggle();
  }
})();
