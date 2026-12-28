import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.ash.ryderAzadi;
const name = (g: ReturnType<typeof F.load>, title: string, player: 1 | 2 = 1) => F.pick(g, player, title);

describe("ASH_077 Ryder Azadi", () => {
  it("stops opponents, not you, playing cards with the named title while in play", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await name(g, "Battlefield Marine");
    await g.playCardFromHandAsync(2, 0);
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    await g.dispatchAsync(2, "pass-action", {});
    await g.playCardFromHandAsync(1, 0);
    expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
  });
});
