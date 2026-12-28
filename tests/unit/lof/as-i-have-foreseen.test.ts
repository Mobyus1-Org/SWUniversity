import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.lof.asIHaveForeseen;

describe("LOF_188 As I Have Foreseen", () => {
  it("may use the Force to play the top card for 4 less", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, CSF));
    F.setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    expect(F.ids(g.state.player1.groundArena)).toEqual([CSF]);
    expect(g.state.player1.supplemental.forceToken).toBe(false);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, CSF));
    F.setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player1.deck).toHaveLength(1);
  });
});
