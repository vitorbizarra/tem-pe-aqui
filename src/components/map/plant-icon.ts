import L from "leaflet";

// Inline SVG pin: no image files, so bundlers cannot break the icon paths.
function pinSvg(fill: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" width="32" height="40" aria-hidden="true">
  <path d="M16 1C7.7 1 1 7.5 1 15.6 1 26.4 16 39 16 39s15-12.6 15-23.4C31 7.5 24.3 1 16 1z" fill="${fill}" stroke="#fbfaf6" stroke-width="2"/>
  <path d="M21.5 9.5c-6.6 0-10.5 3.1-10.5 8.1 0 1.5.5 2.7 1.2 3.6l-2 2 1.1 1.1 2-2c.9.7 2.1 1.2 3.6 1.2 5 0 8.1-3.9 8.1-10.5v-3.5h-3.5z" fill="#fbfaf6"/>
</svg>`;
}

const cache = new Map<string, L.DivIcon>();

/** Map pin for an exact plant. Uncertain plants get a faded pin. */
export function plantIcon(uncertain: boolean): L.DivIcon {
  const key = uncertain ? "uncertain" : "active";
  let icon = cache.get(key);
  if (!icon) {
    icon = L.divIcon({
      html: pinSvg(uncertain ? "#7d8a80" : "#23642d"),
      className: uncertain ? "plant-pin plant-pin--uncertain" : "plant-pin",
      iconSize: [32, 40],
      iconAnchor: [16, 39],
      popupAnchor: [0, -34],
    });
    cache.set(key, icon);
  }
  return icon;
}
