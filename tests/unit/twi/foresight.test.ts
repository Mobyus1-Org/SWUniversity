import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.upgrades.twi.foresight;
const name = (g: ReturnType<typeof F.load>, title: string, player: 1 | 2 = 1) => F.pick(g, player, title);
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("TWI_068 Foresight", () => {
  const setup = (top: string) => F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(C, 1)])
    .WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, top));
  const toRegroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };

  it("names a card before the regroup draw and draws it on a match", async () => {
    const g = setup(MARINE);
    await toRegroup(g);
    await name(g, "Battlefield Marine");
    await F.yes(g, 1);
    expect(F.ids(g.state.player1.hand)).toContain(MARINE);
    expect(g.state.player1.hand).toHaveLength(3);
  });

  it("only looks on a miss", async () => {
    const g = setup(MARINE);
    await toRegroup(g);
    await name(g, "Vanquish");
    await g.chooseOptionAsync(1, "OK");
    expect(g.state.player1.hand).toHaveLength(2);
  });
});
