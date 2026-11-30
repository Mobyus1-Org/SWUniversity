import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const C3PO = Cards.units.hmw.c3poCaptivatingStoryteller;
const EWOK = Cards.units.hmw.adamantEwoks; // 3/2 Ewok

// HMW_255 C-3PO — Captivating Storyteller: Heroism, cost 2, 2/3 Ground, Rebel Droid.
//   "When Played: You may give an Ewok unit +2/+2 for this phase. You may give a Rebel unit +2/+2
//    for this phase." Two independent offers.
const game = () => load(board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, C3PO)
  .WithGroundUnitForPlayer(1, EWOK).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
type P = { fromPlayIds: string[] };
const ewok = (g: ReturnType<typeof game>) => g.state.player1.groundArena.find(u => u.cardId === EWOK)!;
const marine = (g: ReturnType<typeof game>) => g.state.player1.groundArena.find(u => u.cardId === MARINE)!;

describe("HMW_255 C-3PO", () => {
  it("both offers: +2/+2 to an Ewok and +2/+2 to a Rebel", async () => {
    const g = game();
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [ewok(g).playId]);
    await g.chooseYesAsync(1);
    await F.pick(g, [marine(g).playId]);
    expect(F.power(ewok(g))).toBe(5);
    expect(F.hp(ewok(g))).toBe(4);
    expect(F.power(marine(g))).toBe(5);
    expect(F.hp(marine(g))).toBe(5);
  });

  it("the Ewok offer lists only Ewoks; the Rebel offer lists only Rebels (C-3PO himself is one)", async () => {
    const g = game();
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect((F.prompt(g) as P).fromPlayIds).toEqual([ewok(g).playId]);
    await F.pick(g, [ewok(g).playId]);
    await g.chooseYesAsync(1);
    const rebels = (F.prompt(g) as P).fromPlayIds;
    expect(rebels).toContain(marine(g).playId);
    expect(rebels).toContain(g.state.player1.groundArena.find(u => u.cardId === C3PO)!.playId);
    expect(rebels).not.toContain(ewok(g).playId);
  });

  it("declining the Ewok offer still leaves the Rebel offer", async () => {
    const g = game();
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    await g.chooseYesAsync(1);
    await F.pick(g, [marine(g).playId]);
    expect(F.power(ewok(g))).toBe(3);
    expect(F.power(marine(g))).toBe(5);
  });

  it("declining both changes nothing", async () => {
    const g = game();
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    await g.chooseNoAsync(1);
    expect(F.power(ewok(g))).toBe(3);
    expect(F.power(marine(g))).toBe(3);
  });

  it("with no Ewok in play only the Rebel offer is made", async () => {
    const g = load(board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, C3PO).WithGroundUnitForPlayer(1, MARINE).Build());
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect((F.prompt(g) as P).fromPlayIds).toContain(g.state.player1.groundArena[0].playId);
  });
});
