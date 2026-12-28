import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;


const C = Cards.units.sec.regulationsBureaucrat;
const ready = (g: G, p: 1 | 2) => me(g, p).resources.filter(r => r.ready).length;

// SEC_216 Regulations Bureaucrat: "Action [Exhaust]: Exhaust a resource."
describe("SEC_216 Regulations Bureaucrat", () => {
  it("exhausts one of the opponent's resources, and the unit exhausts as the cost", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: units(g)[0].playId });
    await g.chooseOptionAsync(1, "2");
    expect(ready(g, 2)).toBe(13);
    expect(ready(g, 1)).toBe(14);
    expect(units(g)[0].ready).toBe(false);
  });

  it("may exhaust one of your own", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: units(g)[0].playId });
    await g.chooseOptionAsync(1, "1");
    expect(ready(g, 1)).toBe(13);
    expect(ready(g, 2)).toBe(14);
  });

  it("is not available when no resource is ready", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    for (const p of [1, 2] as const) me(g, p).resources.forEach(r => { r.ready = false; });
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: units(g)[0].playId });
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    expect(units(g)[0].ready).toBe(true);
  });
});
