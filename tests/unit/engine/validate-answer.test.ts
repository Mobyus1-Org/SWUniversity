import { describe, expect, it } from "vitest";
import { validateAnswer } from "@/server/engine/validate-answer";
import type { GameDispatch, ResolutionRequest } from "@/lib/engine/message-types";
import type { GameState } from "@/lib/engine/game";

const NO = "That isn't one of the choices.";
const game = { player1: { hand: [{}, {}] }, player2: { hand: [{}] } } as unknown as GameState;

const send = (dispatchType: GameDispatch["dispatchType"], dispatchData: object) =>
  ({ dispatchId: "x", dispatchType, dispatchData, fromPlayer: 1 }) as GameDispatch;
const answer = (data: object) => send("choose-target", data);
const request = (r: object) => r as ResolutionRequest;
const target = (extra: object = {}) => request({ type: "Target", fromPlayIds: ["1", "2"], player: 1, ...extra });
const check = (r: ResolutionRequest, d: GameDispatch) => validateAnswer(r, d, game);

describe("validateAnswer: targets", () => {
  it("accepts only what was offered", () => {
    expect(check(target(), answer({ targetPlayIds: ["1"] }))).toBeNull();
    expect(check(target(), answer({ targetPlayIds: ["3"] }))).toBe(NO);
    expect(check(target({ fromChoices: ["Vanquish"] }), answer({ targetPlayIds: ["Vanquish"] }))).toBeNull();
    expect(check(target(), send("choose-option", { option: "Yes" }))).toBe(NO);
  });

  it("limits how many, and refuses the same one twice", () => {
    expect(check(target(), answer({ targetPlayIds: ["1", "2"] }))).toBe("Too many targets.");
    expect(check(target({ needsMultiple: true, maxTargets: 2 }), answer({ targetPlayIds: ["1", "2"] }))).toBeNull();
    expect(check(target({ maxTargets: 1 }), answer({ targetPlayIds: ["1", "2"] }))).toBe("Too many targets.");
    expect(check(target({ needsMultiple: true, maxTargets: 2 }), answer({ targetPlayIds: ["1", "1"] }))).toBe("Duplicate target.");
    expect(check(target({ needsMultiple: true, maxTargets: 2, allowRepeats: true }), answer({ targetPlayIds: ["1", "1"] }))).toBeNull();
  });

  it("leaves an empty selection to the handler", () => {
    expect(check(target(), answer({ targetPlayIds: [] }))).toBeNull();
  });

  it("treats a base offered by id or by zone alike, and keeps to the offered player", () => {
    const zone = target({ fromZones: ["Base"], baseTargetPlayers: [2] });
    expect(check(zone, answer({ targetZones: ["Base"], targetPlayers: [2] }))).toBeNull();
    expect(check(zone, answer({ targetZones: ["Base"] }))).toBeNull();
    expect(check(zone, answer({ targetZones: ["Base"], targetPlayers: [1] }))).toBe(NO);
    expect(check(zone, answer({ targetPlayIds: ["player2.base"] }))).toBeNull();
    const byId = target({ fromPlayIds: ["player2.base"] });
    expect(check(byId, answer({ targetZones: ["Base"], targetPlayers: [2] }))).toBeNull();
    expect(check(byId, answer({ targetZones: ["Base"], targetPlayers: [1] }))).toBe(NO);
    expect(check(target(), answer({ targetZones: ["Base"], targetPlayers: [2] }))).toBe(NO);
  });

  it("allows the leader and hand zones only when offered", () => {
    expect(check(target(), answer({ targetZones: ["Leader"], targetPlayers: [1] }))).toBe(NO);
    expect(check(target({ fromZones: ["Leader"] }), answer({ targetZones: ["Leader"], targetPlayers: [1] }))).toBeNull();
    const byId = target({ fromPlayIds: ["player2.leader"] });
    expect(check(byId, answer({ targetZones: ["Leader"], targetPlayers: [2] }))).toBeNull();
    expect(check(byId, answer({ targetZones: ["Leader"], targetPlayers: [1] }))).toBe(NO);
    const hand = request({ type: "Target", fromZones: ["Hand"], handOwner: 2, player: 1 });
    expect(check(hand, answer({ targetIndices: [0] }))).toBeNull();
    expect(check(hand, answer({ targetIndices: [1] }))).toBe(NO);
    expect(check(target(), answer({ targetIndices: [0] }))).toBe(NO);
    expect(check({ ...hand, fromIndices: [1] } as ResolutionRequest, answer({ targetIndices: [0] }))).toBe(NO);
  });
});

describe("validateAnswer: other prompts", () => {
  it("checks options", () => {
    const option = request({ type: "Option", options: ["Yes", "No"], helperText: "" });
    expect(check(option, send("choose-option", { option: "Yes" }))).toBeNull();
    expect(check(option, send("choose-option", { option: "Maybe" }))).toBe("That isn't one of the options.");
    expect(check(option, answer({ targetPlayIds: ["1"] }))).toBe("That isn't one of the options.");
  });

  it("checks spread assignments", () => {
    const spread = request({ type: "SpreadDamage", totalDamage: 3, optional: false, eligiblePlayIds: ["1", "player2.base"] });
    const assign = (a: object[]) => answer({ spreadDamageAssignments: a });
    expect(check(spread, assign([{ playId: "1", damage: 2 }, { playId: "player2.base", damage: 1 }]))).toBeNull();
    expect(check(spread, assign([{ playId: "1", damage: 4 }]))).toBe("Too much damage assigned.");
    expect(check(spread, assign([{ playId: "9", damage: 1 }]))).toBe(NO);
    expect(check(spread, assign([{ playId: "1", damage: -1 }]))).toBe(NO);
  });

  it("checks deck searches, peeks, Plot and reveals", () => {
    const search = request({ type: "DeckSearch", choices: [{ tempId: "0" }, { tempId: "1" }], maxChoices: 1, action: "draw", helperText: "" });
    expect(check(search, answer({ targetPlayIds: ["0"] }))).toBeNull();
    expect(check(search, answer({ targetPlayIds: ["0", "1"] }))).toBe("Too many targets.");
    expect(check(search, answer({ targetPlayIds: ["7"] }))).toBe(NO);
    const peek = request({ type: "PeekHand", targetPlayer: 2, mustDiscard: true, eligibleIndices: [1] });
    expect(check(peek, answer({ targetIndices: [1] }))).toBeNull();
    expect(check(peek, answer({ targetIndices: [0] }))).toBe(NO);
    const plot = request({ type: "Plot", fromPlayIds: ["5"] });
    expect(check(plot, answer({ targetPlayIds: [] }))).toBeNull();
    expect(check(plot, answer({ targetPlayIds: ["6"] }))).toBe(NO);
    const reveal = request({ type: "RevealDiscard", choices: [{ tempId: "0" }], helperText: "" });
    expect(check(reveal, answer({ targetPlayIds: ["0"] }))).toBeNull();
    expect(check(reveal, answer({ targetPlayIds: ["0", "0"] }))).toBe("Duplicate target.");
  });
});
