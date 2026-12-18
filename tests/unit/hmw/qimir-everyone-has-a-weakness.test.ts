import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, upgradeIds, ids } from "../priority-fixtures";

// HMW_196 Qimir — Everyone Has a Weakness (Unit, cost 1, 3/1 Ground, unique, Force)
//   "When Defeated: You may discard the top card of your deck. If it's not Villainy, give a
//    Weakness token to an enemy unit."

const QIMIR = Cards.units.hmw.qimirEveryoneHasAWeakness;
const WEAKNESS = Cards.units.token.weakness;
const MARINE = Cards.units.sor.battlefieldMarine;     // Command/Heroism — not Villainy
const SPACER = Cards.units.sor.cartelSpacer;          // Cunning/Villainy
const CSF = Cards.units.sor.consularSecurityForce;

/** Active player is P2: a 3/7 attacks Qimir (3/1), who dies. */
function setup() {
  return board().WithActivePlayer(2).WithGroundUnitForPlayer(1, QIMIR).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE);
}
async function killQimir(g: GameTestAdapter) {
  await g.attackWithGroundUnitAsync(2, 0);
  await pick(g, 2, g.state.player1.groundArena.find(u => u.cardId === QIMIR)!.playId);
}

describe("HMW_196 Qimir — Everyone Has a Weakness", () => {
  it("discards the top card; if it is not Villainy, a Weakness token goes on the chosen ENEMY unit", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInDeckForPlayer(1, SPACER).WithCardInDeckForPlayer(1, MARINE).Build());

    await killQimir(g);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);

    expect(ids(g.state.player1.discard)).toContain(MARINE);
    expect(g.state.player1.deck.map(c => c.cardId)).toEqual([SPACER]);
    expect(prompt(g)?.type).toBe("Target");
    const enemyIds = g.state.player2.groundArena.map(u => u.playId);
    expect([...(prompt(g)?.fromPlayIds ?? [])].sort()).toEqual([...enemyIds].sort()); // enemies only
    await pick(g, 1, g.state.player2.groundArena[1].playId);

    expect(upgradeIds(g.state.player2.groundArena[1])).toContain(WEAKNESS);
    expect(upgradeIds(g.state.player1.groundArena[0])).not.toContain(WEAKNESS);
  });

  it("a Villainy top card is still discarded, but no Weakness token is given", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, SPACER).Build());

    await killQimir(g);
    await g.chooseYesAsync(1);

    expect(ids(g.state.player1.discard)).toContain(SPACER);
    expect(prompt(g)).toBeUndefined();
    expect(g.state.player2.groundArena.every(u => !upgradeIds(u).includes(WEAKNESS))).toBe(true);
  });

  it("declining leaves the deck untouched", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInDeckForPlayer(1, MARINE).Build());

    await killQimir(g);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player1.deck.map(c => c.cardId)).toEqual([MARINE]);
    expect(prompt(g)).toBeUndefined();
  });

  it("with an empty deck there is nothing to discard and no offer", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());

    await killQimir(g);

    expect(prompt(g)).toBeUndefined();
  });
});
