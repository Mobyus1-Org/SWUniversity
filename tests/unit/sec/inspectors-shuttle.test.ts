import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.sec.inspectorsShuttle;
const name = (g: ReturnType<typeof F.load>, title: string, player: 1 | 2 = 1) => F.pick(g, player, title);

describe("SEC_260 Inspector's Shuttle", () => {
  it("gets an Experience token per copy in the opponent's hand", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, MARINE).WithCardInHandForPlayer(2, MARINE).WithCardInHandForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await name(g, "Battlefield Marine");
    expect(g.state.player1.spaceArena[0].upgrades).toHaveLength(2);
  });

  it("asks nothing against an empty hand", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeUndefined();
  });
});
