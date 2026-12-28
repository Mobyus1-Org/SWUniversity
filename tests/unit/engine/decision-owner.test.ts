import { describe, expect, it } from "vitest";
import { board, load } from "../priority-fixtures";
import { Cards } from "../../card-helpers";

const owner = (g: ReturnType<typeof load>) => g.lastDispatchResponse?.resolutionNeeded?.player;

describe("who owns an open prompt", () => {
  it("Avenger's defeat belongs to the opponent", async () => {
    const g = load(board()
      .WithCardInHandForPlayer(1, Cards.units.sor.avenger)
      .WithGroundUnitForPlayer(2, Cards.units.sor.battlefieldMarine));
    await g.playCardFromHandAsync(1, 0);
    expect(owner(g)).toBe(2);
  });

  it("Vanquish's target belongs to the caster", async () => {
    const g = load(board()
      .WithCardInHandForPlayer(1, Cards.events.sor.vanquish)
      .WithGroundUnitForPlayer(2, Cards.units.sor.battlefieldMarine));
    await g.playCardFromHandAsync(1, 0);
    expect(owner(g)).toBe(1);
  });

  it("an attack target belongs to the attacker's controller", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sor.battlefieldMarine));
    await g.attackWithGroundUnitAsync(1, 0);
    expect(owner(g)).toBe(1);
  });
});
