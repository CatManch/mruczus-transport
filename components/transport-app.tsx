"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, BusFront, CalendarDays, Clock3, ExternalLink, Info,
  MapPin, RefreshCw, Search, Wifi
} from "lucide-react";
import { sampleDepartures } from "@/data/sample-departures";

type Route = { id: string; line: string; label: string; url: string; directPdf: boolean };
type Tab = "board" | "map" | "timetables";
type ServiceDay = "weekday" | "saturday" | "none";

const SOURCE_URL = "https://opgp.olawa.pl/rozklady-jazdy-i-cenniki/";
const STOPS = ["Oława – PKP", "Oława, Dworzec Autobusowy", "Oława ul. Rynek", "Oława – 1 Maja"];

// Zweryfikowany wycinek sobotniego rozkładu linii 1, przystanek Oława – PKP.
const SATURDAY_DEPARTURES = [
  "04:52", "06:22", "09:02", "12:53", "14:22", "17:35", "22:22"
];

function formatLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getEasterSunday(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 12);
}

function isPolishPublicHoliday(date: Date) {
  const year = date.getFullYear();
  const easter = getEasterSunday(year);
  const movableHolidays = [
    new Date(year, easter.getMonth(), easter.getDate() + 1, 12),  // Poniedziałek Wielkanocny
    new Date(year, easter.getMonth(), easter.getDate() + 49, 12), // Zielone Świątki
    new Date(year, easter.getMonth(), easter.getDate() + 60, 12)  // Boże Ciało
  ];
  const fixedHolidays = [
    "01-01", "01-06", "05-01", "05-03", "08-15",
    "11-01", "11-11", "12-24", "12-25", "12-26"
  ];
  const key = formatLocalDate(date).slice(5);

  return fixedHolidays.includes(key)
    || formatLocalDate(easter) === formatLocalDate(date)
    || movableHolidays.some((holiday) => formatLocalDate(holiday) === formatLocalDate(date));
}

function getServiceDay(dateString: string): ServiceDay {
  if (!dateString) return "none";

  const date = new Date(`${dateString}T12:00:00`);
  if (Number.isNaN(date.getTime()) || isPolishPublicHoliday(date)) return "none";

  if (date.getDay() === 6) return "saturday";
  if (date.getDay() >= 1 && date.getDay() <= 5) return "weekday";
  return "none";
}

