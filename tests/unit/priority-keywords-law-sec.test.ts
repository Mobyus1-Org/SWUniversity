import { describe, it, expect } from "vitest";
import { Cards } from "../card-helpers";
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
import { HasOverwhelm } from "@/server/engine/card-db/keyword-dictionaries.ts/overwhelm";
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";

describe("printed keywords on the LAW/SEC priority cards", () => {
  it("registers each one", () => {
    expect(HasAmbush(Cards.units.law.milodonRider)).toBe(true);
    expect(HasAmbush(Cards.units.law.fettsFirespray)).toBe(true);
    expect(HasOverwhelm(Cards.units.sec.premorPersonnelCarrier)).toBe(true);
    expect(HasOverwhelm(Cards.units.sec.renownedDignitaries)).toBe(true);
    expect(HasPlot(Cards.units.sec.lurkingSnubFighter)).toBe(true);
    expect(HasSaboteur(Cards.units.law.weequayPirate)).toBe(true);
  });
});
