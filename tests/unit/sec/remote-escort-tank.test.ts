import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { SetGame } from "@/server/engine/core-functions";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.sec.remoteEscortTank;

describe("SEC_255 Remote Escort Tank", () => {
  it("When Played: gives a unit Sentinel for this phase, and has Plot", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId);
    SetGame({ currentGameState: g.state, gameLog: [] } as never);
    expect(HasSentinel(MARINE, units(g)[0].playId, 1)).toBe(true);
    expect(HasPlot(C)).toBe(true);
  });
});
