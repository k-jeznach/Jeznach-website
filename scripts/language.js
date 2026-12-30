// English is the language of the markup. Polish replaces it text by text, looked up by the English original,
// so new copy only needs an entry in POLISH. The choice is remembered in localStorage.
window.SiteLanguage = (() => {
  const STORAGE_KEY = "site-language";
  const POLISH = {
    // Shared
    "Skip to content": "Przejdź do treści",
    "Main navigation": "Nawigacja główna",
    "Konrad Jeznach, home": "Konrad Jeznach, strona główna",
    "Firmware & Low-Level Software Engineer": "Firmware i oprogramowanie niskopoziomowe",
    "Profile": "Profil",
    "Experience": "Doświadczenie",
    "Technical skills": "Umiejętności techniczne",
    "Weather station": "Stacja pogodowa",
    "Station data": "Dane ze stacji",
    "Light": "Jasny",
    "Dark": "Ciemny",
    "Switch to light theme": "Włącz jasny motyw",
    "Switch to dark theme": "Włącz ciemny motyw",
    "Embedded systems": "Systemy wbudowane",
    "Firmware · Validation · Platform engineering": "Firmware · Walidacja · Inżynieria platform",

    // Home page
    "Konrad Jeznach — Firmware & Low-Level Software Engineer": "Konrad Jeznach — firmware i oprogramowanie niskopoziomowe",
    "Konrad Jeznach — firmware and low-level software engineer focused on post-silicon validation, platform bring-up, and power management.": "Konrad Jeznach — firmware i oprogramowanie niskopoziomowe: walidacja post-silicon, uruchamianie platform i zarządzanie energią.",
    "Post-silicon validation": "Walidacja post-silicon",
    "Power management": "Zarządzanie energią",
    "Engineering": "Inżynieria",
    "at the silicon boundary.": "na granicy krzemu.",
    "Firmware and Low-Level Software Engineer": "Firmware i oprogramowanie niskopoziomowe",
    "I work across hardware, firmware, and software to validate platforms, investigate complex system behavior, and improve power efficiency in Intel Xeon CPUs.": "Pracuję na styku sprzętu, firmware'u i oprogramowania: waliduję platformy, badam złożone zachowania systemów i poprawiam efektywność energetyczną procesorów Intel Xeon.",
    "Professional experience": "Doświadczenie zawodowe",
    "Weather station project": "Projekt stacji pogodowej",
    "LinkedIn profile": "Profil na LinkedIn",
    "Current role and focus": "Obecne stanowisko i specjalizacja",
    "Current role": "Obecne stanowisko",
    "Focus": "Obszar",
    "Xeon power management": "Zarządzanie energią w procesorach Xeon",
    "Server platform validation": "Walidacja platform serwerowych",
    "Approach": "Podejście",
    "Low-level debug": "Debugowanie niskopoziomowe",
    "Automation & root-cause analysis": "Automatyzacja i analiza przyczyn źródłowych",
    "Turning complex, intermittent issues into repeatable and debuggable scenarios.": "Zamieniam złożone, sporadyczne problemy w powtarzalne scenariusze, które da się zdebugować.",
    "I am a firmware and low-level software engineer with a strong background in embedded systems, post-silicon validation, platform bring-up, and hardware/software debugging.": "Zajmuję się firmware'em i oprogramowaniem niskopoziomowym. Mam solidne doświadczenie w systemach wbudowanych, walidacji post-silicon, uruchamianiu platform oraz debugowaniu sprzętu i oprogramowania.",
    "At Intel, I design and optimize power management solutions to improve energy efficiency and performance in Xeon CPUs. I also specialize in post-silicon validation and debug of Intel server platforms, focusing on firmware behavior, OSPL validation, power and performance characterization, and low-level debug techniques.": "W Intelu projektuję i optymalizuję rozwiązania do zarządzania energią, które poprawiają efektywność energetyczną i wydajność procesorów Xeon. Specjalizuję się też w walidacji post-silicon i debugowaniu platform serwerowych Intela, ze szczególnym uwzględnieniem zachowania firmware'u, walidacji OSPL, charakteryzacji mocy i wydajności oraz technik debugowania niskopoziomowego.",
    "I use automation, data-driven investigation, and deep analysis of platform behavior to make complex issues reproducible and expand the team's debugging capabilities. I also enjoy building proof-of-concept systems and custom hardware projects, from architecture and PCB design through firmware, bring-up, validation, and debug.": "Korzystam z automatyzacji, analizy danych i dogłębnego badania zachowania platform, aby złożone problemy dało się odtworzyć, a zespół miał coraz lepsze narzędzia do debugowania. Lubię też budować prototypy i własne projekty sprzętowe: od architektury i projektu PCB, przez firmware i uruchomienie, po walidację i debugowanie.",
    "Security and Defense Technologies Center at Gdańsk University of Technology": "Centrum Technologii Bezpieczeństwa i Obronności Politechniki Gdańskiej",
    "Nov 2023 - Now": "lis 2023 – obecnie",
    "Sep 2023 - Oct 2023": "wrz 2023 – paź 2023",
    "Nov 2021 - Aug 2022": "lis 2021 – sie 2022",
    "Jun 2020 - Nov 2021": "cze 2020 – lis 2021",
    "Languages": "Języki programowania",
    "Platforms": "Platformy",
    "Hardware design": "Projektowanie sprzętu",
    "System architecture": "Architektura systemów",
    "Schematic design": "Projektowanie schematów",
    "PCB design": "Projektowanie PCB",
    "Board bring-up": "Uruchamianie płytek",
    "Contact": "Kontakt",
    "Professional connections": "Kontakty zawodowe",
    "For professional inquiries and technical conversations, connect with me on LinkedIn.": "W sprawach zawodowych i na rozmowy o technologii zapraszam na LinkedIn.",
    "View LinkedIn profile": "Zobacz profil na LinkedIn",

    // Weather station page
    "Solar-Powered Weather Station — Konrad Jeznach": "Stacja pogodowa zasilana słońcem — Konrad Jeznach",
    "A BME680 and ESP32 weather station designed and built end to end by Konrad Jeznach, with solar power, custom firmware, and a Flask Python server on Proxmox.": "Stacja pogodowa na BME680 i ESP32, w całości autorski projekt: zasilanie słoneczne, własny firmware i serwer w Pythonie (Flask) na Proxmoksie. Konrad Jeznach.",
    "Personal project": "Projekt własny",
    "Station-based outlook": "Prognoza ze stacji",
    "What the next three hours may bring": "Co mogą przynieść najbliższe trzy godziny",
    "Based on station data · no online forecast": "Tylko dane ze stacji · bez prognoz z internetu",
    "Pixel-art forest clearing in Gdańsk, Matarnia, with houses, an apartment block, a route 110 bus and an airplane.": "Pikselowa polana w gdańskiej Matarni: domy, blok, autobus linii 110 i samolot.",
    "Reading station data…": "Odczytuję dane ze stacji…",
    "Temperature · 24 hours": "Temperatura · 24 godziny",
    "Hourly station readings": "Godzinowe odczyty stacji",
    "Hourly temperature readings over the last 24 hours": "Godzinowe odczyty temperatury z ostatnich 24 godzin",
    "24 h ago": "24 h temu",
    "Now": "Teraz",
    "Waiting for enough station readings to estimate the next three hours.": "Czekam na odczyty ze stacji, aby oszacować najbliższe trzy godziny.",
    "Estimated from temperature, humidity and pressure over the last 12 hours. The station does not measure rain or cloud directly.": "Szacunek na podstawie temperatury, wilgotności i ciśnienia z ostatnich 12 godzin. Stacja nie mierzy bezpośrednio opadów ani zachmurzenia.",
    "Moon phase · waiting for station time": "Faza Księżyca · czekam na czas ze stacji",
    "A weather station": "Stacja pogodowa",
    "powered by": "zasilana",
    "the sun.": "słońcem.",
    "Designed and built by me from the weather-sealed enclosure and electronics to the ESP32 firmware and Debian-based Proxmox home server. The ESP32 collects data from a BME680 sensor and reports it every 30 minutes to a Python server using Flask and a database.": "Mój własny projekt: od szczelnej obudowy i elektroniki, przez firmware na ESP32, po domowy serwer Proxmox oparty na Debianie. ESP32 zbiera dane z czujnika BME680 i co 30 minut wysyła je do serwera w Pythonie (Flask) z bazą danych.",
    "← Back to portfolio": "← Wróć do portfolio",
    "Weather station system overview": "Schemat systemu stacji pogodowej",
    "System overview": "Schemat systemu",
    "30-minute cycle": "Cykl 30-minutowy",
    "Power": "Zasilanie",
    "Photovoltaic panel": "Panel fotowoltaiczny",
    "+ LiPo battery": "+ akumulator LiPo",
    "BME680 sensor · every 30 min": "Czujnik BME680 · co 30 min",
    "Readings · every 30 min": "Odczyty · co 30 min",
    "Home server": "Serwer domowy",
    "Receives station data": "Odbiera dane ze stacji",
    "A compact field device connected to local home-lab infrastructure.": "Niewielkie urządzenie w terenie połączone z domowym laboratorium.",
    "Live station data": "Dane na żywo",
    "Current weather in Gdańsk, Matarnia": "Aktualna pogoda w Gdańsku-Matarni",
    "Live readings from my weather station, updated every 30 minutes.": "Odczyty na żywo z mojej stacji pogodowej, aktualizowane co 30 minut.",
    "Loading live readings...": "Wczytuję odczyty na żywo…",
    "Current weather station readings": "Aktualne odczyty stacji pogodowej",
    "Temperature": "Temperatura",
    "Humidity": "Wilgotność",
    "Pressure": "Ciśnienie",
    "Battery": "Akumulator",
    "24 hours": "24 godziny",
    "Weather station readings over the last 24 hours": "Odczyty stacji pogodowej z ostatnich 24 godzin",
    "Temperature readings over the last 24 hours": "Odczyty temperatury z ostatnich 24 godzin",
    "Humidity readings over the last 24 hours": "Odczyty wilgotności z ostatnich 24 godzin",
    "Pressure readings over the last 24 hours": "Odczyty ciśnienia z ostatnich 24 godzin",
    "Battery voltage readings over the last 24 hours": "Odczyty napięcia akumulatora z ostatnich 24 godzin",
    "Loading live readings from the station. New measurements are collected every 30 minutes.": "Wczytuję odczyty na żywo ze stacji. Nowe pomiary pojawiają się co 30 minut.",
    "Project overview": "O projekcie",
    "Independent power.": "Niezależne zasilanie.",
    "Local infrastructure.": "Lokalna infrastruktura.",
    "I designed and built the complete system myself, including the weather-sealed enclosure, electronics with a BME680 sensor, ESP32 firmware, and the Debian-based home server running on Proxmox.": "Cały system to moje samodzielne dzieło: szczelna obudowa, elektronika z czujnikiem BME680, firmware na ESP32 oraz domowy serwer Proxmox oparty na Debianie.",
    "The station is powered by a photovoltaic panel and LiPo battery, takes measurements every 30 minutes, and sends them to a Python server built with Flask. A database on the home server handles the incoming readings, completing the system from the outdoor device to local data storage.": "Stację zasilają panel fotowoltaiczny i akumulator LiPo. Co 30 minut wykonuje pomiary i wysyła je do serwera w Pythonie opartego na Flasku. Odczyty trafiają do bazy danych na serwerze domowym, która domyka cały system: od urządzenia na zewnątrz po lokalne przechowywanie danych.",
    "Project details": "Szczegóły projektu",
    "At a glance": "W skrócie",
    "Controller": "Mikrokontroler",
    "Weather sensor": "Czujnik pogodowy",
    "Measurement & communication interval": "Częstotliwość pomiarów i komunikacji",
    "Every 30 minutes": "Co 30 minut",
    "Photovoltaic panel + LiPo battery": "Panel fotowoltaiczny + akumulator LiPo",
    "Home infrastructure": "Infrastruktura domowa",
    "Debian-based Proxmox home server": "Domowy serwer Proxmox oparty na Debianie",
    "Server stack": "Oprogramowanie serwera",
    "Python server · Flask · Database": "Serwer w Pythonie · Flask · Baza danych",
    "Designed & built": "Projekt i wykonanie",
    "Enclosure, electronics, firmware, and server": "Obudowa, elektronika, firmware i serwer",
    "Embedded systems · Power-aware design · Home lab": "Systemy wbudowane · Energooszczędny projekt · Domowe laboratorium",
    "More about my work": "Więcej o mojej pracy"
  };

  const root = document.documentElement;
  const originals = new WeakMap(); // text nodes and elements to their English copy
  let current = localStorage.getItem(STORAGE_KEY) === "pl" ? "pl" : "en";

  // Avoids a flash of English while the page is still being parsed.
  root.lang = current;
  if (current === "pl") root.style.visibility = "hidden";

  function translate(text) {
    if (current === "en") return text;
    if (Object.hasOwn(POLISH, text)) return POLISH[text];
    // Sample readings in the markup, such as "7.0" or "Min 6.5 °C".
    return /^((Min|Max) )?\d+\.\d+( \S+)?$/.test(text) ? text.replace(".", ",") : text;
  }

  // Scripts that write their own copy are left alone here and redraw on "site-language-change".
  function translateSlot(owner, slot, read, write) {
    const slots = originals.get(owner) || {};
    const shown = read();
    if (shown === null) return;
    if (!slots[slot] || slots[slot].shown !== shown) slots[slot] = { english: shown };
    const { english } = slots[slot];
    const trimmed = english.trim();
    slots[slot].shown = trimmed ? english.replace(trimmed, () => translate(trimmed)) : english;
    if (slots[slot].shown !== shown) write(slots[slot].shown);
    originals.set(owner, slots);
  }

  function translatePage() {
    root.lang = current;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement.closest("script, style, .language-toggle")) continue;
      translateSlot(node, "text", () => node.data, (text) => { node.data = text; });
    }
    document.querySelectorAll("[aria-label]:not(.language-toggle)").forEach((element) => {
      translateSlot(element, "label", () => element.getAttribute("aria-label"), (text) => element.setAttribute("aria-label", text));
    });
    const description = document.querySelector('meta[name="description"]');
    translateSlot(description, "content", () => description.content, (text) => { description.content = text; });
    translateSlot(document, "title", () => document.title, (text) => { document.title = text; });
  }

  function initialize() {
    const toggle = document.getElementById("language-toggle");
    const updateToggle = () => {
      const next = current === "en" ? "pl" : "en";
      toggle.textContent = next.toUpperCase();
      toggle.lang = next;
      toggle.setAttribute("aria-label", next === "pl" ? "Przełącz na język polski" : "Switch to English");
    };

    translatePage();
    updateToggle();
    root.style.visibility = "";
    toggle.addEventListener("click", () => {
      current = current === "en" ? "pl" : "en";
      localStorage.setItem(STORAGE_KEY, current);
      translatePage();
      updateToggle();
      document.dispatchEvent(new CustomEvent("site-language-change"));
    });
  }

  document.addEventListener("DOMContentLoaded", initialize, { once: true });

  return {
    translate,
    get current() {
      return current;
    }
  };
})();
