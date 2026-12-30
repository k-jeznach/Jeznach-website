// Copy that the dashboard assembles from live readings. Static copy is translated in scripts/language.js.
window.WeatherMessages = {
  en: {
    light: { dawn: "Sunrise", day: "Day", sunset: "Sunset", dusk: "Twilight", night: "Night" },
    moonPhases: [
      "New moon", "Waxing crescent", "First quarter", "Waxing gibbous",
      "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"
    ],
    moonPhase: (name) => `Moon phase · ${name}`,
    moonUnavailable: "Moon phase unavailable",
    sky: ["Mostly clear", "Partly cloudy", "Overcast"],
    likely: (snow) => `${snow ? "Snow" : "Rain"} likely`,
    possibleSoon: (snow) => `${snow ? "Snow" : "Rain"} possible soon`,
    unlikelySummary: (snow, chance) => `${snow ? "Snow" : "Rain"} looks unlikely in the next 3 hours (${chance} chance).`,
    unsureSummary: (snow, chance) => `Probably dry for the next 3 hours, but some ${snow ? "snow" : "rain"} cannot be ruled out (${chance} chance).`,
    possibleSummary: (snow, chance) => `${snow ? "Snow" : "Rain"} is possible in the next 3 hours (${chance} chance).`,
    nowSummary: (snow, now, next) => `It may be ${snow ? "snowing" : "raining"} right now (${now}), with a ${next} chance of ${snow ? "snow" : "rain"} in the next 3 hours.`,
    detail: (sky, charging, pressure, humidity) =>
      `Sky: probably ${["mostly clear", "partly cloudy", "overcast"][sky]}${charging ? ", the solar panel is charging" : ""}. ` +
      `Over 3 hours: pressure ${pressure} hPa, humidity ${humidity}%. ` +
      "Estimated from station readings; rain and cloud are not measured directly.",
    noEstimate: {
      label: "Not enough data",
      summary: "Not enough station readings to estimate the next three hours.",
      detail: "The estimate needs about 13 hours of readings without long gaps."
    },
    scene: (light, label, moon) => `${light} forest scene at the measurement time. Station estimate: ${label.toLowerCase()}. Moon phase: ${moon}. Rain and cloud are not measured directly.`,
    chart: {
      temperature: "Temperature trend over the last 24 hours",
      humidity: "Humidity trend over the last 24 hours",
      pressure: "Pressure trend over the last 24 hours",
      battery: "Battery voltage trend over the last 24 hours"
    },
    minimum: "Min",
    maximum: "Max",
    latestReading: (time) => `Latest reading · ${time}`,
    liveNote: "Live readings from the station. The dashboard refreshes automatically and displays the most recent 24 hours.",
    failure: {
      snapshot: "Live data unavailable · showing sample snapshot",
      label: "Station data unavailable",
      summary: "A weather trend could not be estimated because live readings are unavailable.",
      detail: "No external weather forecast is used.",
      scene: "Forest scene. Weather station readings are unavailable; no forecast is shown.",
      note: "The live endpoint could not be reached. Values and charts shown are the sample snapshot."
    }
  },
  pl: {
    light: { dawn: "Świt", day: "Dzień", sunset: "Zachód słońca", dusk: "Zmierzch", night: "Noc" },
    moonPhases: [
      "nów", "przybywający sierp", "pierwsza kwadra", "przybywający garb",
      "pełnia", "ubywający garb", "ostatnia kwadra", "ubywający sierp"
    ],
    moonPhase: (name) => `Faza Księżyca · ${name}`,
    moonUnavailable: "Faza Księżyca niedostępna",
    sky: ["Przeważnie bezchmurnie", "Częściowe zachmurzenie", "Pochmurno"],
    likely: (snow) => `Prawdopodobnie pada ${snow ? "śnieg" : "deszcz"}`,
    possibleSoon: (snow) => `Wkrótce możliwy ${snow ? "śnieg" : "deszcz"}`,
    unlikelySummary: (snow, chance) => `W ciągu najbliższych 3 godzin ${snow ? "śnieg" : "deszcz"} jest mało prawdopodobny (szansa ${chance}).`,
    unsureSummary: (snow, chance) => `Najbliższe 3 godziny będą raczej suche, ale nie można wykluczyć ${snow ? "śniegu" : "deszczu"} (szansa ${chance}).`,
    possibleSummary: (snow, chance) => `W ciągu najbliższych 3 godzin może spaść ${snow ? "śnieg" : "deszcz"} (szansa ${chance}).`,
    nowSummary: (snow, now, next) => `Możliwe, że właśnie pada ${snow ? "śnieg" : "deszcz"} (${now}). Szansa na ${snow ? "śnieg" : "deszcz"} w ciągu najbliższych 3 godzin: ${next}.`,
    detail: (sky, charging, pressure, humidity) =>
      `Niebo: prawdopodobnie ${["przeważnie bezchmurne", "częściowo zachmurzone", "zachmurzone"][sky]}${charging ? ", panel słoneczny ładuje akumulator" : ""}. ` +
      `W ciągu 3 godzin: ciśnienie ${pressure} hPa, wilgotność ${humidity}%. ` +
      "Szacunek z odczytów stacji; opady i zachmurzenie nie są mierzone bezpośrednio.",
    noEstimate: {
      label: "Za mało danych",
      summary: "Za mało odczytów ze stacji, aby oszacować najbliższe trzy godziny.",
      detail: "Do oszacowania potrzeba około 13 godzin odczytów bez długich przerw."
    },
    scene: (light, label, moon) => `Leśna scena w chwili pomiaru, pora: ${light.toLowerCase()}. Szacunek stacji: ${label.toLowerCase()}. Faza Księżyca: ${moon}. Opady i zachmurzenie nie są mierzone bezpośrednio.`,
    chart: {
      temperature: "Zmiany temperatury w ciągu ostatnich 24 godzin",
      humidity: "Zmiany wilgotności w ciągu ostatnich 24 godzin",
      pressure: "Zmiany ciśnienia w ciągu ostatnich 24 godzin",
      battery: "Zmiany napięcia akumulatora w ciągu ostatnich 24 godzin"
    },
    minimum: "Min",
    maximum: "Max",
    latestReading: (time) => `Ostatni odczyt · ${time}`,
    liveNote: "Odczyty na żywo ze stacji. Panel odświeża się automatycznie i pokazuje ostatnie 24 godziny.",
    failure: {
      snapshot: "Brak danych na żywo · pokazuję przykładowe odczyty",
      label: "Brak danych ze stacji",
      summary: "Nie można oszacować pogody, bo odczyty na żywo są niedostępne.",
      detail: "Strona nie korzysta z zewnętrznych prognoz pogody.",
      scene: "Leśna scena. Odczyty stacji pogodowej są niedostępne, więc nie ma prognozy.",
      note: "Nie udało się połączyć ze stacją. Pokazane wartości i wykresy są przykładowe."
    }
  }
};
