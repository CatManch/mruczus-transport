"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, BusFront, CalendarDays,
  Clock3, ExternalLink, MapPin, Menu, Search, TrainFront, Wifi,
  ChevronRight, RefreshCw, Info
} from "lucide-react";
import { sampleDepartures } from "@/data/sample-departures";

type Route = { id: string; line: string; label: string; url: string; directPdf: boolean };
type Tab = "board" | "map" | "timetables";

const SOURCE_URL = "https://opgp.olawa.pl/rozklady-jazdy-i-cenniki/";
const STOPS = ["Oława – PKP", "Oława, Dworzec Autobusowy", "Oława ul. Rynek", "Oława – 1 Maja"];

function getNextTimes(times: string[]) {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return times
    .map((time) => ({ time, minutes: Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) }))
    .filter((item) => item.minutes >= currentMinutes)
    .slice(0, 6);
}

export default function TransportApp() {
  const [tab, setTab] = useState<Tab>("board");
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedStop, setSelectedStop] = useState(STOPS[0]);
  const [now, setNow] = useState(new Date());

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
    return routes.filter((route) => `${route.line} ${route.label}`.toLowerCase().includes(q));
  }, [routes, search]);

  const isWeekday = [1, 2, 3, 4, 5].includes(now.getDay());
  const nextDepartures = useMemo(() => isWeekday ? getNextTimes(sampleDepartures) : [], [now, isWeekday]);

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
            {selectedStop === STOPS[0] ? (
              <div className="departure-list">
                {nextDepartures.length ? nextDepartures.map(({ time }, index) => (
                  <div className="departure-row" key={time}>
                    <div className="line-badge">1</div>
                    <div className="departure-destination"><b>Oława – Baczyńskiego, Szpital</b><small>Linia 1 · dni robocze</small></div>
                    <div className="departure-time">{time}</div>
                    <div className="departure-note">{index === 0 ? "najbliższy" : "planowo"}</div>
                  </div>
                )) : <div className="empty-state"><Clock3 size={24}/><b>Brak kolejnych kursów w tym wycinku rozkładu</b><span>Ten wycinek obejmuje kursy w dni robocze. Sprawdź oficjalny rozkład dla sobót, niedziel i świąt.</span></div>}
              </div>
            ) : (
              <div className="empty-state"><Info size={24}/><b>Podgląd tego przystanku jest w przygotowaniu</b><span>W tej wersji pokazujemy zweryfikowany wycinek dla przystanku Oława – PKP.</span></div>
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
          <div className="searchbox"><Search size={17}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Szukaj numeru linii…" /></div>
          {loadingRoutes ? <div className="loading"><RefreshCw className="spin" size={18}/> Pobieram oficjalną listę rozkładów…</div> :
            <div className="route-grid">
              {filteredRoutes.map((route) => (
                <a className="route-card" href={route.url} target="_blank" rel="noreferrer" key={route.id}>
                  <span className="route-number">{route.line}</span>
                  <span className="route-info"><b>{route.label}</b><small>Dokument przewoźnika · OPGP</small></span>
                  <ExternalLink size={16}/>
                </a>
              ))}
              {!filteredRoutes.length && <div className="empty-state"><Search size={22}/><b>Nie znaleziono takiej linii</b><span>Spróbuj wpisać inny numer.</span></div>}
            </div>
          }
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
