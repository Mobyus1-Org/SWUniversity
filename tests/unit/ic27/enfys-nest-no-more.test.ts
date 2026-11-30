import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, CSF } = F;
const ENFYS = Cards.units.ic27.enfysNest;
const BROOD = Cards.units.hmw.ewokBrigade; // 2/4, cost 2, no abilities

// IC27_086 Enfys Nest — No More!: Command, cost 5, 4/6 Ground, unique.
//   "Ambush"
//   "While attacking a unit that costs 3 or less, this unit gets +2/+0 and gains Overwhelm."
const inPlay = (extra: string) =>
  load(board().WithGroundUnitForPlayer(1, ENFYS).WithGroundUnitForPlayer(2, extra).Build());

describe("IC27_086 Enfys Nest", () => {
  it("Ambush: playing her offers the attack", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ENFYS).WithGroundUnitForPlayer(2, BROOD).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
  });

  it("vs a unit costing 3 or less: +2/+0 (6 damage) and Overwhelm (excess to the base)", async () => {
    const g = inPlay(BROOD); // 4 HP
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);       // 6 ≥ 4 HP: defeated
    expect(g.state.player2.base.damage).toBe(10 + 2);          // 6 − 4 = 2 excess
  });

  it("vs a unit costing MORE than 3: plain 4 power, no Overwhelm", async () => {
    const g = inPlay(CSF); // cost 4, 7 HP
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(4);
    expect(g.state.player2.base.damage).toBe(10);
  });

  it("vs a unit costing MORE than 3 that she kills: still no excess", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, ENFYS).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].damage = 5; // 2 HP left, cost 4
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.base.damage).toBe(10);
  });

  it("attacking a BASE: no bonus", async () => {
    const g = inPlay(BROOD);
    await F.attackBase(g, 0);
    expect(g.state.player2.base.damage).toBe(10 + 4);
  });

  it("the bonus is only for her own attack (control: another unit attacking a cheap unit)", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, ENFYS).WithGroundUnitForPlayer(1, F.MARINE).WithGroundUnitForPlayer(2, BROOD).Build());
    const idx = g.state.player1.groundArena.findIndex(u => u.cardId === F.MARINE);
    await F.attackUnit(g, idx, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(3); // Marine's own 3, no +2
  });
});
