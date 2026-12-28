import { describe, it, expect } from "vitest";
import { randomUUID } from "crypto";
import { hydratePuzzleGame } from "@/server/puzzle/adapters/puzzle-runtime";
import { processPuzzleDispatch } from "@/server/puzzle/puzzle-dispatch";
import type { EngineContext } from "@/server/engine/pending-resolution";
import type { Game } from "@/lib/engine/game";
import { Cards } from "../../card-helpers";

// Choices the Priority batch hands to "an opponent" (Player 2 in a puzzle). The solver is never
// asked for them: puzzle-dispatch answers for P2, worst case for the solver and deterministically.
//
//  * HMW_197 Cid Scaleback — P2 chooses one of their units to take a Weakness token: the sturdiest
//    non-Sentinel one ("soak"), so the –1/–1 is wasted.
//  * HMW_244 Separatist Harbinger — P2 names the unit (or base) the solver MAY then deal 2 to: same
//    "soak" pick; the base only when they have no unit.
//  * HMW_218 New Tactics — P2, as the owner, puts their unit on the bottom of their deck.
//  * LAW_096 Rhydonium Detonation — P2 always saves their most expensive unit.
//  * HMW_196 Qimir (P2's) — always discards, and puts the Weakness token on a solver unit.

const MARINE = Cards.units.sor.battlefieldMarine;     // 3/3, cost 2
const CSF = Cards.units.sor.consularSecurityForce;    // 3/7, cost 4
const SPACER = Cards.units.sor.cartelSpacer;

type Unit = { cardId: string; damage?: number };
const unitRaw = (owner: 1 | 2, u: Unit) => ({
  cardId: u.cardId, playId: "@", owner, controller: owner, ready: true, damage: u.damage ?? 0, upgrades: [], captives: [],
});

function ctxFor(opts: { p1Hand: string[]; p1Ground?: Unit[]; p2Ground?: Unit[]; p2Deck?: string[] }): EngineContext {
  const raw = {
    activePlayer: 1, gamePhase: "ActionPhase", nextPlayId: 1, currentRound: 1, initiativePlayer: 2, initiativeClaimed: true,
    player1: {
      base: { cardId: "SOR_029", damage: 0, epicActionUsed: false },
      leader: { cardId: Cards.leaders.sor.sabineWren, ready: true, deployed: false, epicActionUsed: false }, // no leader reactions to muddy the prompts
      groundArena: (opts.p1Ground ?? []).map(u => unitRaw(1, u)), spaceArena: [],
      resources: Array(20).fill(null).map(() => ({ cardId: "SOR_059", playId: "@", owner: 1, controller: 1, ready: true })),
      discard: [], deck: [], hand: opts.p1Hand.map(cardId => ({ cardId })),
      supplemental: { creditTokens: 0, forceToken: false },
    },
    player2: {
      base: { cardId: "SOR_023", damage: 0, epicActionUsed: false },
      leader: { cardId: "JTL_014", ready: true, deployed: false, epicActionUsed: false },
      groundArena: (opts.p2Ground ?? []).map(u => unitRaw(2, u)), spaceArena: [],
      resources: Array(3).fill(null).map(() => ({ cardId: "LAW_174", playId: "@", owner: 2, controller: 2, ready: true })),
      discard: [], deck: (opts.p2Deck ?? []).map(cardId => ({ cardId })), hand: [],
      supplemental: { creditTokens: 0, forceToken: false },
    },
    currentEffects: [], triggerBag: [],
  };
  const gs = hydratePuzzleGame(raw as never);
  const game: Game = { id: randomUUID(), currentGameState: gs, gameStateHistory: [], gameLog: [] };
  return { game, pending: null };
}

function send(ctx: EngineContext, type: string, data: Record<string, unknown>) {
  return processPuzzleDispatch({ dispatchId: randomUUID(), dispatchType: type as never, dispatchData: data as never, fromPlayer: 1 }, ctx);
}
const play = (ctx: EngineContext, cardId: string) => send(ctx, "play-card", { cardId, fromZone: "Hand" });
const tokensOn = (u: { upgrades: { cardId: string }[] }) => u.upgrades.map(x => x.cardId);

