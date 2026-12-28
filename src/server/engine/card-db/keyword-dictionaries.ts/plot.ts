import { GetUnitInPlay, KeywordsRemoved } from "@/server/engine/core-functions";
import { PlayerId } from "@/lib/engine/core-models";

export function HasPlot(cardId: string, playId?: string, player?: PlayerId)
{
  if (KeywordsRemoved(playId)) return false; // SEC_185
  if (player && playId) {
    const unit = GetUnitInPlay(playId, player);
    if (!unit) throw new Error("Unit not found for given playId and player in HasPlot");
    if (unit.LostAbilities()) return false;
  }

  switch(cardId) {
    case "SEC_235": // The Wrong Ride
    case "SEC_194": // Fully Armed and Operational
    case "SEC_126": // Trade Route Taxation
    case "SEC_053": // One in a Million
    case "SEC_203": // Tala Durith
    case "TS26_46": // Secret Marriage
    case "SEC_255": // Remote Escort Tank
    case "SEC_172"://Cinta Kaz
    case "SEC_176"://Sudden Ferocity
    case "SEC_243"://FN Trooper Corps
    case "SEC_189"://Lurking Snub Fighter
    //Secrets of Power
    case "SEC_050"://Vigil
    case "SEC_033"://Sly Moore (SEC)
    case "SEC_088"://First Light (Threatening Elegance)
    case "SEC_034"://Cad Bane (SEC)
    case "SEC_036"://Dogmatic Shock Squad
    case "SEC_070"://Armor of Fortune
    case "SEC_082"://Chancellor Palpatine unit (SEC)
    case "SEC_084"://Mas Amedda (SEC)
    case "SEC_099"://Naboo Royal Starship
    case "SEC_100"://Dressellian Commandos
    case "SEC_111"://Jar Jar Binks (SEC)
    case "SEC_123"://Unveiled Might
    case "SEC_140"://Hondo Ohnaka (You Better Hurry)
    case "SEC_152"://Strike Force X-Wing
    case "SEC_149"://Kaydel Connix
    case "SEC_183"://Topple the Summit
    case "SEC_186"://Garindan (SEC)
    case "SEC_226"://Sneaking Suspicion
      return true;
    default: return false;
  }
}