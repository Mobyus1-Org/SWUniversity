import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.sec.eliaKane;

describe("SEC_242 Elia Kane", () => {
  it("may defeat one of 3 enemy resources, replaced ready from their deck", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, (F.prompt(g)!.options as unknown as string[])[0]);
    expect(g.state.player2.resources).toHaveLength(14);
    expect(g.state.player2.resources.at(-1)).toMatchObject({ cardId: CSF, ready: true });
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "none");
    expect(g.state.player2.deck).toHaveLength(1);
  });
});