describe("HMW_197 Cid Scaleback — P2 chooses which of their units takes the Weakness token", () => {
  it("never prompts the solver; the sturdiest unit (7 HP) takes it", () => {
    const res = play(ctxFor({ p1Hand: [Cards.units.hmw.cidScalebackCantBeTrusted], p2Ground: [{ cardId: MARINE }, { cardId: CSF }] }), Cards.units.hmw.cidScalebackCantBeTrusted);

    expect(res.response.resolutionNeeded).toBeFalsy();
    const gs = res.context.game.currentGameState;
    expect(tokensOn(gs.player2.groundArena.find(u => u.cardId === CSF)!)).toEqual([Cards.units.token.weakness]);
    expect(tokensOn(gs.player2.groundArena.find(u => u.cardId === MARINE)!)).toEqual([]);
  });
});

describe("HMW_244 Separatist Harbinger — P2 names the target; the solver decides whether to deal the 2", () => {
  const HARBINGER = Cards.units.hmw.separatistHarbinger;

  it("P2 offers the sturdiest unit; the solver (only) is asked whether to deal 2", () => {
    const ctx = ctxFor({ p1Hand: [HARBINGER], p2Ground: [{ cardId: MARINE }, { cardId: CSF }] });
    const asked = play(ctx, HARBINGER);

    expect(asked.response.resolutionNeeded?.type).toBe("Option"); // the solver's "may"
    const done = send(asked.context, "choose-option", { option: "Yes" });
    const gs = done.context.game.currentGameState;
    expect(gs.player2.groundArena.find(u => u.cardId === CSF)!.damage).toBe(2);
    expect(gs.player2.groundArena.find(u => u.cardId === MARINE)!.damage).toBe(0);
  });

  it("with no unit P2 names their base", () => {
    const ctx = ctxFor({ p1Hand: [HARBINGER] });
    const asked = play(ctx, HARBINGER);
    const done = send(asked.context, "choose-option", { option: "Yes" });

    expect(done.context.game.currentGameState.player2.base.damage).toBe(2);
  });
});

describe("HMW_218 New Tactics — P2, as the owner, chooses where their unit goes", () => {
  it("never prompts the solver; the unit goes to the bottom of P2's deck", () => {
    const ctx = ctxFor({ p1Hand: [Cards.events.hmw.newTactics], p2Ground: [{ cardId: MARINE }], p2Deck: [CSF] });
    const asked = play(ctx, Cards.events.hmw.newTactics);
    const res = send(asked.context, "choose-target", { targetPlayIds: [asked.context.game.currentGameState.player2.groundArena[0].playId] });

    expect(res.response.resolutionNeeded).toBeFalsy();
    const gs = res.context.game.currentGameState;
    expect(gs.player2.groundArena).toHaveLength(0);
    expect(gs.player2.deck.map(c => c.cardId)).toEqual([MARINE, CSF]);
  });
});

describe("LAW_096 Rhydonium Detonation — P2 always saves their most expensive unit", () => {
  it("never prompts the solver; P2's CSF (cost 4) is returned, the cheaper unit is defeated", () => {
    const ctx = ctxFor({ p1Hand: [Cards.events.law.rhydoniumDetonation], p2Ground: [{ cardId: MARINE }, { cardId: CSF }] });
    const res = play(ctx, Cards.events.law.rhydoniumDetonation);

    expect(res.response.resolutionNeeded).toBeFalsy();
    const gs = res.context.game.currentGameState;
    expect(gs.player2.groundArena).toHaveLength(0);
    expect(gs.player2.hand.map(c => c.cardId)).toEqual([CSF]);
    expect(gs.player2.discard.map(c => c.cardId)).toEqual([MARINE]);
  });
});

describe("HMW_196 Qimir — P2's, defeated by the solver", () => {
  it("always discards; a non-Villainy top card puts a Weakness token on a SOLVER unit, unprompted", () => {
    const VANQUISH = Cards.events.sor.vanquish;
    const ctx = ctxFor({
      p1Hand: [VANQUISH], p1Ground: [{ cardId: MARINE }],
      p2Ground: [{ cardId: Cards.units.hmw.qimirEveryoneHasAWeakness }], p2Deck: [SPACER, MARINE], // top = MARINE: not Villainy
    });
    const asked = play(ctx, VANQUISH);
    const qimir = asked.context.game.currentGameState.player2.groundArena[0].playId;
    const res = send(asked.context, "choose-target", { targetPlayIds: [qimir] });

    expect(res.response.resolutionNeeded).toBeFalsy();
    const gs = res.context.game.currentGameState;
    expect(gs.player2.discard.map(c => c.cardId)).toContain(MARINE);
    expect(tokensOn(gs.player1.groundArena[0])).toEqual([Cards.units.token.weakness]);
  });
});

