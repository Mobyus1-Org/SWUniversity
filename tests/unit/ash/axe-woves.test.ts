import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ash.axeWoves;
import { DrawCardsForPlayer } from "@/server/engine/core-functions";

describe("ASH_169 Axe Woves", () => {
  it("gets one Advantage token per draw of 1 or more cards", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, Cards.events.ash.recklessSacrifice)
      .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF));
    DrawCardsForPlayer(g.state, [], 1, 2);
    await g.dispatchAsync(1, "pass-action", {});
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
  });

  it("also reacts to the regroup draw", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF));
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
  });
});
