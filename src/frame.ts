import { parseAnsiToSurface } from "@flyingrobots/bijou";
import {
  createKeyMap,
  type CreateFramedAppOptions,
} from "@flyingrobots/bijou-tui";
import { context, finishSurface } from "./theme";
import { initial, navigate, viewport, views } from "./preview";

const start = { ...initial, color: process.env.NO_COLOR === undefined };
type Action = { type: "replay"; key: string };
const keys = createKeyMap<Action>();
const actions = [
  ["up", "Previous task", "k"],
  ["down", "Next task", "j"],
  ["j", "Next task"],
  ["k", "Previous task"],
  ["left", "Previous commit"],
  ["right", "Next commit"],
  ["[", "Earlier frame"],
  ["]", "Later frame"],
  ["enter", "Toggle evidence", "\r"],
  ["escape", "Back from evidence"],
  ["pageup", "Page up"],
  ["pagedown", "Page down"],
  ["w", "CI wait"],
  ["m", "Missing evidence"],
  ["d", "Decision"],
  ["f", "Finish replay"],
  ...views.map((label, i) => [String(i + 1), label]),
];
for (const [key, label, alias] of actions)
  keys.bind(key, label, { type: "replay", key: alias ?? key });

export const workspace: CreateFramedAppOptions<typeof start, Action> = {
  ctx: context,
  title: "Baton",
  keyPriority: "page-first",
  enableCommandPalette: true,
  helpLineSource: ({ model }) =>
    model.columns < 70
      ? "? Help  F2 Settings  N Alerts  q Quit"
      : "? Help  F2 Settings  N Alerts  q Quit  ↑↓ Task  ←→ Commit  [ ] Time  Enter Details",
  settings: ({ pageModel }) => ({
    sections: [
      {
        id: "display",
        title: "Session display",
        rows: [
          {
            id: "color",
            label: "Replay colors",
            kind: "toggle",
            checked: pageModel.color,
            action: { type: "replay", key: "color" },
            feedback: { message: "Replay colors changed for this session" },
          },
        ],
      },
    ],
  }),
  pages: [
    {
      id: "replay",
      title: "Replay",
      keyMap: keys,
      init: () => [start, []],
      update(msg, s) {
        if (msg.type !== "replay") return [s, []];
        if (msg.key === "color") return [{ ...s, color: !s.color }, []];
        return [{ ...s, ...navigate(s, msg.key) }, []];
      },
      layout: (s) => ({
        kind: "pane",
        paneId: "history",
        render: (w, h) =>
          parseAnsiToSurface(viewport(s, w, h, s.color, true).text, w, h),
      }),
    },
  ],
};

import {
  activeFrameLayer,
  createFramedApp,
  wrapPageMsg,
} from "@flyingrobots/bijou-tui";

const helpLines = [
  "F2          Session settings",
  "Shift+N     Notifications",
  "Ctrl+P      Command palette",
  "q           Quit",
  ...actions.map(([key, label]) => key.padEnd(12) + label),
];
function helpOffset(model: object) {
  return "helpScrollY" in model && typeof model.helpScrollY === "number"
    ? model.helpScrollY
    : 0;
}
export function replayApp() {
  const app = createFramedApp(workspace);
  const update: typeof app.update = (msg, model) => {
    if (
      "type" in msg &&
      (msg.type === "key" || msg.type === "mouse") &&
      model.helpOpen &&
      !model.settingsOpen &&
      !model.notificationCenterOpen &&
      !model.commandPalette &&
      !model.quitConfirmOpen
    ) {
      const page = Math.max(1, model.rows - 2);
      const last = Math.max(0, helpLines.length - page);
      const steps: Record<string, number> = {
        "scroll-down": 1,
        "scroll-up": -1,
        down: 1,
        j: 1,
        up: -1,
        k: -1,
        pageup: -page,
        pagedown: page,
        u: -page,
        d: page,
        g: -last,
        G: last,
      };
      const delta = steps[msg.type === "key" ? msg.key : msg.action];
      if (typeof delta === "number") {
        const helpScrollY = Math.max(
          0,
          Math.min(last, Math.min(last, helpOffset(model)) + delta),
        );
        return [{ ...model, helpScrollY }, []];
      }
    }
    if (
      "type" in msg &&
      msg.type === "key" &&
      msg.key === "escape" &&
      activeFrameLayer(model).kind === "workspace"
    )
      return app.update(
        wrapPageMsg("replay", { type: "replay", key: "escape" } as Action),
        model,
      );

    if ("type" in msg && activeFrameLayer(model).kind === "workspace") {
      if (
        msg.type === "mouse" &&
        msg.action === "press" &&
        msg.button === "left"
      ) {
        // Read the rendered row so frame gutters and compact tabs share hit targets.
        const surface = app.view(model);
        if ("cells" in surface && msg.row >= 0 && msg.row < surface.height) {
          const line = Array.from(
            { length: surface.width },
            (_, x) => surface.get(x, msg.row).char,
          ).join("");
          const active = model.pageModels.replay.view;
          if (line.includes("[" + active + " " + views[active - 1] + "]")) {
            for (const match of Array.from(
              line.matchAll(/\[?([1-7])(?: [A-Za-z]+)?\]?/g),
            ).slice(0, views.length)) {
              if (
                msg.col >= match.index &&
                msg.col < match.index + match[0].length
              )
                return app.update(
                  wrapPageMsg("replay", {
                    type: "replay",
                    key: match[1],
                  } as Action),
                  model,
                );
            }
          }
        }
      }
      const direction =
        msg.type === "mouse" ? msg.action : msg.type === "key" ? msg.key : "";
      if (
        ["scroll-up", "scroll-down", "pageup", "pagedown"].includes(direction)
      ) {
        const s = model.pageModels.replay;
        const { scroll, last, room } = viewport(
          s,
          model.columns, // The single pane receives the full width, including its rail.
          model.rows - 2,
          s.color,
          true,
        );
        const delta =
          (direction.endsWith("down") ? 1 : -1) *
          (msg.type === "mouse" ? 1 : room);
        const replay = {
          ...s,
          scroll: Math.max(0, Math.min(last, scroll + delta)),
        };
        return [{ ...model, pageModels: { ...model.pageModels, replay } }, []];
      }
    }
    return app.update(msg, model);
  };
  return {
    init: app.init,
    view(model: Parameters<typeof app.view>[0]) {
      if (
        !model.helpOpen ||
        model.settingsOpen ||
        model.notificationCenterOpen ||
        model.commandPalette ||
        model.quitConfirmOpen
      ) {
        const view = app.view(model);
        if (
          "cells" in view &&
          model.pageModels.replay.color &&
          (model.settingsOpen ||
            model.notificationCenterOpen ||
            model.commandPalette ||
            model.quitConfirmOpen)
        )
          finishSurface(view);
        return view;
      }
      const lines = helpLines;
      const room = Math.max(1, model.rows - 2);
      const from = Math.min(
        helpOffset(model),
        Math.max(0, lines.length - room),
      );
      const help = parseAnsiToSurface(
        [
          "Baton · Replay keys",
          ...lines.slice(from, from + room),
          "↑↓ Scroll   ? / Escape Back",
        ].join("\n"),
        model.columns,
        model.rows,
      );
      if (model.pageModels.replay.color) finishSurface(help, true);
      return help;
    },
    update,
    routeRuntimeIssue: app.routeRuntimeIssue,
  };
}
