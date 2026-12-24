import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { SetGame } from "@/server/engine/core-functions";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const DELEGATE = Cards.units.sec.tradeFederationDelegates; // 3/4 Ground, Republic Official
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const offered = (g: G) => F.prompt(g)?.fromPlayIds ?? [];
const C = Cards.units.law.bodhiRook;

describe("LAW_104 Bodhi Rook", () => {
  const setup = () => F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
    .WithGroundUnitForPlayer(1, DELEGATE));

  it("On Attack: may give a friendly Rebel unit Sentinel", async () => {
    const g = setup();
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.yes(g, 1);
    expect(offered(g).sort()).toEqual([units(g)[0].playId, units(g)[1].playId].sort());
    await F.pick(g, 1, units(g)[1].playId);
    SetGame({ currentGameState: g.state, gameLog: [] } as never);
    expect(HasSentinel(MARINE, units(g)[1].playId, 1)).toBe(true);
    expect(g.state.player2.base.damage).toBe(2);
  });

  it("may be declined", async () => {
    const g = setup();
    await F.attack(g, 1, units(g)[0].playId, "base");
    await F.decline(g);
    expect(g.state.player2.base.damage).toBe(2);
  });
});
