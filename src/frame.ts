import { parseAnsiToSurface } from "@flyingrobots/bijou";
import {
  createKeyMap,
  type CreateFramedAppOptions,
} from "@flyingrobots/bijou-tui";
import { createNodeContext } from "@flyingrobots/bijou-node";
import { initial, navigate, viewport } from "./preview";

const start = { ...initial, color: process.env.NO_COLOR === undefined };
type Action = { type: "replay"; key: string };
const keys = createKeyMap<Action>();
for (const [key, label, alias] of [
  ["up", "Previous task", "k"],
  ["down", "Next task", "j"],
  ["j", "Next task"],
  ["k", "Previous task"],
  ["left", "Previous commit"],
  ["right", "Next commit"],
  ["[", "Earlier frame"],
  ["]", "Later frame"],
  ["enter", "Toggle details", "\r"],
  ["escape", "Close details"],
  ["pageup", "Page up"],
  ["pagedown", "Page down"],
  ["w", "CI wait"],
  ["m", "Missing evidence"],
  ["d", "Decision"],
  ["f", "Finish replay"],
  ["1", "Overview"],
  ["2", "Plan"],
  ["3", "Tasks"],
  ["4", "Execution"],
  ["5", "Timeline"],
  ["6", "Evidence"],
])
  keys.bind(key, label, { type: "replay", key: alias ?? key });

export const workspace: CreateFramedAppOptions<typeof start, Action> = {
  ctx: createNodeContext(),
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
        if (msg.key === "escape")
          return [
            { ...s, expanded: false, scroll: s.expanded ? 0 : s.scroll },
            [],
          ];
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

export function replayApp() {
  const app = createFramedApp(workspace);
  const update: typeof app.update = (msg, model) => {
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
    if (
      "type" in msg &&
      msg.type === "key" &&
      (msg.key === "pageup" || msg.key === "pagedown") &&
      activeFrameLayer(model).kind === "workspace"
    ) {
      const s = model.pageModels.replay;
      const scroll = viewport(
        s,
        model.columns - 1,
        model.rows - 2,
        s.color,
        true,
      ).scroll;
      if (scroll !== s.scroll)
        model = {
          ...model,
          pageModels: { ...model.pageModels, replay: { ...s, scroll } },
        };
    }
    return app.update(msg, model);
  };
  return {
    init: app.init,
    view: app.view,
    update,
    routeRuntimeIssue: app.routeRuntimeIssue,
  };
}
