import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

// LAW_149 Rey (Skywalker) — "can't be defeated by enemy card abilities", across the kinds of ability
// that defeat: On Attack, When Defeated, and When Played with a condition she can be damaged into.
// Every case also runs against an ordinary unit, which proves the ability really was used.
const REY = Cards.units.law.reySkywalker;
const ORDINARY = Cards.units.sor.consularSecurityForce; // Consular Security Force, 3/7
const BLOCKER = Cards.units.sor.consularSecurityForce;
const MARINE = Cards.units.sor.battlefieldMarine;

type G = ReturnType<typeof F.load>;

/** Uses every offer, aiming at `target` whenever it can be chosen. */
async function useOn(g: G, target: string) {
  for (let step = 0; step < 6; step++) {
    const p = F.prompt(g);
    if (!p) return;
    if (p.type === "Option") {
      const options = p.options as unknown as string[];
      await g.chooseOptionAsync(1, options.includes("Yes") ? "Yes" : options[options.length - 1]);
    } else {
      await F.pick(g, 1, ...(p.fromPlayIds?.includes(target) ? [target] : []));
      if (g.lastDispatchResponse?.invalidAction) return;
    }
  }
}

/** The enemy under test, damaged so that only `hpLeft` HP remains. */
const enemy = (b: GameStateBuilder, cardId: string, hpLeft: number) =>
  b.WithGroundUnitForPlayer(2, cardId, true, (cardId === REY ? 9 : 7) - hpLeft);
const survives = (g: G) => g.state.player2.groundArena.length === 1;
const target = (g: G) => g.state.player2.groundArena[0].playId;

const CASES: { name: string; hpLeft: number; run: (cardId: string, hpLeft: number) => Promise<G> }[] = [
  { name: "On Attack (LOF_037 Darth Vader, shielded unit)", hpLeft: 9 - 2, run: async (cardId, hpLeft) => {
    const g = F.load(enemy(F.board().WithGroundUnitForPlayer(1, Cards.units.lof.darthVader), cardId, hpLeft)
      .WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade(Cards.upgrades.token.shield, 2)]));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await useOn(g, target(g));
    return g;
  } },
  { name: "When Defeated (SEC_039 Creditor's Claim)", hpLeft: 3, run: async (cardId, hpLeft) => {
    // The host (a damaged Marine, 5/5 with the Claim) attacks a second enemy and dies to its damage.
    const g = F.load(enemy(F.board().WithGroundUnitForPlayer(1, MARINE, true, 2)
      .WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sec.creditorsClaim, 1)]), cardId, hpLeft)
      .WithGroundUnitForPlayer(2, BLOCKER));
    const id = target(g);
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[1].playId);
    await useOn(g, id);
    g.state.player2.groundArena = g.state.player2.groundArena.filter(u => u.playId === id);
    return g;
  } },
  ...([
    ["TWI_036 Devastating Gunship", Cards.units.twi.devastatingGunship, 2],
    ["SHD_050 Chewbacca", Cards.units.shd.chewbaccaPykesbane, 5],
    ["IBH_099 Blizzard One", Cards.units.ibh.blizzardOne, 3],
    ["ASH_092 Foundling Rescue", Cards.events.ash.foundlingRescue, 2],
    ["ASH_053 Pre Vizsla", Cards.units.ash.preVizsla, 2],
    ["LOF_079 Shatterpoint", Cards.events.lof.shatterpoint, 3],
  ] as const).map(([name, card, hpLeft]) => ({ name: `When Played (${name})`, hpLeft, run: async (cardId: string, hp: number) => {
    const g = F.load(enemy(F.board().WithCardInHandForPlayer(1, card), cardId, hp));
    const id = target(g);
    await g.playCardFromHandAsync(1, 0);
    await useOn(g, id);
    return g;
  } })),
];

describe("LAW_149 Rey (Skywalker) against enemy abilities that defeat", () => {
  for (const { name, hpLeft, run } of CASES) {
    it(`${name}: defeats an ordinary unit, not Rey`, async () => {
      expect(survives(await run(ORDINARY, Math.min(hpLeft, 7))), "ordinary unit").toBe(false);
      expect(survives(await run(REY, hpLeft)), "Rey").toBe(true);
    });
  }
});
