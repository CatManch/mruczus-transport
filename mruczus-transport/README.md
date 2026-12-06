# Mruczuś Transport — Oława

Aplikacja Next.js przygotowana do wdrożenia na Vercel z repozytorium GitHub.

## Co zawiera wersja 0.1

- Tablicę z przykładowym, zweryfikowanym wycinkiem godzin linii 1 na przystanku Oława – PKP.
- Listę miejskich rozkładów OPGP pobieraną z oficjalnej strony operatora.
- Mapę bazową Oławy z OpenStreetMap.
- Interfejs po polsku, responsywny na telefonie i komputerze.
- API `/api/routes`, które pobiera linki PDF z oficjalnej strony OPGP i buforuje odpowiedź.

## Ważne ograniczenie danych

OPGP publikuje rozkłady jazdy jako dokumenty PDF. W publicznie sprawdzonych źródłach nie potwierdziliśmy publicznego kanału pozycji GPS / GTFS-Realtime dla autobusów OPGP. Dlatego aplikacja:
- nie udaje, że zna opóźnienia,
- nie pokazuje fikcyjnych autobusów na mapie,
- wyraźnie oznacza godziny tablicy jako planowe,
- kieruje do oficjalnych dokumentów przewoźnika.

Aby uruchomić prawdziwą mapę autobusów na żywo, potrzebny będzie dostęp do feedu GTFS-Realtime / VehiclePositions od operatora lub organizatora transportu. Gdy taki adres będzie dostępny, można dodać endpoint API bez przebudowy całego interfejsu.

## Źródła

- Oficjalna lista rozkładów OPGP: https://opgp.olawa.pl/rozklady-jazdy-i-cenniki/
- PDF linii 1 (165377): https://opgp.olawa.pl/wp-content/uploads/2025/12/165377-1-roboczy-.pdf
- Dokumentacja GTFS-Realtime: https://developers.google.com/transit/gtfs-realtime?hl=pl
- OpenStreetMap: https://www.openstreetmap.org/

Godziny przykładowe w `data/sample-departures.ts` pochodzą z wiersza przystanku „Oława – PKP” w PDF linii 1. Oznaczenie D oznacza kursowanie od poniedziałku do piątku z wyłączeniem świąt.

## Uruchomienie lokalne

Wymagany Node.js 20.9 lub nowszy.

```bash
npm install
npm run dev
```

Otwórz http://localhost:3000

Sprawdzenie kompilacji:

```bash
npm run build
```

## Publikacja przez GitHub + Vercel

1. Zaloguj się do GitHub i utwórz nowe, puste repozytorium o nazwie `mruczus-transport`.
2. Rozpakuj projekt i wgraj wszystkie pliki do głównego katalogu repozytorium.
3. Zapisz zmiany w GitHub (commit).
4. W Vercel wybierz **Add New → Project**.
5. Zaimportuj repozytorium `mruczus-transport`.
6. Vercel powinien automatycznie wykryć Next.js. Zostaw domyślne ustawienia i wybierz **Deploy**.

Każdy kolejny commit do podłączonej gałęzi będzie uruchamiał nowe wdrożenie.

## Struktura

```text
app/
  api/routes/route.ts    # pobieranie oficjalnych linków do rozkładów
  globals.css            # wygląd aplikacji
  layout.tsx
  page.tsx
components/
  transport-app.tsx      # tablica, mapa i lista rozkładów
data/
  sample-departures.ts   # wycinek godzin planowych linii 1
```

## Domena

Po wdrożeniu można podłączyć własną subdomenę, np. `transport.mruczus1.pl`, w ustawieniach projektu Vercel → Domains. Rekord DNS dodaj dopiero wtedy, gdy Vercel pokaże wymagane wartości.
