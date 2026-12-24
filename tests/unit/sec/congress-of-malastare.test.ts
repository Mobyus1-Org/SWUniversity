import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_064 Congress of Malastare", () => {
  it("discounts only the first upgrade each phase", async () => {
    const spent = async (congress: boolean) => {
      let b = board().WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, "SOR_054").WithCardInHandForPlayer(1, "SOR_054");
      if (congress) b = b.WithGroundUnitForPlayer(1, Cards.units.sec.congressOfMalastare);
      const g = load(b);
      const used = () => g.state.player1.resources.filter(r => !r.ready).length;
      await g.playCardFromHandAsync(1, 0);
      await pick(g, 1, g.state.player1.groundArena[0].playId);
      const first = used();
      await g.dispatchAsync(2, "pass-action", {});
      await g.playCardFromHandAsync(1, 0);
      await pick(g, 1, g.state.player1.groundArena[0].playId);
      return [first, used() - first];
    };
    const [base1] = await spent(false);
    expect(await spent(true)).toEqual([base1 - 1, base1]);
  });
  it("discounts a first upgrade played as a Pilot, and that uses the discount up", async () => {
    const spent = async (congress: boolean) => {
      let b = board().WithSpaceUnitForPlayer(1, "SOR_237").WithGroundUnitForPlayer(1, Cards.units.sor.battlefieldMarine)
        .WithCardInHandForPlayer(1, "JTL_057").WithCardInHandForPlayer(1, "SOR_054");
      if (congress) b = b.WithGroundUnitForPlayer(1, Cards.units.sec.congressOfMalastare);
      const g = load(b);
      const used = () => g.state.player1.resources.filter(r => !r.ready).length;
      await g.playCardFromHandAsync(1, 0);
      await g.chooseOptionAsync(1, "Play as Pilot");
      await pick(g, 1, g.state.player1.spaceArena[0].playId);
      if (prompt(g)) await g.chooseOptionAsync(1, "No");
      const pilot = used();
      await g.dispatchAsync(2, "pass-action", {});
      await g.playCardFromHandAsync(1, 0);
      await pick(g, 1, g.state.player1.groundArena[0].playId);
      return [pilot, used() - pilot];
    };
    const [pilot, saber] = await spent(false);
    expect(await spent(true)).toEqual([pilot - 1, saber]);
  });
});
