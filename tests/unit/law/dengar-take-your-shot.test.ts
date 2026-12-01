import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, MARINE, CSF } = F;

// LAW_053 Dengar — Take Your Shot: 4/3 Ground, cost 3. "When a unit with the highest cost among enemy
// units is defeated: Create a Credit token. Use this ability only once each round."
const DENGAR = Cards.units.law.dengarTakeYourShot;
const VANQUISH = Cards.events.sor.vanquish;
const credits = (g: ReturnType<typeof load>) => g.state.player1.supplemental.creditTokens ?? 0;

function game(...enemies: string[]) {
  let b = board().WithGroundUnitForPlayer(1, DENGAR).WithCardInHandForPlayer(1, VANQUISH).WithCardInHandForPlayer(1, VANQUISH);
  for (const e of enemies) b = b.WithGroundUnitForPlayer(2, e);
  return load(b.Build());
}
const kill = async (g: ReturnType<typeof load>, enemyIdx: number) => {
  await playFromHand(g, 0);
  await pick(g, [g.state.player2.groundArena[enemyIdx].playId]);
};

describe("LAW_053 Dengar (Take Your Shot)", () => {
  it("defeating the HIGHEST-cost enemy unit creates a Credit token", async () => {
    const g = game(MARINE, CSF);
    await kill(g, 1); // CSF costs 4, Marine 2
    expect(credits(g)).toBe(1);
  });

  it("control: defeating a lower-cost enemy unit while a pricier one remains gives nothing", async () => {
    const g = game(MARINE, CSF);
    await kill(g, 0);
    expect(credits(g)).toBe(0);
  });

  it("a TIE for highest cost counts", async () => {
    const g = game(CSF, CSF);
    await kill(g, 0);
    expect(credits(g)).toBe(1);
  });

  it("the only enemy unit is trivially the highest", async () => {
    const g = game(MARINE);
    await kill(g, 0);
    expect(credits(g)).toBe(1);
  });

  it("only ONCE each round: a second qualifying defeat creates no second Credit", async () => {
    const g = game(CSF, CSF);
    await kill(g, 0);
    await g.dispatchAsync(2, "pass-action", {});
    await kill(g, 0);
    expect(credits(g)).toBe(1);
  });

  it("control: one of YOUR OWN units being defeated does not count (enemy units only)", async () => {
    const g = game(CSF);
    g.state.player1.groundArena.push({ ...g.state.player1.groundArena[0], playId: "mine2", cardId: MARINE } as never);
    await playFromHand(g, 0);
    await pick(g, ["mine2"]);
    expect(credits(g)).toBe(0);
  });
});
