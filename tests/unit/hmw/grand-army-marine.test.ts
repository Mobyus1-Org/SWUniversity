import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, GUNGAN, SHIELD } = F;

// HMW_072 Grand Army Marine — "When Played: Give a Shield token to a friendly Gungan unit."
const setup = () => load(board(Cards.leaders.sor.hanSolo)
  .WithGroundUnitForPlayer(1, GUNGAN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, GUNGAN)
  .WithCardInHandForPlayer(1, GUNGAN).Build());

describe("HMW_072 Grand Army Marine — When Played", () => {
  it("offers only friendly Gungan units (itself included), not other traits or enemy Gungans", async () => {
    const g = setup();
    await F.playFromHand(g);
    const r = F.prompt(g) as { type: string; fromPlayIds: string[] };
    expect(r.type).toBe("Target");
    const mine = g.state.player1.groundArena;
    const gungans = mine.filter(u => u.cardId === GUNGAN).map(u => u.playId).sort();
    expect([...r.fromPlayIds].sort()).toEqual(gungans);
    expect(gungans).toHaveLength(2); // the one already out + the one just played
  });

  it("gives the chosen Gungan a Shield token", async () => {
    const g = setup();
    await F.playFromHand(g);
    const target = g.state.player1.groundArena[0];
    await F.pick(g, [target.playId]);
    expect(F.count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
    expect(F.count(g.state.player1.groundArena[1], SHIELD)).toBe(0); // the MARINE
  });

  it("can shield itself", async () => {
    const g = setup();
    await F.playFromHand(g);
    const self = g.state.player1.groundArena[g.state.player1.groundArena.length - 1];
    expect(self.cardId).toBe(GUNGAN);
    await F.pick(g, [self.playId]);
    expect(F.count(g.state.player1.groundArena[g.state.player1.groundArena.length - 1], SHIELD)).toBe(1);
  });
});
