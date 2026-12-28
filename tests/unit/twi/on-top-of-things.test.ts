import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.upgrades.twi.onTopOfThings;
const attackable = (g: ReturnType<typeof F.load>) => g.dispatchAsync(1, "initiate-attack", { playId: g.state.player1.groundArena[0].playId }).then(() => F.prompt(g)?.fromPlayIds ?? []);

describe("TWI_219 On Top of Things", () => {
  it("makes the attached unit unattackable this phase", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    await g.dispatchAsync(2, "pass-action", {});
    expect(await attackable(g)).toEqual([]);
  });
});
