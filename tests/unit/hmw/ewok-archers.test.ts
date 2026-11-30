import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const ARCHERS = Cards.units.hmw.ewokArchers;

// HMW_257 Ewok Archers — Heroism, cost 3, 2/5 Ground, Ewok. "While you control another unit that
// costs 3 or less, this unit gains Ambush."
const game = (...friendly: string[]) => {
  let b = board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, ARCHERS).WithGroundUnitForPlayer(2, MARINE);
  for (const f of friendly) b = b.WithGroundUnitForPlayer(1, f);
  return load(b.Build());
};

describe("HMW_257 Ewok Archers", () => {
  it("with another unit costing 3 or less (a Marine, cost 2), playing it offers the Ambush attack", async () => {
    const g = game(MARINE);
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
  });

  it("Ambush is real: the Archers attack the enemy Marine (2 damage)", async () => {
    const g = game(MARINE);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await g.chooseGroundUnitAsync(2, 0);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });

  it("with only units costing MORE than 3 (CSF, cost 4) there is no Ambush", async () => {
    const g = game(CSF);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("alone: no other unit, no Ambush", async () => {
    const g = game();
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("an ENEMY cheap unit does not count", () => {
    const g = load(board().WithGroundUnitForPlayer(1, ARCHERS).WithGroundUnitForPlayer(2, MARINE).Build());
    expect(HasAmbush(ARCHERS, g.state.player1.groundArena[0].playId, "Hand", 1)).toBe(false);
  });
});
