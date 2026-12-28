import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.leaders.law.theClient;
import { CreateCreditToken } from "@/server/engine/token-helpers";

describe("LAW_016 The Client", () => {
  it("leader Action exhausts an enemy only if you created a token", async () => {
    const g = F.load(F.board().MyLeader(C).WithGroundUnitForPlayer(2, CSF));
    CreateCreditToken(g.state, 1, []);
    await g.useLeaderAbilityAsync(1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("does nothing without a token", async () => {
    const g = F.load(F.board().MyLeader(C).WithGroundUnitForPlayer(2, CSF));
    await g.useLeaderAbilityAsync(1);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });

  it("deployed: On Attack exhausts an enemy after a token was created, and deploys Shielded", async () => {
    const g = F.load(F.board().MyLeader(C).WithGroundUnitForPlayer(2, CSF));
    await g.deployLeaderAsync(1);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
    g.state.player1.groundArena[0].ready = true;
    await g.dispatchAsync(2, "pass-action", {});
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });
});
