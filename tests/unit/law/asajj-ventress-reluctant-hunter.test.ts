import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const ASAJJ = Cards.units.law.asajjVentressReluctantHunter;
const HUNTER = Cards.units.law.jangoFettWilyMercenary; // Underworld, Bounty Hunter

// LAW_061 Asajj Ventress (Reluctant Hunter): "When Played: You may ready another Bounty Hunter unit."
describe("LAW_061 Asajj Ventress (Reluctant Hunter)", () => {
  it("readies an exhausted Bounty Hunter unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ASAJJ).WithGroundUnitForPlayer(1, HUNTER, false).Build());
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });

  it("decline leaves it exhausted", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ASAJJ).WithGroundUnitForPlayer(1, HUNTER, false).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseNoAsync(1);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });

  it("only Bounty Hunters count — a plain exhausted unit offers nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ASAJJ).WithGroundUnitForPlayer(1, MARINE, false).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });
});
