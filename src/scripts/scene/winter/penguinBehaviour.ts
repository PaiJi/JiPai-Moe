import { BehaviourTree, State } from "mistreevous";

export type Role = "skipper" | "kowalski" | "rico" | "private";
export type Activity = "patrol" | "sneak" | "survey" | "build" | "slide" | "fish" | "chase" | "hide";

const preferences: Record<Role, [Activity, number][]> = {
  skipper: [["patrol", 1], ["sneak", 1]],
  kowalski: [["survey", 1]],
  rico: [["build", 2], ["fish", 1], ["slide", 1]],
  private: [["chase", 1], ["hide", 1], ["slide", 1]],
};

interface Behaviour {
  role: Role;
  previous?: Activity;
  available: (activity: Activity) => boolean;
  interrupted: () => boolean;
  perform: (activity: Activity) => Generator<void>;
  stumble: () => Generator<void>;
  retreat: () => Generator<void>;
}

// 出井后再读取场景，避免排队时雪球或雪人已被访客移走。
export function* runBehaviour(agent: Behaviour) {
  const possible = preferences[agent.role].filter(([name]) => agent.available(name));
  const fresh = possible.filter(([name]) => name !== agent.previous);
  const choices = fresh.length ? fresh : possible;
  if (!choices.length) return yield* agent.retreat();

  // 每个叶节点只启动一次动作。动作结束或被打断时，才需要再走一步行为树。
  let motion: Generator<void> | undefined;
  let interruptible = false;
  function action(start: () => Generator<void>, canInterrupt = false) {
    let started = false;
    return () => {
      if (started) return State.SUCCEEDED;
      started = true;
      interruptible = canInterrupt;
      motion = start();
      return State.RUNNING;
    };
  }

  const tree = new BehaviourTree({
    type: "root",
    child: {
      type: "sequence",
      children: [
        {
          type: "selector",
          children: [
            {
              type: "lotto",
              until: { call: "interrupted" },
              weights: choices.map(([, weight]) => weight),
              children: choices.map(([name]) => ({ type: "action", call: name })),
            },
            { type: "action", call: "stumble" },
          ],
        },
        { type: "action", call: "retreat" },
      ],
    },
  }, {
    ...Object.fromEntries(choices.map(([name]) => [name, action(() => agent.perform(name), true)])),
    interrupted: agent.interrupted,
    stumble: action(agent.stumble),
    retreat: action(agent.retreat),
  });

  tree.step();
  while (tree.isRunning()) {
    if (motion && !motion.next().done) {
      yield;
      if (!interruptible || !agent.interrupted()) continue;
      motion.return(undefined);
    }
    motion = undefined;
    tree.step();
  }
}

export function isNightWatchActivity(activity: Activity, isHoliday: boolean): boolean {
  if (activity === "patrol" || activity === "sneak" || activity === "survey" || activity === "hide") {
    return true;
  }
  return isHoliday && (activity === "chase" || activity === "fish");
}
