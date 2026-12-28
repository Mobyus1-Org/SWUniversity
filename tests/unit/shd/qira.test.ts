import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.shd.qira;
const name = (g: ReturnType<typeof F.load>, title: string, player: 1 | 2 = 1) => F.pick(g, player, title);
import { playCost } from "@/server/engine/card-playability";

describe("SHD_202 Qi'ra", () => {
  it("shows the hand, then makes the named title cost the opponent 3 more", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, MARINE));
    const mine = playCost(g.state, 1, MARINE), theirs = playCost(g.state, 2, MARINE);
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "OK");
    await name(g, "Battlefield Marine");
    expect(playCost(g.state, 2, MARINE)).toBe(theirs + 3);
    expect(playCost(g.state, 1, MARINE)).toBe(mine);
  });
});
