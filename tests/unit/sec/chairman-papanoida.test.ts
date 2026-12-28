import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.sec.chairmanPapanoida;
import { DrawCardsForPlayer } from "@/server/engine/core-functions";

describe("SEC_159 Chairman Papanoida", () => {
  it("may disclose to create a Spy when any player draws", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInDeckForPlayer(2, MARINE));
    DrawCardsForPlayer(g.state, [], 2, 1);
    await g.dispatchAsync(1, "pass-action", {});
    await F.yes(g, 1);
    await g.revealFromHandAsync(1, [0]);
    await g.revealFromHandAsync(1, [1]);
    expect(g.state.player1.groundArena).toHaveLength(2);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInHandForPlayer(1, Cards.units.sor.explosivesArtist).WithCardInDeckForPlayer(2, MARINE));
    DrawCardsForPlayer(g.state, [], 2, 1);
    await g.dispatchAsync(1, "pass-action", {});
    await F.decline(g);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
});
