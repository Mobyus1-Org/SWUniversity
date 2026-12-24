import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { SetGame } from "@/server/engine/core-functions";
import * as F from "../priority-fixtures";

const XWING = Cards.units.token.xWing; // 2/2 Space Vehicle token
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const ships = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const C = Cards.units.ts26.sundariGauntlet;

describe("TS26_24 Sundari Gauntlet", () => {
  it("has Sentinel and On Defense deals 1 damage to its controller's base", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithSpaceUnitForPlayer(1, C).WithSpaceUnitForPlayer(2, XWING));
    SetGame({ currentGameState: g.state, gameLog: [] } as never);
    expect(HasSentinel(C, ships(g)[0].playId, 1)).toBe(true);
    await F.attack(g, 2, ships(g, 2)[0].playId, ships(g)[0].playId);
    expect(g.state.player1.base.damage).toBe(1);
  });
});
