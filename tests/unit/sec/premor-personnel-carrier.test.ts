import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism
const XP = Cards.upgrades.token.experience;

describe("SEC_089 PreMor Personnel Carrier", () => {
  it("gains an Experience token per friendly ground unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.premorPersonnelCarrier));
    await g.playCardFromHandAsync(1, 0);
    expect(upgradeIds(g.state.player1.spaceArena[0])).toEqual([XP, XP]);
  });
});
