import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, ids, chooseNothing } from "../priority-fixtures";

describe("LOF_240 Flight of the Inquisitor", () => {
  const FORCE = Cards.units.lof.kiAdiMundi, SABER = "SOR_054";
  const build = () => load(board().WithCardInDiscardForPlayer(1, FORCE).WithCardInDiscardForPlayer(1, FORCE).WithCardInDiscardForPlayer(1, SABER).WithCardInHandForPlayer(1, Cards.events.lof.flightOfTheInquisitor));
  it("returns one Force unit and one Lightsaber upgrade, not two units", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    const [a, b, s] = g.state.player1.discard.filter(c => c.cardId !== "LOF_240").map(c => c.playId);
    await pick(g, 1, a, b);
    expect(g.state.player1.hand).toHaveLength(0);
    await pick(g, 1, a, s);
    expect(ids(g.state.player1.hand).sort()).toEqual([FORCE, SABER].sort());
  });
  it("may return nothing", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1);
    expect(g.state.player1.hand).toHaveLength(0);
  });
  it("may choose nothing when offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, "LOF_240").WithCardInDiscardForPlayer(1, "LOF_146"));
    await g.playCardFromHandAsync(1, 0);
    await chooseNothing(g);
    expect(g.state.player1.hand).toHaveLength(0);
  });
});
