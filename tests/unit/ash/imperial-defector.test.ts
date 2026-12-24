import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const hand = (g: G, p: 1 | 2 = 1) => me(g, p).hand;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.ash.imperialDefector;

describe("ASH_250 Imperial Defector", () => {
  it("When Played: looks at the opponent's hand", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, CSF));
    await play(g);
    expect(F.prompt(g)?.type).toBe("ViewCards");
    await g.chooseOptionAsync(1, "OK");
    expect(hand(g, 2)).toHaveLength(1);
  });

  it("with an empty enemy hand there is nothing to show", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
    expect(units(g)).toHaveLength(1);
  });
});
