import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.sec.theGalleon;

describe("SEC_141 The Galleon", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C)
    .WithCardInHandForPlayer(1, Cards.events.ibh.iWantProofNotLeads) // Aggression, Villainy
    .WithCardInHandForPlayer(1, Cards.events.ts26.urgentMission)); // Aggression, Heroism

  it("disclosing AggressionAggressionVillainy creates 3 Spy tokens", async () => {
    const g = setup();
    await play(g);
    await F.yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 1);
    expect(units(g).filter(u => u.cardId === Cards.units.token.spy)).toHaveLength(3);
  });

  it("may be declined", async () => {
    const g = setup();
    await play(g);
    await F.decline(g);
    expect(units(g)).toHaveLength(0);
  });
});
