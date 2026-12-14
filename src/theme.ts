import {
  cloneContextWithTheme,
  hexToRgb,
  type Surface,
  type Theme,
} from "@flyingrobots/bijou";
import { createNodeContext } from "@flyingrobots/bijou-node";

// Retain the Pilot 4 chart colors. Warm neutrals and coral come from
// Theme Book's editorial Poline ramp seeded with #ead3b4 and #f88fa1.
export const palette = {
  paper: "#16130f",
  ivory: "#eadfc9",
  selected: "#20383b",
  green: "#5be09b",
  teal: "#48cab7",
  amber: "#fab565",
  blue: "#86caff",
  purple: "#c1a4ff",
  muted: "#9d9dab",
  coral: "#f97f96",
};
const {
  paper,
  ivory,
  selected,
  green,
  teal,
  amber,
  blue,
  purple,
  muted,
  coral,
} = palette;
const ink = (hex: string) => ({ hex });
const base = { hex: ivory, bg: paper };
const theme: Theme = {
  name: "After Hours",
  semantic: {
    primary: ink(ivory),
    accent: ink(teal),
    info: ink(blue),
    warning: ink(amber),
    success: ink(green),
    error: ink(coral),
    muted: ink(muted),
  },
  status: {
    active: ink(teal),
    pending: ink(coral),
    info: ink(blue),
    warning: ink(amber),
    success: ink(green),
    error: ink(coral),
    muted: ink(muted),
  },
  border: {
    primary: ink(muted),
    secondary: ink(muted),
    success: ink(green),
    warning: ink(amber),
    error: ink(coral),
    muted: ink(muted),
  },
  ui: {
    cursor: ink(teal),
    focusGutter: ink(muted),
    scrollThumb: ink(teal),
    scrollTrack: ink(muted),
    sectionHeader: ink(teal),
    logo: ink(teal),
    tableHeader: ink(muted),
    trackEmpty: ink(muted),
  },
  surface: {
    primary: base,
    secondary: base,
    elevated: { hex: ivory, bg: selected },
    overlay: base,
    muted: { hex: muted, bg: paper },
  },
  gradient: {
    brand: [
      { pos: 0, color: hexToRgb(teal) },
      { pos: 1, color: hexToRgb(purple) },
    ],
    progress: [
      { pos: 0, color: hexToRgb(teal) },
      { pos: 1, color: hexToRgb(green) },
    ],
  },
};
export const context = cloneContextWithTheme(createNodeContext(), theme);
export const rgb = (hex: string) => hexToRgb(hex).join(";");

// Some Bijou overlays leave their colors up to the terminal.
export function finishSurface(surface: Surface, help = false) {
  for (let y = 0; y < surface.height; y++) {
    const fallback =
      help && y === 0 ? teal : help && y === surface.height - 1 ? muted : ivory;
    for (let x = 0; x < surface.width; x++) {
      const cell = surface.get(x, y);
      if (cell.bg === undefined || cell.fg === undefined) {
        surface.set(x, y, {
          ...cell,
          empty: false,
          fg: cell.fg ?? fallback,
          bg: cell.bg ?? paper,
        });
      }
    }
  }
}
