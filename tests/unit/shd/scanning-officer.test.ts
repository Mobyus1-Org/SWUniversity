import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.shd.scanningOfficer;

describe("SHD_114 Scanning Officer", () => {
  it("defeats revealed Smuggle resources and replaces them", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(2, CSF).WithCardInDeckForPlayer(2, CSF).WithCardInDeckForPlayer(2, CSF));
    for (const r of g.state.player2.resources) r.cardId = Cards.units.shd.vigilantPursuitCraft;
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player2.resources).toHaveLength(14);
    expect(g.state.player2.resources.filter(r => r.cardId === CSF)).toHaveLength(3);
    expect(g.state.player2.deck).toHaveLength(0);
  });
});
