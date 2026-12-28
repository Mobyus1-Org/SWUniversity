import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.jtl.admiralYularen;
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";

describe("JTL_047 Admiral Yularen", () => {
  it("gives friendly Vehicles the chosen keyword only while in play", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithSpaceUnitForPlayer(1, Cards.units.ash.onyxCinder).WithGroundUnitForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "Sentinel");
    const ship = g.state.player1.spaceArena[0].playId;
    expect(HasSentinel(Cards.units.ash.onyxCinder, ship, 1)).toBe(true);
    expect(HasSentinel(MARINE, g.state.player1.groundArena[0].playId, 1)).toBe(false);
    g.state.player1.groundArena = g.state.player1.groundArena.filter(u => u.cardId !== C);
    expect(HasSentinel(Cards.units.ash.onyxCinder, ship, 1)).toBe(false);
  });
});
