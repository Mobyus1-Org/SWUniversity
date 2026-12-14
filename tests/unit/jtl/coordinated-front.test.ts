import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, XWING } = F;

// JTL_253 Coordinated Front and its IC27_193 reprint:
// "You may give a ground unit +2/+2 for this phase. You may give a space unit +2/+2 for this phase."
for (const [label, FRONT] of [["JTL_253", Cards.events.jtl.coordinatedFront], ["IC27_193", Cards.events.ic27.coordinatedFront]] as const) {
  const setup = () => load(board().WithCardInHandForPlayer(1, FRONT)
    .WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(1, XWING).Build());

  describe(`${label} Coordinated Front`, () => {
    it("gives +2/+2 to a chosen ground unit AND a chosen space unit", async () => {
      const g = setup();
      await F.playFromHand(g);
      await g.chooseYesAsync(1);
      await F.pick(g, [g.state.player1.groundArena[0].playId]);
      await g.chooseYesAsync(1);
      await F.pick(g, [g.state.player1.spaceArena[0].playId]);
      expect(F.power(g.state.player1.groundArena[0])).toBe(5);
      expect(F.hp(g.state.player1.groundArena[0])).toBe(5);
      expect(F.power(g.state.player1.spaceArena[0])).toBe(4);
      expect(F.hp(g.state.player1.spaceArena[0])).toBe(4);
    });

    it("declining the ground half still offers the space half", async () => {
      const g = setup();
      await F.playFromHand(g);
      await g.chooseNoAsync(1);
      await g.chooseYesAsync(1);
      await F.pick(g, [g.state.player1.spaceArena[0].playId]);
      expect(F.power(g.state.player1.groundArena[0])).toBe(3); // untouched
      expect(F.power(g.state.player1.spaceArena[0])).toBe(4);
    });

    it("may target enemy units, and with no space units only the ground half is offered", async () => {
      const g = load(board().WithCardInHandForPlayer(1, FRONT).WithGroundUnitForPlayer(2, MARINE).Build());
      await F.playFromHand(g);
      await g.chooseYesAsync(1);
      await F.pick(g, [g.state.player2.groundArena[0].playId]);
      expect(F.power(g.state.player2.groundArena[0])).toBe(5);
      expect(F.prompt(g)).toBeNull();
    });
  });
}
