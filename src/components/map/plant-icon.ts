import L from "leaflet";

const GREEN = "#4fcf72";
const GREY = "#bdbdbd";
const INK = "#121212";
const leaf = (color: string) =>
  `<path d="M21.5 9.5c-6.6 0-10.5 3.1-10.5 8.1 0 1.5.5 2.7 1.2 3.6l-2 2 1.1 1.1 2-2c.9.7 2.1 1.2 3.6 1.2 5 0 8.1-3.9 8.1-10.5v-3.5h-3.5z" fill="${color}"/>`;

// Inline SVG icons: no image files, so bundlers cannot break the icon paths.
function pinSvg(fill: string, leafColor: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" width="32" height="40" aria-hidden="true">
  <path d="M16 1C7.7 1 1 7.5 1 15.6 1 26.4 16 39 16 39s15-12.6 15-23.4C31 7.5 24.3 1 16 1z" fill="${fill}" stroke="${INK}" stroke-width="2.5"/>
  ${leaf(leafColor)}
</svg>`;
}

// Approximate plants are an area, not a point: a round badge with a dashed ring.
function areaSvg(fill: string, leafColor: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
  <circle cx="16" cy="16" r="14.5" fill="${fill}" fill-opacity="0.35" stroke="${INK}" stroke-width="2" stroke-dasharray="4 3"/>
  <circle cx="16" cy="16" r="10" fill="${fill}" stroke="${INK}" stroke-width="2.5"/>
  <g transform="translate(16 16) scale(0.62) translate(-16 -17)">${leaf(leafColor)}</g>
</svg>`;
}

const cache = new Map<string, L.DivIcon>();

/**
 * Map icon for a plant: pin for exact, round badge for approximate; grey when
 * uncertain, black with a green leaf when its details are open.
 */
export function plantIcon({
  uncertain,
  approximate,
  selected = false,
}: {
  uncertain: boolean;
  approximate: boolean;
  selected?: boolean;
}): L.DivIcon {
  const key = `${uncertain}-${approximate}-${selected}`;
  let icon = cache.get(key);
  if (!icon) {
    const fill = selected ? INK : uncertain ? GREY : GREEN;
    const leafColor = selected ? GREEN : INK;
    icon = approximate
      ? L.divIcon({
          html: areaSvg(fill, leafColor),
          className: "plant-pin plant-pin--approximate",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -14],
        })
      : L.divIcon({
          html: pinSvg(fill, leafColor),
          className: "plant-pin",
          iconSize: [32, 40],
          iconAnchor: [16, 39],
          popupAnchor: [0, -34],
        });
    cache.set(key, icon);
  }
  return icon;
}
