import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, SHIELD } = F;
const ROSE = Cards.units.ic27.roseTicoInTheFight;
const RESISTANCE = Cards.units.ic27.finnStandAndFight; // Resistance, 4/5

// IC27_040 Rose Tico — In the Fight: Vigilance/Heroism, cost 6, 6/6 Ground, Resistance, unique.
//   "Shielded / On Attack: You may give a Shield token to another Resistance unit."
type P = { fromPlayIds: string[] };
describe("IC27_040 Rose Tico", () => {
  it("Shielded: playing her gives her a Shield token", async () => {
    const g = load(board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, ROSE).Build());
    await F.playFromHand(g);
    const rose = g.state.player1.groundArena.find(u => u.cardId === ROSE)!;
    expect(F.count(rose, SHIELD)).toBe(1);
  });

  const inPlay = () => load(board().WithGroundUnitForPlayer(1, ROSE).WithGroundUnitForPlayer(1, RESISTANCE).WithGroundUnitForPlayer(1, MARINE).Build());

  it("On Attack: may give a Shield token to ANOTHER Resistance unit", async () => {
    const g = inPlay();
    await F.attackBase(g, 0);
    await g.chooseYesAsync(1);
    expect((F.prompt(g) as P).fromPlayIds).toEqual([g.state.player1.groundArena[1].playId]); // not Rose, not the Marine
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect(F.count(g.state.player1.groundArena[1], SHIELD)).toBe(1);
  });

  it("may be declined", async () => {
    const g = inPlay();
    await F.attackBase(g, 0);
    await g.chooseNoAsync(1);
    expect(F.count(g.state.player1.groundArena[1], SHIELD)).toBe(0);
  });

  it("no other Resistance unit: no offer", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, ROSE).WithGroundUnitForPlayer(1, MARINE).Build());
    await F.attackBase(g, 0);
    expect(F.prompt(g)).toBeNull();
  });
});
