import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
const { board, load, playFromHand, power, hp, prompt } = F;

// LAW_148 Smuggler's YT-2400 — 4/5 Space, cost 5. "Ambush. When Played: You may pay 1 resource. If you do,
// this unit gets +1/+1 for this phase."
const YT = Cards.units.law.smugglersYt2400;
const spent = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => !r.ready).length;
// Playing it queues two triggers (Ambush, When Played); resolve the When Played first.
async function play(g: ReturnType<typeof load>) {
  await playFromHand(g, 0);
  await g.chooseOptionAsync(1, "Smuggler's YT-2400 — When Played");
}

describe("LAW_148 Smuggler's YT-2400", () => {
  it("paying 1 resource gives it +1/+1 for the phase", async () => {
    const g = load(board().WithCardInHandForPlayer(1, YT).Build());
    await play(g);
    expect((prompt(g) as { helperText?: string }).helperText).toContain("Pay 1");
    await g.chooseYesAsync(1);
    await g.chooseNoAsync(1); // then decline the Ambush attack
    expect(power(g.state.player1.spaceArena[0])).toBe(5);
    expect(hp(g.state.player1.spaceArena[0])).toBe(6);
  });

  it("declining the payment keeps it 4/5 and spends nothing extra", async () => {
    const g = load(board().WithCardInHandForPlayer(1, YT).Build());
    await play(g);
    const afterPlay = spent(g);
    await g.chooseNoAsync(1); // no payment
    await g.chooseNoAsync(1); // no Ambush attack
    expect(power(g.state.player1.spaceArena[0])).toBe(4);
    expect(spent(g)).toBe(afterPlay);
  });

  it("Ambush is registered", () => {
    expect(HasAmbush(YT, undefined, undefined, 1)).toBe(true);
  });
});
