import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LOF_243 Caretaker Matron", () => {
  it("draws if you played a Force card this phase", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.caretakerMatron).WithCardInHandForPlayer(1, Cards.units.lof.ezraBridger).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "use-ability", { cardId: Cards.units.lof.caretakerMatron, playId: g.state.player1.groundArena[0].playId });
    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
  });
  it("draws nothing otherwise", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.caretakerMatron).WithCardInDeckForPlayer(1, MARINE));
    await g.dispatchAsync(1, "use-ability", { cardId: Cards.units.lof.caretakerMatron, playId: g.state.player1.groundArena[0].playId });
    expect(g.state.player1.hand).toHaveLength(0);
  });
});