function getNextTimes(times: string[], selectedDate: string, now: Date) {
  const isToday = selectedDate === formatLocalDate(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return times
    .map((time) => ({
      time,
      minutes: Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
    }))
    .filter((item) => !isToday || item.minutes >= currentMinutes)
    .slice(0, 6);
}

export default function TransportApp() {
  const [tab, setTab] = useState<Tab>("board");
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedStop, setSelectedStop] = useState(STOPS[0]);
  const [now, setNow] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(() => formatLocalDate(new Date()));

  const serviceDay = getServiceDay(selectedDate);

  useEffect(() => {
    fetch("/api/routes")
      .then((response) => response.json())
      .then((data) => setRoutes(data.routes ?? []))
      .catch(() => setRoutes([]))
      .finally(() => setLoadingRoutes(false));

    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const filteredRoutes = useMemo(() => {
    const q = search.toLowerCase().trim();

    return routes.filter((route) => {
      const matchesSearch = `${route.line} ${route.label}`.toLowerCase().includes(q);
      const matchesDay = serviceDay === "weekday"
        ? route.label.toLowerCase().includes("dni robocze")
        : serviceDay === "saturday"
          ? route.label.toLowerCase().includes("soboty")
          : false;

      return matchesSearch && matchesDay;
    });
  }, [routes, search, serviceDay]);

  const departureTimes = serviceDay === "weekday"
    ? sampleDepartures
    : serviceDay === "saturday"
      ? SATURDAY_DEPARTURES
      : [];

  const nextDepartures = useMemo(
    () => getNextTimes(departureTimes, selectedDate, now),
    [departureTimes, selectedDate, now]
  );

  const serviceLabel = serviceDay === "saturday" ? "sobota" : "dni robocze";

  const tabs: { id: Tab; label: string; icon: typeof BusFront }[] = [
    { id: "board", label: "Odjazdy", icon: Clock3 },
    { id: "map", label: "Mapa", icon: MapPin },
    { id: "timetables", label: "Rozkłady", icon: CalendarDays }
  ];

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Mruczuś Transport — strona główna">
          <span className="brand-mark"><BusFront size={22} /></span>
          <span><b>MRUCZUŚ</b><small>TRANSPORT</small></span>
        </a>
        <div className="topbar-right">
          <span className="city-pill"><MapPin size={14} /> Oława</span>
          <span className="status"><i /> SYSTEM ONLINE</span>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> INFORMACJA PASAŻERSKA</div>
          <h1>Podróż zaczyna się <em>tutaj.</em></h1>
          <p>Rozkłady jazdy i informacje o komunikacji w Oławie w jednym miejscu.</p>
        </div>
        <div className="hero-time">
          <span>AKTUALNY CZAS</span>
          <strong>{now.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })}</strong>
          <small>{now.toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" })}</small>
        </div>
      </section>

      <nav className="tabs" aria-label="Nawigacja">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`tab ${tab === id ? "active" : ""}`} onClick={() => setTab(id)}>
            <Icon size={17} /> {label}
          </button>
        ))}
      </nav>

      {tab === "board" && (
        <section className="content-grid">
          <div className="main-panel">
            <div className="section-heading">
              <div><div className="eyebrow">TABLICA PRZYSTANKOWA</div><h2>Najbliższe odjazdy</h2></div>
              <span className="live-tag"><span /> ROZKŁAD PLANOWY</span>
            </div>

            <label className="field-label" htmlFor="stop">Wybierz przystanek</label>
            <select id="stop" className="select" value={selectedStop} onChange={(e) => setSelectedStop(e.target.value)}>
              {STOPS.map((stop) => <option key={stop}>{stop}</option>)}
            </select>

            <label className="field-label" htmlFor="board-date">Data podróży</label>
            <input
              id="board-date"
              className="date-input"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />

            {selectedStop === STOPS[0] ? (
              serviceDay === "none" ? (
                <div className="empty-state">
                  <CalendarDays size={24} />
                  <b>Brak opublikowanego miejskiego rozkładu na ten dzień</b>
                  <span>Nie wyświetlamy kursów roboczych ani sobotnich jako kursów świątecznych. Sprawdź komunikaty OPGP.</span>
                </div>
              ) : (
                <div className="departure-list">
                  {nextDepartures.length ? nextDepartures.map(({ time }, index) => (
                    <div className="departure-row" key={time}>
                      <div className="line-badge">1</div>
                      <div className="departure-destination">
                        <b>Oława – Baczyńskiego, Szpital</b>
                        <small>Linia 1 · {serviceLabel}</small>
                      </div>
                      <div className="departure-time">{time}</div>
                      <div className="departure-note">{index === 0 ? "najbliższy" : "planowo"}</div>
                    </div>
                  )) : (
                    <div className="empty-state">
                      <Clock3 size={24}/>
                      <b>Brak kolejnych kursów w tym wycinku rozkładu</b>
                      <span>Sprawdź pełny dokument OPGP — pokazujemy tylko zweryfikowany wycinek godzin.</span>
                    </div>
                  )}
                </div>
              )
            ) : (
              <div className="empty-state">
                <Info size={24}/>
                <b>Podgląd tego przystanku jest w przygotowaniu</b>
                <span>W tej wersji pokazujemy zweryfikowany wycinek dla przystanku Oława – PKP.</span>
              </div>
            )}

            <div className="notice"><Info size={16}/><span>Godziny pochodzą z planowego rozkładu linii 1. Nie pokazują opóźnień ani rzeczywistej pozycji autobusu.</span></div>
          </div>
          <aside className="side-panel">
            <div className="side-title"><Activity size={18}/><b>Status danych</b></div>
            <div className="metric"><span>Rozkłady</span><strong className="good">DOSTĘPNE</strong></div>
            <div className="metric"><span>Pozycje GPS</span><strong className="muted">BRAK FEEDU</strong></div>
            <div className="metric"><span>Źródło</span><strong>OPGP</strong></div>
            <a className="source-link" href={SOURCE_URL} target="_blank" rel="noreferrer">Oficjalne rozkłady OPGP <ExternalLink size={14}/></a>
          </aside>
        </section>
      )}

      {tab === "map" && (
        <section className="map-panel">
          <div className="section-heading">
            <div><div className="eyebrow">MAPA KOMUNIKACJI</div><h2>Oława na mapie</h2></div>
            <span className="live-tag offline"><span /> GPS NIEDOSTĘPNY</span>
          </div>
          <div className="map-frame">
            <iframe
              title="Mapa Oławy — OpenStreetMap"
              src="https://www.openstreetmap.org/export/embed.html?bbox=17.265%2C50.925%2C17.325%2C50.965&layer=mapnik&marker=50.9466%2C17.2920"
              loading="lazy"
            />
            <div className="map-caption"><MapPin size={15}/> Oława · mapa bazowa OpenStreetMap</div>
          </div>
          <div className="notice"><Info size={16}/><span>Mapa bazowa działa, ale nie wyświetla fikcyjnych autobusów. Do śledzenia pojazdów potrzebny jest publiczny kanał GPS/GTFS-Realtime od przewoźnika. Nie potwierdziliśmy takiego kanału dla OPGP.</span></div>
        </section>
      )}

      {tab === "timetables" && (
        <section className="main-panel timetable-panel">
          <div className="section-heading">
            <div><div className="eyebrow">BAZA ROZKŁADÓW</div><h2>Rozkłady jazdy OPGP</h2><p className="section-subtitle">Miejskie linie autobusowe w Oławie</p></div>
            <span className="count-pill">{routes.length || "—"} plików</span>
          </div>

          <label className="field-label" htmlFor="timetable-date">Rozkłady dla dnia</label>
          <input
            id="timetable-date"
            className="date-input"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />

          <div className="searchbox"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Szukaj numeru linii…" /></div>

          {serviceDay === "none" ? (
            <div className="empty-state">
              <CalendarDays size={22}/>
              <b>Brak opublikowanego miejskiego wariantu na ten dzień</b>
              <span>W oficjalnym wykazie OPGP nie ma osobnego miejskiego rozkładu na niedziele i święta.</span>
            </div>
          ) : loadingRoutes ? (
            <div className="loading"><RefreshCw className="spin" size={18}/> Pobieram oficjalną listę rozkładów…</div>
          ) : (
            <div className="route-grid">
              {filteredRoutes.map((route) => (
                <a className="route-card" href={route.url} target="_blank" rel="noreferrer" key={route.id}>
                  <span className="route-number">{route.line}</span>
                  <span className="route-info"><b>{route.label}</b><small>Dokument przewoźnika · OPGP</small></span>
                  <ExternalLink size={16}/>
                </a>
              ))}
              {!filteredRoutes.length && <div className="empty-state"><Search size={22}/><b>Nie znaleziono takiej linii</b><span>Spróbuj wpisać inny numer linii.</span></div>}
            </div>
          )}

          <a className="source-link wide" href={SOURCE_URL} target="_blank" rel="noreferrer">Pełna lista rozkładów i cenników OPGP <ExternalLink size={14}/></a>
        </section>
      )}

      <footer className="footer">
        <div className="footer-brand"><span className="brand-mark small"><BusFront size={16}/></span><b>MRUCZUŚ TRANSPORT</b></div>
        <span>Niezależny projekt informacyjny · Dane: OPGP</span>
        <span className="footer-time"><Wifi size={14}/> VERCEL READY</span>
      </footer>
      <p className="disclaimer">Mruczuś Transport nie jest oficjalną stroną przewoźnika. Zawsze sprawdzaj aktualne informacje u operatora.</p>
    </main>
  );
}
