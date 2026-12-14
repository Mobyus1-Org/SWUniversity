import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { CardCost, CardHp, CardPower, CardText } from "@/server/engine/card-db/generated";
import { HasKeyword } from "@/server/engine/card-db/dictionaries";

// HMW units that print NO ability text at all. Nothing to wire — but each must be playable, enter the
// right arena with its printed stats, ask the player nothing, and carry no keyword by accident.
const VANILLA = [
  ["HMW_128 Mace Windu (Austere Centrist)", Cards.units.hmw.maceWindu, "ground"],
  ["HMW_082 Nala Se (Silent Survivor)", Cards.units.hmw.nalaSe, "ground"],
  ["HMW_135 Arena Reek (Fixture of Ceremony)", Cards.units.hmw.arenaReek, "ground"],
  ["HMW_155 Filthy Dianoga", Cards.units.hmw.filthyDianoga, "ground"],
  ["HMW_178 Desperate Nantex", Cards.units.hmw.desperateNantex, "space"],
  ["HMW_219 Jaxxon (I Can Hear You Breathing!)", Cards.units.hmw.jaxxon, "ground"],
  ["HMW_258 Ryloth Revolutionary Rider", Cards.units.hmw.rylothRevolutionaryRider, "ground"],
] as const;

describe("HMW units with no printed text", () => {
  it.each(VANILLA)("%s has no card text", (_label, cardId) => {
    expect(CardText(cardId) ?? "").toBe("");
  });

  it.each(VANILLA)("%s enters play with its printed stats and no prompt", async (_label, cardId, arena) => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, cardId).Build());
    const readyBefore = g.state.player1.resources.filter(r => r.ready).length;

    await F.playFromHand(g);

    const zone = arena === "ground" ? g.state.player1.groundArena : g.state.player1.spaceArena;
    const other = arena === "ground" ? g.state.player1.spaceArena : g.state.player1.groundArena;
    expect(zone.map(u => u.cardId)).toEqual([cardId]);
    expect(other).toHaveLength(0);
    expect(F.power(zone[0])).toBe(CardPower(cardId) ?? 0);
    expect(F.hp(zone[0])).toBe(CardHp(cardId));
    // The printed cost is paid (aspect penalties may add to it, never subtract).
    const spent = readyBefore - g.state.player1.resources.filter(r => r.ready).length;
    expect(spent).toBeGreaterThanOrEqual(CardCost(cardId) ?? 0);
    expect(F.prompt(g)).toBeNull();
  });

  it.each(VANILLA)("%s has no keywords", (_label, cardId) => {
    F.load(F.board().Build());
    for (const kw of ["Sentinel", "Saboteur", "Hidden", "Ambush", "Overwhelm", "Shielded", "Grit", "Raid", "Restore"]) {
      expect(HasKeyword(cardId, kw), `${cardId} should not have ${kw}`).toBe(false);
    }
  });
});
