import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, attackUnit, pick, prompt, MARINE, CSF } = F;

// LAW_054 Maul — Master of the Shadow Collective: 6/8 Ground, cost 7. "Overwhelm. When Attack Ends: If this
// unit dealt combat damage to a player's base, you may take control of a non-leader unit that player
// controls. When this unit leaves play, that unit's owner takes control of that unit."
const MAUL = Cards.units.law.maulMasterOfTheShadowCollective;
const stolenBack = (g: ReturnType<typeof load>) => g.state.player2.groundArena.some(u => u.cardId === CSF && u.controller === 2);

describe("LAW_054 Maul (Master of the Shadow Collective)", () => {
  it("after damaging the opponent's base, takes control of one of their non-leader units", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAUL).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player1.groundArena.some(u => u.cardId === CSF && u.controller === 1)).toBe(true);
    expect(g.state.player1.groundArena.find(u => u.cardId === CSF)!.owner).toBe(2);
  });

  it("declining takes nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAUL).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("when Maul LEAVES PLAY the unit goes back to its owner's control", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAUL).WithGroundUnitForPlayer(2, CSF)
      .WithCardInHandForPlayer(2, Cards.events.sor.vanquish).FillResourcesForPlayer(2, MARINE, 14).Build());
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [g.state.player1.groundArena.find(u => u.cardId === MAUL)!.playId], 2); // Vanquish Maul
    expect(stolenBack(g)).toBe(true);
    expect(g.state.player1.groundArena.some(u => u.cardId === CSF)).toBe(false);
  });

  it("EVERY unit he stole (two attacks) goes home when he leaves play", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAUL).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, CSF)
      .WithCardInHandForPlayer(2, Cards.events.sor.vanquish).FillResourcesForPlayer(2, MARINE, 14).Build());
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    await g.dispatchAsync(2, "pass-action", {});
    g.state.player1.groundArena.find(u => u.cardId === MAUL)!.ready = true;
    await attackBase(g, g.state.player1.groundArena.findIndex(u => u.cardId === MAUL));
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.groundArena.filter(u => u.cardId === CSF)).toHaveLength(2);
    await g.playCardFromHandAsync(2, 0);
    await pick(g, [g.state.player1.groundArena.find(u => u.cardId === MAUL)!.playId], 2);
    expect(g.state.player2.groundArena.filter(u => u.cardId === CSF && u.controller === 2)).toHaveLength(2);
  });

  it("control: Maul still in play keeps the unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAUL).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    await g.dispatchAsync(2, "pass-action", {});
    expect(stolenBack(g)).toBe(false);
  });

  it("Overwhelm spill onto the base counts as combat damage to it", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAUL).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId); // kills the 3-HP Marine, 3 excess to the base
    expect(g.state.player2.base.damage).toBe(13);
    const needed = prompt(g) as { type: string } | null;
    expect(needed?.type).toBe("Option");
  });

  it("control: killing a unit with no excess (3 HP exactly vs 3... a 7-HP unit absorbs it all) gives no offer", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAUL).WithGroundUnitForPlayer(2, CSF).Build());
    await attackUnit(g, 0, g.state.player2.groundArena[0].playId); // 6 damage into a 7-HP unit: no excess
    expect(prompt(g)).toBeNull();
  });

  it("the opponent's leader unit can't be taken", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAUL).Build());
    g.state.player2.leader.deployed = true;
    g.state.player2.groundArena.push({ cardId: Cards.leaders.sor.sabineWren, playId: "L2", owner: 2, controller: 2, ready: true, damage: 0, upgrades: [], captives: [] } as never);
    await attackBase(g, 0);
    expect(prompt(g)).toBeNull();
  });
});
