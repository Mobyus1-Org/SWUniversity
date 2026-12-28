import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.law.transmissionJamming;
const name = (g: ReturnType<typeof F.load>, title: string, player: 1 | 2 = 1) => F.pick(g, player, title);
import { regionalGovernorBlocks } from "@/server/engine/card-playability";
import { CardTitle } from "@/server/engine/card-db/generated";

describe("LAW_243 Transmission Jamming", () => {
  it("stops both players playing the named title this phase, smuggle included", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(2, MARINE).FillResourcesForPlayer(2, Cards.units.shd.vigilantPursuitCraft, 1));
    await g.playCardFromHandAsync(1, 0);
    await name(g, "Battlefield Marine");
    await g.playCardFromHandAsync(2, 0);
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
  });

  it("also stops a named card being smuggled", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).FillResourcesForPlayer(2, Cards.units.shd.vigilantPursuitCraft, 1));
    await g.playCardFromHandAsync(1, 0);
    await name(g, CardTitle(Cards.units.shd.vigilantPursuitCraft));
    await g.dispatchAsync(2, "play-smuggle", { playId: g.state.player2.resources.find(r => r.cardId === Cards.units.shd.vigilantPursuitCraft)!.playId });
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
  });

  it("expires with the phase", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    await name(g, "Battlefield Marine");
    expect(regionalGovernorBlocks(g.state, 2, MARINE)).toBe(true);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "pass-action", {});
    expect(regionalGovernorBlocks(g.state, 2, MARINE)).toBe(false);
  });
});
