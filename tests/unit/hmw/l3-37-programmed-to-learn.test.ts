import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
const { load, MARINE } = F;
const L3 = Cards.units.hmw.l337ProgrammedToLearn;
const AID = Cards.events.shd.smugglersAid;       // cost 1: heal 3 from your base
const REBEL_OP = Cards.events.hmw.rebelOperation; // printed cost 4 — over the cap

// HMW_215 L3-37 — We're Programmed to Learn: Cunning/Heroism, cost 6, 5/7 Ground, unique.
//   "When you play an event that costs 3 or less: You may play it again from your discard pile for
//    free. Use this ability only once each phase."
// Both bases carry 10 damage (board()), so Smuggler's Aid's heal is visible.
function game(hand: string[], opts: { l3?: boolean } = {}) {
  let b = new GameStateBuilder()
    .MyBase(Cards.bases.common.yellow30HP, 10).MyLeader(Cards.leaders.sor.lukeSkywalker)
    .TheirBase(Cards.bases.common.green30HP, 10).TheirLeader(Cards.leaders.sor.sabineWren)
    .WithActivePlayer(1).FillResourcesForPlayer(1, MARINE, 14);
  if (opts.l3 !== false) b = b.WithGroundUnitForPlayer(1, L3);
  for (const c of hand) b = b.WithCardInHandForPlayer(1, c);
  for (let i = 0; i < 4; i++) b = b.WithCardInDeckForPlayer(1, MARINE);
  return load(b.Build());
}
const base = (g: ReturnType<typeof load>) => g.state.player1.base.damage;
const inDiscard = (g: ReturnType<typeof load>, id: string) => g.state.player1.discard.filter(c => c.cardId === id).length;
const spent = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => !r.ready).length;

describe("HMW_215 L3-37", () => {
  it("offers to replay a cheap event, and the replay resolves again (heal 3 + 3)", async () => {
    const g = game([AID]);
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    expect(base(g)).toBe(10 - 3 - 3);
    expect(F.prompt(g)).toBeNull();
    expect(inDiscard(g, AID)).toBe(1); // back in the discard after its second resolution
  });

  it("the replay is FREE: only the first play's cost is paid", async () => {
    const g = game([AID]);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect(spent(g)).toBe(1); // Smuggler's Aid's own cost, nothing for the replay
  });

  it("may be declined: the event resolved once and stays in the discard", async () => {
    const g = game([AID]);
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    expect(base(g)).toBe(10 - 3);
    expect(inDiscard(g, AID)).toBe(1);
  });

  it("only ONCE each phase: a second cheap event after using it gets no offer", async () => {
    const g = game([AID, AID]);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await g.dispatchAsync(2, "pass-action", {});
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(base(g)).toBe(10 - 3 - 3 - 3);
  });

  it("declining does NOT spend the once-per-phase use", async () => {
    const g = game([AID, AID]);
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    await g.dispatchAsync(2, "pass-action", {});
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
  });

  it("an event that costs MORE than 3 gets no offer", async () => {
    const g = game([REBEL_OP]);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("control: without L3-37 in play there is no offer", async () => {
    const g = game([AID], { l3: false });
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(base(g)).toBe(10 - 3);
  });

  it("units are not events: playing a cheap unit offers nothing", async () => {
    const g = game([MARINE]);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});
