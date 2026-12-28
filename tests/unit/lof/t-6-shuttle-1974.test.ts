import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);


const C = Cards.units.lof.t6Shuttle1974; // 3/4 Space

// LOF_047 T-6 Shuttle 1974: "When this unit is attacked: You may give an Experience token to this unit."
describe("LOF_047 T-6 Shuttle 1974", () => {
  const setup = () => F.load(F.board().WithSpaceUnitForPlayer(1, Cards.units.sor.cartelSpacer).WithSpaceUnitForPlayer(2, C));

  it("may give itself an Experience token before damage", async () => {
    const g = setup();
    await F.attack(g, 1, me(g).spaceArena[0].playId, me(g, 2).spaceArena[0].playId);
    await F.yes(g, 2);
    expect(F.upgradeIds(me(g, 2).spaceArena[0])).toContain(Cards.upgrades.token.experience);
  });

  it("may be declined", async () => {
    const g = setup();
    await F.attack(g, 1, me(g).spaceArena[0].playId, me(g, 2).spaceArena[0].playId);
    await F.decline(g, 2);
    expect(F.upgradeIds(me(g, 2).spaceArena[0])).not.toContain(Cards.upgrades.token.experience);
  });

  it("is not offered when it attacks", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithSpaceUnitForPlayer(2, Cards.units.sor.cartelSpacer));
    await F.attack(g, 1, me(g).spaceArena[0].playId, me(g, 2).spaceArena[0].playId);
    expect(F.prompt(g)?.type).not.toBe("Option");
  });
});
