import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, prompt, CSF } = F;

// JTL_202 Black Squadron Scout Wing — 4/6 Space, cost 5.
// "When you play an upgrade on this unit: You may attack with this unit. It gets +1/+0 for this attack."
const WING = Cards.units.jtl.blackSquadronScoutWing;
const RESILIENT = Cards.upgrades.sor.resilient; // +0/+3, cost 1, no text

const setup = (extra: (b: ReturnType<typeof board>) => ReturnType<typeof board> = b => b) =>
  load(extra(board().WithSpaceUnitForPlayer(1, WING).WithCardInHandForPlayer(1, RESILIENT)).Build());

describe("JTL_202 Black Squadron Scout Wing", () => {
  it("playing an upgrade on it offers an attack with +1/+0 for that attack (4 + 1 = 5)", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await g.chooseSpaceUnitAsync(1, 0);
    await g.chooseYesAsync(1);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(15);
  });

  it("the +1/+0 lasts for THAT attack only", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await g.chooseSpaceUnitAsync(1, 0);
    await g.chooseYesAsync(1);
    await g.chooseBaseAsync(1, 2);
    const wing = g.state.player1.spaceArena[0];
    expect(F.power(wing)).toBe(4);
  });

  it("declining skips the attack, and the unit stays ready", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await g.chooseSpaceUnitAsync(1, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player2.base.damage).toBe(10);
    expect(g.state.player1.spaceArena[0].ready).toBe(true);
  });

  it("the attack exhausts it like any other", async () => {
    const g = setup();
    await g.playCardFromHandAsync(1, 0);
    await g.chooseSpaceUnitAsync(1, 0);
    await g.chooseYesAsync(1);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
  });

  it("a Pilot played as an upgrade counts as 'an upgrade' too", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, WING).WithCardInHandForPlayer(1, Cards.units.jtl.astromechPilot).Build());
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "Play as Pilot");
    await g.choosePilotVehicleSpaceAsync(1, 0);
    await g.chooseYesAsync(1);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(16); // 4 + the Pilot's +1 + the +1/+0 for this attack
  });

  it("control: an upgrade played on a DIFFERENT unit does not trigger it", async () => {
    const g = setup(b => b.WithGroundUnitForPlayer(1, CSF));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseGroundUnitAsync(1, 0);
    expect(prompt(g)).toBeNull();
  });

  it("control: the OPPONENT playing an upgrade on it does not trigger it ('when YOU play')", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, WING).WithCardInHandForPlayer(2, RESILIENT)
      .FillResourcesForPlayer(2, F.MARINE, 14).WithActivePlayer(2).Build());
    await g.playCardFromHandAsync(2, 0);
    await F.pick(g, [g.state.player1.spaceArena[0].playId], 2);
    expect(g.state.player1.spaceArena[0].upgrades).toHaveLength(1);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.base.damage).toBe(10);
  });

  it("an exhausted Scout Wing has no attack to make, so nothing is offered", async () => {
    const g = setup();
    g.state.player1.spaceArena[0].ready = false;
    await g.playCardFromHandAsync(1, 0);
    await g.chooseSpaceUnitAsync(1, 0);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.base.damage).toBe(10);
  });
});
