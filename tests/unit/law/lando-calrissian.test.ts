import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.leaders.law.landoCalrissian;

describe("LAW_018 Lando Calrissian", () => {
  it("leader Action: name an aspect, discard from a deck, Credit on a match", async () => {
    const g = F.load(F.board().MyLeader(C).WithCardInDeckForPlayer(2, MARINE));
    await g.useLeaderAbilityAsync(1);
    await g.chooseOptionAsync(1, "Command");
    await g.chooseOptionAsync(1, "2");
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
    expect(F.ids(g.state.player2.discard)).toEqual([MARINE]);
  });

  it("When Deployed: may defeat a Credit to create 3", async () => {
    const g = F.load(F.board().MyLeader(C));
    g.state.player1.supplemental.creditTokens = 1;
    await g.deployLeaderAsync(1);
    await F.yes(g, 1);
    expect(g.state.player1.supplemental.creditTokens).toBe(3);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().MyLeader(C));
    g.state.player1.supplemental.creditTokens = 1;
    await g.deployLeaderAsync(1);
    await F.decline(g);
    expect(g.state.player1.supplemental.creditTokens).toBe(1);
  });
});
