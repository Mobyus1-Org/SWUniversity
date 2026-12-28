import { describe, expect, it } from "vitest";
import { getTopLevelActions } from "@/server/puzzle/solver/actions";
import { legalMoves } from "@/server/engine/legal-moves";
import { board } from "../priority-fixtures";
import { Cards } from "../../card-helpers";

const MARINE = Cards.units.sor.battlefieldMarine;
const sent = (a: { dispatchType: string; dispatchData: unknown }) => `${a.dispatchType} ${JSON.stringify(a.dispatchData)}`;

describe("the solver's moves", () => {
  const state = () => board()
    .MyLeader(Cards.leaders.sor.sabineWren).MyBase(Cards.bases.sor.securityComplex)
    .WithGroundUnitForPlayer(1, Cards.units.lof.caretakerMatron)
    .WithGroundUnitForPlayer(1, MARINE) // no Action: nothing to guess at
    .WithCardInHandForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE)
    .Build();

  it("are exactly the legal ones", () => {
    const gs = state();
    expect(getTopLevelActions(gs).map(sent).sort()).toEqual(legalMoves(gs, 1).map(sent).sort());
  });

  it("are tried in the order the search depends on", () => {
    const kind = (a: ReturnType<typeof getTopLevelActions>[number]) => {
      const data = a.dispatchData as { deployLeader?: boolean; playId?: string; cardId?: string };
      if (a.dispatchType !== "use-ability") return a.dispatchType;
      if (data.deployLeader) return "deploy";
      if (data.playId) return "unit";
      return data.cardId === Cards.bases.sor.securityComplex ? "base" : "leader";
    };
    expect(getTopLevelActions(state()).map(kind))
      .toEqual(["deploy", "initiate-attack", "initiate-attack", "play-card", "leader", "unit", "base", "claim-initiative", "pass-action"]);
  });

  it("only passes for Player 2", () => {
    const gs = state();
    gs.activePlayer = 2;
    expect(getTopLevelActions(gs).map(a => [a.fromPlayer, a.dispatchType])).toEqual([[2, "pass-action"]]);
  });
});