describe("2026-12-28 batch: choices handed to P2", () => {
  it("P2 picks the sturdiest unit for Jabba's Rancor, and the solver decides the damage", () => {
    const ctx = ctxFor({ p1Hand: [], p1Ground: [{ cardId: Cards.units.law.jabbasRancor }], p2Ground: [{ cardId: MARINE }, { cardId: CSF }] });
    const attacker = ctx.game!.currentGameState.player1.groundArena[0].playId;
    let result = send(ctx, "initiate-attack", { playId: attacker });
    result = send(result.context, "choose-target", { targetZones: ["Base"], targetPlayers: [2] });
    expect(result.context.pending).toMatchObject({ type: "ability-option", cardId: "LAW_216_deal", player: 1 });
    expect((result.context.pending as { sourcePlayId: string }).sourcePlayId)
      .toBe(result.context.game!.currentGameState.player2.groundArena[1].playId);
  });
});

describe("2026-12-28 batch: more choices handed to P2", () => {
  it("P2 gives up their own unit to The Tragedy of Plagueis", () => {
    const ctx = ctxFor({ p1Hand: [Cards.events.lof.theTragedyOfPlagueis], p1Ground: [{ cardId: MARINE }], p2Ground: [{ cardId: CSF }] });
    let result = play(ctx, Cards.events.lof.theTragedyOfPlagueis);
    const mine = result.context.game!.currentGameState.player1.groundArena[0].playId;
    result = send(result.context, "choose-target", { targetPlayIds: [mine] });
    expect(result.context.pending).toBeFalsy();
    expect(result.context.game!.currentGameState.player2.groundArena).toHaveLength(0);
  });
});

// "An opponent chooses a unit they control. Defeat it." P2 gets the choice, and gives up nothing when
// they control a unit that enemy card abilities can't defeat.
describe("P2 chooses a unit that can't be defeated when they have one", () => {
  const REY = Cards.units.law.reySkywalker;
  const CHEWIE = Cards.units.jtl.chewbacca;
  const PHANTOM = Cards.units.shd.lurkingTiePhantom;
  const left = (ctx: EngineContext) => {
    const p2 = ctx.game!.currentGameState.player2;
    return [...p2.groundArena, ...p2.spaceArena].map(u => u.cardId).sort();
  };

  const cards = [
    ["Power of the Dark Side", Cards.events.sor.powerOfTheDarkSide, false],
    ["Avenger", Cards.units.sor.avenger, false],
    ["Merciless Contest", Cards.events.twi.mercilessContest, true],
    ["The Tragedy of Plagueis", Cards.events.lof.theTragedyOfPlagueis, true],
    ["Governor's Shuttle", Cards.units.law.governorsShuttle, true],
  ] as const;

  for (const [name, card, solverChoosesFirst] of cards) {
    for (const [label, immune] of [["Rey", REY], ["Chewbacca", CHEWIE], ["Lurking TIE Phantom", PHANTOM]] as const) {
      it(`${name}: ${label} is offered up and survives`, () => {
        const ctx = ctxFor({ p1Hand: [card], p1Ground: [{ cardId: CSF }], p2Ground: [{ cardId: MARINE }, { cardId: immune }] });
        let result = play(ctx, card);
        if (solverChoosesFirst) {
          const pending = result.context.pending as { fromPlayIds: string[] };
          result = send(result.context, "choose-target", { targetPlayIds: [pending.fromPlayIds[0]] });
        }
        expect(result.context.pending).toBeFalsy();
        expect(left(result.context)).toEqual([MARINE, immune].sort());
      });
    }
  }

  it("a Vehicle piloted by Chewbacca counts too", () => {
    const ctx = ctxFor({ p1Hand: [Cards.events.sor.powerOfTheDarkSide], p2Ground: [{ cardId: MARINE }, { cardId: SPACER }] });
    const vehicle = ctx.game!.currentGameState.player2.groundArena[1];
    vehicle.upgrades.push({ cardId: CHEWIE, playId: "990", owner: 2, controller: 2 });
    const result = play(ctx, Cards.events.sor.powerOfTheDarkSide);
    expect(left(result.context)).toEqual([MARINE, SPACER].sort());
  });

  it("with no protected unit they give up the cheapest one, without the solver being asked", () => {
    const ctx = ctxFor({ p1Hand: [Cards.events.sor.powerOfTheDarkSide], p2Ground: [{ cardId: CSF }, { cardId: MARINE }] });
    const result = play(ctx, Cards.events.sor.powerOfTheDarkSide);
    expect(result.context.pending).toBeFalsy();
    expect(left(result.context)).toEqual([CSF]);
  });
});
