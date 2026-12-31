export const Cards = {
  bases: {
    common: {
      blue30HP: "SOR_020",
      green30HP: "SOR_023",
      red30HP: "SOR_026",
      yellow30HP: "SOR_029",
      blue28HPForce: "LOF_020",
      green28HPForce: "LOF_023",
      red28HPForce: "LOF_026",
      yellow28HPForce: "LOF_029",
      blue27HPSplash: "LAW_020",
      green27HPSplash: "LAW_022",
      red27HPSplash: "LAW_025",
      yellow27HPSplash: "LAW_028",
    },
    sor: {
      securityComplex: "SOR_019",
      energyConversionLab: "SOR_022",
      tarkintown: "SOR_025",
      jedhaCity: "SOR_028",
    },
    // All four TS26 bases scale their Epic Action off the number of friendly leader units.
    ts26: {
      firstBattleMemorial: "TS26_09",
      dookusPalace: "TS26_10",
      executionersArena: "TS26_11",
      sundariPalace: "TS26_12",
    },
    twi: {
      pauCity: "TWI_019",
      droidManufactory: "TWI_022",
      shadowCollectiveCamp: "TWI_025",
      petranakiArena: "TWI_028",
    },
    jtl: {
      colossus: "JTL_021",
      dataVault: "JTL_024",
      thermalOscillator: "JTL_025",
      nabatVillage: "JTL_028",
      lakeCountry: "JTL_031",
    },
    lof: {
      tombOfEilram028: "LOF_028",
      vergenceTemple: "LOF_019",
      mysticMonastery: "LOF_022",
      templeOfDestruction: "LOF_025",
      tombOfEilram: "LOF_028",
      // Common "Force" bases — "When a friendly Force unit attacks: create your Force token."
      nightsisterLair: "LOF_020",
      shadowedUndercity: "LOF_021",
      jediTemple: "LOF_023",
      starlightTemple: "LOF_024",
      fortressVader: "LOF_026",
      strangledCliffs: "LOF_027",
      crystalCaves: "LOF_029",
      theHolyCity: "LOF_030",
    },
    law: {
      allianceOutpost: "LAW_019",
      greatPitOfCarkoon: "LAW_023",
      shipbreakingYard: "LAW_026",
      citadelResearchCenter: "LAW_029",
      // Common "splash" bases — "Epic Action: Play a card from your hand, ignoring 1 of its
      // Vigilance, Command, Aggression, or Cunning aspect penalties."
      daimyosPalace: "LAW_020",
      coaxiumMine: "LAW_021",
      aldhaniGarrison: "LAW_022",
      imperialCommandComplex: "LAW_024",
      contestedCaverns: "LAW_025",
      stygeonSpire: "LAW_027",
      cantoBight: "LAW_028",
      partisanHideout: "LAW_030",
    },
    hmw: {
      duneSea: "HMW_019",          // Vigilance, Tatooine — no ability text
      greatGrassPlains: "HMW_020", // Vigilance, Naboo — no ability text
      kachirho: "HMW_021",         // Vigilance, Kashyyyk — no ability text
      shieldGeneratorComplex: "HMW_022", // Vigilance, Endor — no ability text
    },
  },
  leaders: {
    sor: {
      directorKrennic: "SOR_001",
      idenVersio: "SOR_002",
      chewbacca: "SOR_003",
      chirrutImwe: "SOR_004",
      lukeSkywalker: "SOR_005",
      emperorPalpatine: "SOR_006",
      grandMoffTarkin: "SOR_007",
      heraSyndulla: "SOR_008",
      leiaOrgana: "SOR_009",
      darthVader: "SOR_010",
      grandInquisitor: "SOR_011",
      ig88: "SOR_012",
      cassianAndor: "SOR_013",
      sabineWren: "SOR_014",
      bobaFett: "SOR_015",
      grandAdmiralThrawn: "SOR_016",
      hanSolo: "SOR_017",
      jynErso: "SOR_018",
    },
    shd: {
      garSaxon: "SHD_001",
      qira: "SHD_002",
      finn: "SHD_003",
      rey: "SHD_004",
      hondoOhnaka: "SHD_005",
      jabbaTheHutt: "SHD_006",
      moffGideon: "SHD_007",
      bobaFett: "SHD_008",
      hunter: "SHD_009",
      bossk: "SHD_010",
      kyloRen: "SHD_011",
      boKatanKryze: "SHD_012",
      hanSolo: "SHD_013",
      cadBane: "SHD_014",
      doctorAphra: "SHD_015",
      fennecShand: "SHD_016",
      landoCalrissian: "SHD_017",
      theMandalorian: "SHD_018",
    },
    twi: {
      nalaSe: "TWI_001",
      nuteGunray: "TWI_002",
      obiWanKenobi: "TWI_003",
      yoda: "TWI_004",
      countDooku: "TWI_005",
      watTambor: "TWI_006",
      captainRex: "TWI_007",
      padmeAmidala: "TWI_008",
      maul: "TWI_009",
      preVizsla: "TWI_010",
      ahsokaTano: "TWI_011",
      anakinSkywalker: "TWI_012",
      maceWindu: "TWI_013",
      asajjVentress: "TWI_014",
      generalGrievous: "TWI_015",
      jangoFett: "TWI_016",
      chancellorPalpatine: "TWI_017",
      quinlanVos: "TWI_018",
    },
    hmw: {
      grandMoffTarkin: "HMW_004", // Tyrant of the Outer Rim — deploys as The Death Star
      jarJarBinks: "HMW_005",     // Bombad General — gave-a-token-upgrade leader
      darthVaderMightOfTheEmpire: "HMW_007", // friendly units costing 3+ gain Raid 1
      generalGrievousSeparatistWarlord: "HMW_008", // Action: play 2 units from hand
      chewbacca: "HMW_009",     // Relentless Rebel
      tarfful: "HMW_010",       // Fighting from the Shadowlands
      doctorHemlock: "HMW_003", // Emotion Has No Place Here
      darthSidious: "HMW_011",  // There is No Mercy
      asajjVentress: "HMW_001", // No Time For Regret
      chamSyndulla: "HMW_013",  // Hammer of Ryloth — reacts to non-combat damage on your side
      wicket: "HMW_014",        // Few Greater Battles to Fight — reacts to a friendly unit punching up
      maulOldMaster: "HMW_016", // Old Master — plays a unit and immediately defeats it
      osha: "HMW_017",          // Haunted By Her Past — plays a Villainy unit out of the resource row
      theWarrior: "HMW_018",    // Deft Duelist — plays a low-POWER unit and grants it Ambush
      mazKanata: "HMW_002",     // Eclectic Pirate Queen — plays a Fringe/Underworld unit at −1 with a Weakness
      omega: "HMW_006",         // Close Your Eyes and Focus — attack with a Heroism unit with Grit
      poggleTheLesser: "HMW_012", // Let the Executions Begin — ready a Creature and deal 1 to it
      bossk: "HMW_015",         // Cruel Hunter — heal 1 + Weakness on a damaged enemy
    },
    jtl: {
      asajjVentress: "JTL_001",
      grandAdmiralThrawn: "JTL_002",
      landoCalrissian: "JTL_003",
      roseTico: "JTL_004",
      admiralPiett: "JTL_005",
      darthVader: "JTL_006",
      admiralHoldo: "JTL_007",
      wedgeAntilles: "JTL_008",
      bobaFett: "JTL_009",
      captainPhasma: "JTL_010",
      majorVonreg: "JTL_011",
      lukeSkywalker: "JTL_012",
      poeDameron: "JTL_013",
      admiralTrench: "JTL_014",
      rioDurant: "JTL_015",
      admiralAckbar: "JTL_016",
      hanSolo: "JTL_017",
      kazudaXiono: "JTL_018",
    },
    lof: {
      kyloRen: "LOF_001",
      motherTalzin: "LOF_002",
      ahsokaTano: "LOF_003",
      kananJarrus: "LOF_004",
      morganElsbeth: "LOF_005",
      supremeLeaderSnoke: "LOF_006",
      avarKriss: "LOF_007",
      obiWanKenobi: "LOF_008",
      darthMaul: "LOF_009",
      thirdSister: "LOF_010",
      kitFisto: "LOF_011",
      rey: "LOF_012",
      barrissOffee: "LOF_013",
      grandInquisitor: "LOF_014",
      calKestis: "LOF_015",
      quiGonJinn: "LOF_016",
      darthRevan: "LOF_017",
      anakinSkywalker: "LOF_018",
    },
    law: {
      sawGerrera: "LAW_001",
      tobiasBeckett: "LAW_002",
      agentKallus: "LAW_003",
      aurraSing: "LAW_004",
      jynErso: "LAW_005",
      velSartha: "LAW_006",
      bobaFett: "LAW_007",
      directorKrennic: "LAW_008",
      heraSyndulla: "LAW_009",
      leiaOrgana: "LAW_010",
      darthVader: "LAW_011",
      sebulba: "LAW_012",
      chewbacca: "LAW_013",
      enfysNest: "LAW_014",
      jabbaTheHutt: "LAW_015",
      theClient: "LAW_016",
      hanSolo: "LAW_017",
      landoCalrissian: "LAW_018",
    },
    sec: {
      chancellorPalpatine: "SEC_001",
      jabbaTheHutt: "SEC_002",
      lamaSu: "SEC_003",
      leiaOrgana: "SEC_004",
      satineKryze: "SEC_005",
      colonelYularen: "SEC_006",
      drydenVos: "SEC_007",
      bailOrgana: "SEC_008",
      monMothma: "SEC_009",
      dedraMeero: "SEC_010",
      governorPryce: "SEC_011",
      cassianAndor: "SEC_012",
      luthenRael: "SEC_013",
      slyMoore: "SEC_014",
      c3po: "SEC_015",
      padmeAmidala: "SEC_016",
      sabe: "SEC_017",
      dj: "SEC_018",
    },
    ibh: {
      leiaOrgana: "IBH_001",
      darthVader: "IBH_053",
    },
    ash: {
      baylanSkoll: "ASH_003",
      vane: "ASH_012",
      lukeSkywalkerICanSaveHim: "ASH_005",
      shinHatiEagerAdversary: "ASH_016",   // When a friendly unit's attack ends: exhaust a unit costing less than the base damage dealt
      groguCharmingCompanion: "ASH_018",   // Deploys when a unique 4+ cost unit is played; defender/attacker stat shifts
      sabineWrenBargaining: "ASH_006",
      grandAdmiralSloane: "ASH_007",
      boKatanKryzeReclaiming: "ASH_010",
      cadBaneStillFaster: "ASH_011",
      ezraBridgerNowOrNever: "ASH_013",
      emperorPalpatineDesign: "ASH_015",
      greefKarga: "ASH_017",
      moffGideonIndomitableWarlord: "ASH_008",
      ahsokaTano: "ASH_009",
      theMandalorian: "ASH_014",
      grandAdmiralThrawn: "ASH_004",
      fennecShand: "ASH_002",
    },
    ts26: {
      countDooku: "TS26_01",
      anakinSkywalker: "TS26_02",
      maul: "TS26_03",
      padmeAmidala: "TS26_04",
      savageOpress: "TS26_05",
      rex: "TS26_06",
      asajjVentress: "TS26_07",
      ahsokaTano: "TS26_08",
    },
    ic27: {
      darthVader: "IC27_001",    // No One to Stop Us — unit side 5/7 Ground
      rey: "IC27_002",           // In Balance — unit side 3/6 Ground
      kyloRen: "IC27_003",       // Supreme Leader — unit side 5/3 Ground
      maceWindu: "IC27_004",     // Here With Backup — unit side 4/7 Ground, Restore 2
      darthMaul: "IC27_005",     // Mechanism of Menace — unit side 4/5 Ground
      lukeSkywalker: "IC27_006", // I Have to Face Him — unit side 4/6 Ground, Overwhelm
      asajjVentress: "IC27_007", // Bald and Beautiful — unit side 5/6 Ground
      princessLeia: "IC27_008",  // On a Diplomatic Mission — unit side 4/7 Ground
    },
  },
  units: {
    token: {
      battleDroid: "TWI_T01",
      cloneTrooper: "TWI_T02",
      tieFighter: "JTL_T01",
      xWing: "JTL_T02",
      spy: "SEC_T01",
      mandalorian: "ASH_T01",
      beast: "HMW_T03",       // 3/3 Ground Creature token
      weakness: "HMW_T02",    // -1/-1 upgrade token (Condition)
    },
    sor: {
      fettsFirespray: "SOR_184",       // 5/6 Space — WP: ready if you control Boba/Jango; Action [2]: exhaust a non-unique unit
      emperorsRoyalGuard: "SOR_082",   // 3/4 Ground — Sentinel with an Official; +0/+1 with Emperor Palpatine
      agentKallus: "SOR_115",          // 4/4 Ground — Ambush; another unique unit defeated: may draw (once/round)
      benthicTwoTubes: "SOR_156",      // 2/2 Ground — On Attack: another friendly Aggression unit gains Raid 2 this phase
      wolffe: "SOR_160",               // 3/2 Ground — Saboteur; WP/OA: bases can't be healed this phase
      bibFortuna: "SOR_177",           // 1/3 Ground — Shielded; Action [Exhaust]: play an event for 1 less
      bosskDeadlyStalker: "SOR_182",   // 4/5 Ground — Ambush; you play an event: may deal 2 to a unit
      chimaeraFlagship: "SOR_185",     // 8/7 Space — Shielded; On Attack: name a card, opponent discards it
      hanSoloReluctantHero: "SOR_198", // 6/6 Ground — Ambush; deals combat damage first while attacking
      consularSecurityForce: "SOR_046", // 3/7 Ground, no abilities — a durable test defender
      cantinaBraggart: "SOR_157",       // Raid 2
      c3po: "SOR_238", // 1/4 Ground — WP/OA: choose a number, draw the top card on a cost match
      infernoFour: "SOR_031",
      lieutenantChildsen: "SOR_035",
      gideonHask: "SOR_036",
      academyDefenseWalker: "SOR_037",
      countDooku: "SOR_038",
      yoda: "SOR_045",
      obiWanKenobi: "SOR_049",
      kananJarrus: "SOR_047",
      theGhost: "SOR_050",
      lukeSkywalker: "SOR_051",
      lomPyke: "SOR_068",
      darthVaderLeaderUnit: "SOR_087",
      devastator: "SOR_090",
      rogueSquadronSkirmisher: "SOR_101",
      seasonedShoretrooper: "SOR_081",
      grandMoffTarkinUnit: "SOR_084",
      blizzardAssaultAtAt: "SOR_088",
      allianceDispatcher: "SOR_093",
      escortSkiff: "SOR_114",
      maceWinduUnit: "SOR_149",
      admiralAckbarSor: "SOR_097",
      fifthBrother: "SOR_131",
      bailOrgana: "SOR_094",
      monMothmaUnit: "SOR_096",
      steadfastBattalion: "SOR_116",
      homesteadMilitia: "SOR_113",
      specForceSoldier: "SOR_140",
      guerillaAttackPod: "SOR_148",
      jedhaAgitator: "SOR_158",
      bountyHunterCrew: "SOR_183",
      landoCalrissianUnit: "SOR_197",
      outerRimHeadhunter: "SOR_208",
      piratedStarfighter: "SOR_209",
      snowspeeder: "SOR_244",
      ninetySeventhLegion: "SOR_118",
      reinforcementWalker: "SOR_119",
      wingLeader: "SOR_241",
      systemPatrolCraft: "SOR_066",
      jabbaTheHutt: "SOR_181",
      chopper: "SOR_188",
      lothalInsurgent: "SOR_190",
      battlefieldMarine: "SOR_095",
      vigilantHonorGuards: "SOR_048",
      tieLnFighter: "SOR_225",
      allianceXWing: "SOR_237", // 2/3 Space Rebel/Vehicle/Fighter, cost 2, no text
      echoBaseDefender: "SOR_098",
      brightHope: "SOR_099",
      homeOne: "SOR_102",
      superlaserTechnician: "SOR_083",
      admiralMotti: "SOR_226",
      zebOrrelios: "SOR_146",
      blackOne: "SOR_147",
      ardentSympathizer: "SOR_161",
      cartelSpacer: "SOR_178",
      bobaFettDisintegrator: "SOR_179",
      vanguardAce: "SOR_191",
      generalVeers: "SOR_230",
      tieAdvanced: "SOR_231",
      generalDodonna: "SOR_242",
      fightersForFreedom: "SOR_143",
      k2so: "SOR_145",
      wampa: "SOR_164",
      disablingFangFighter: "SOR_162", // 3/2 Space — When Played: may defeat an upgrade
      chewbaccaLoyalCompanion: "SOR_196",
      greedo: "SOR_204",
      craftySmuggler: "SOR_207",
      swoopRacer: "SOR_210", // 4/3 Ground, cost 3, Cunning only, no abilities — power 4
      wildernessFighter: "SOR_064", // 3-cost Ground, Shielded and nothing else
      volunteerSoldier: "SOR_248", // 2/3 Ground, cost 3, printed Raid 1 and nothing else
      syndicateLackeys: "SOR_213",
      rebelPathfinder: "SOR_239",
      gamorreanGuards: "SOR_211",
      emperorPalpatine: "SOR_135",
      vanguardInfantry: "SOR_108",
      generalKrell: "SOR_105",
      generalTagge: "SOR_080",
      deathTrooper: "SOR_033",
      deathStarStormtrooper: "SOR_128",
      delMeeko: "SOR_034",
      darthVader: "SOR_087",
      cellBlockGuard: "SOR_229",
      atAtSuppressor: "SOR_039",
      surgicalDroid: "SOR_059",
      redemption: "SOR_052",
      avenger: "SOR_040",
      distantPatroller: "SOR_060",
      guardianOfTheWhills: "SOR_061",
      regionalGovernor: "SOR_062",
      patrollingVWing: "SOR_111",
      imperialInterceptor: "SOR_132",
      ruthlessRaider: "SOR_134",
      starWingScout: "SOR_163",
      leiaOrgana: "SOR_189",
      cantinaBouncer: "SOR_202",
      miningGuildTIE: "SOR_206",
      fleetLieutenant: "SOR_240",
      r2d2: "SOR_236",
      viperProbeDroid: "SOR_228",
      bodhiRook: "SOR_201",
      colonelYularen: "SOR_109",
      frontlineShuttle: "SOR_110",
      admiralOzzel: "SOR_129",
      explosivesArtist: "SOR_142",
      relentless: "SOR_089",
      sawGerrera: "SOR_153",
      ezraBridger: "SOR_192",
      millenniumFalconSor: "SOR_193",
      strafingGunship: "SOR_212",
      bendu: "SOR_056",
      ruggedSurvivors: "SOR_067",
      rukh: "SOR_085",
      gladiatorStarDestroyer: "SOR_086",
      wedgeAntillesSor: "SOR_100",
      seventhSister: "SOR_133",
      cloudCityWingGuard: "SOR_063",
    },
    shd: {
      bountyGuildInitiate: "SHD_254",
      greySquadronYWing: "SHD_246",
      boKatanKryze: "SHD_157",
      roseTico: "SHD_045",             // 2/6 Ground — Shielded; OA: may defeat a friendly Shield → 2 XP to that unit
      gentleGiant: "SHD_048",          // 2/8 Ground — Grit; OA: may heal another unit by this unit's damage
      val: "SHD_058",                  // 2/4 Ground — Bounty: 3 damage to a unit; WD: 2 XP to a friendly unit
      phaseIIIDarkTrooper: "SHD_084",  // 3/3 Ground — Sentinel; combat damage dealt & survives: XP to itself
      finalizer: "SHD_092",            // 11/11 Space — Overwhelm; WP: chosen friendly units each capture in their arena
      freetownBackup: "SHD_097",       // 1/4 Ground — OA: another friendly unit +2/+2 this phase; Smuggle
      generalRieekan: "SHD_103",       // 5/7 Ground — WP/OA: friendly unit: XP if Sentinel, else Sentinel this phase
      enterprisingLackeys: "SHD_107",  // 5/5 Ground — WD: may defeat a friendly resource → this becomes a resource
      privateerCrew: "SHD_113",        // 2/2 Ground — played using Smuggle: 3 XP to itself
      kihraxzHeavyFighter: "SHD_118",  // 3/3 Space — Overwhelm; OA: may exhaust another friendly unit → +3/+0
      arquitensAssaultCruiser: "SHD_122", // 7/8 Space — Ambush; attacks & defeats a non-leader → it becomes your resource
      jangoFettRenowned: "SHD_138",    // 3/6 Ground — +3/+0 & Overwhelm vs a Bounty unit; attacks & defeats: draw
      trandoshanHunters: "SHD_140",    // 6/4 Ground — Overwhelm; WP: XP to itself if an enemy unit has a Bounty
      cassianAndorRebellions: "SHD_148", // 3/5 Ground — played using Smuggle: ready
      valiantAssaultShip: "SHD_151",   // 3/4 Space — Saboteur; OA: +2/+0 if the defender controls more resources
      wreckerBoom: "SHD_154",          // 7/6 Ground — Overwhelm; WP: may defeat a friendly resource → 5 to a ground unit
      wildRancor: "SHD_158",           // 6/8 Ground — Overwhelm; WP: 2 damage to each other ground unit
      stolenLandspeeder: "SHD_161",    // 3/2 Ground — WP from hand: opponent takes it; Bounty: owner replays it
      unlicensedHeadhunter: "SHD_165", // 3/2 Space — Saboteur; exhausted: Bounty — heal 5 from your base
      covetousRivals: "SHD_171",       // 5/5 Ground — Grit; WP/OA: may deal 2 to a unit with a Bounty
      xanaduBlood: "SHD_191",          // 4/6 Space — Raid 2; WP/OA: may bounce a friendly Underworld → exhaust enemy unit/resource
      drydenVos: "SHD_192",            // 5/7 Ground — Shielded; WP: may play a captured card you guard, free
      principledOutlaw: "SHD_201",     // 4/4 Ground — OA: may exhaust a ground unit; Smuggle
      zoriiBliss: "SHD_203",           // 4/7 Ground — OA: draw; at regroup start, discard a card; Smuggle
      smugglersStarfighter: "SHD_215", // 2/2 Space — WP: with another Underworld unit, an enemy unit –3/–0
      chainCodeCollector: "SHD_216",   // 4/2 Ground — Ambush; OA: a Bounty defender gets –4/–0
      enfysNestMarauder: "SHD_219",    // 5/4 Ground — Ambush; friendly Ambush attacks: defender –3/–0
      fennecShandLoyal: "SHD_220",     // 4/6 Ground — Ambush; OA: 1 damage to the defender per distinct discard cost
      gideonsLightCruiser: "SHD_242",  // 7/8 Space — Overwhelm; WP: with Moff Gideon, play a Villainy unit ≤3 free
      wookieeWarrior: "SHD_249",       // 2/5 Ground — Grit; WP: draw if you control another Wookiee
      tarfful: "SHD_250",              // 3/9 Ground — Restore 2; friendly Wookiee survives combat damage: it deals that to an enemy ground unit
      theClient: "SHD_031",            // 2/5 Ground — Shielded; Action [Exhaust]: a unit gains "Bounty — heal 5 from a base"
      lomPyke: "SHD_032",              // 4/6 Ground — On Attack: Shield an enemy, then a friendly unit; Smuggle
      synaraSan: "SHD_033",            // 3/6 Ground — Grit; while exhausted: "Bounty — deal 5 damage to a base"
      clanSaxonGauntlet: "SHD_035",    // 4/5 Space — Sentinel; when attacked: may give an XP token to a unit
      kuiil: "SHD_041",                // 2/3 Ground — Restore 1; On Attack: discard top card, return if it shares a base aspect
      maul: "SHD_090",        // 7/6 Ground — Ambush, Overwhelm
      migsMayfeldTriggerman: "SHD_163",
      streetGangRecruiter: "SHD_260", // 4/4 Ground — WP: may return an Underworld card from discard
      criminalMuscle: "SHD_209", // 2/1 Ground — When Played: may return a non-unique upgrade to hand
      razorCrest: "SHD_044", // 3/4 Space — Restore 2; WP: may return an upgrade from discard
      slaversFreighter: "SHD_189", // 4/5 Space — When Played: may ready another unit with power ≤ upgrades on enemy units
      omegaPartOfTheSquad: "SHD_198",
      toroCalican: "SHD_239",
      ladyProxima: "SHD_255",
      frontierTrader: "SHD_214", // 2/2 Ground Fringe/Jawa, cost 3
      liberatedSlaves: "SHD_200", // 3/5 Ground, cost 3, Cunning+Heroism, no abilities — power 3
      superlaserTechnician: "SHD_085",
      echoRestored: "SHD_099",
      theMarauder: "SHD_102",
      rhokaiGunship: "SHD_164",
      bazineNetal: "SHD_184",
      l337: "SHD_197",
      ruthlessAssassin: "SHD_235",
      deathTrooperShd: "SHD_030",
      supremeLeaderSnoke: "SHD_037",
      survivorsGauntlet: "SHD_064",
      fennRau: "SHD_067",
      salaciousCrumb: "SHD_080",
      crosshair: "SHD_087",
      jabbasRancor: "SHD_091",
      mazKanata: "SHD_096",
      reputableHunter: "SHD_117",
      discerningVeteran: "SHD_120",
      punishingOne: "SHD_137",
      krrsantan: "SHD_139",
      koskaReeves: "SHD_150",
      poeDameron: "SHD_153",
      concordDawnInterceptors: "SHD_042",
      doctorPershing: "SHD_028",
      lurkingTiePhantom: "SHD_187",
      millenniumFalconLandosPride: "SHD_204",
      generalTagge: "SHD_081",
      sundariPeaceKeeper: "SHD_098",
      clanChallengers: "SHD_169",
      recklessGunslinger: "SHD_160",
      underworldThug: "SHD_257", // 2/3 Ground, cost 2, no aspects, Underworld, no abilities
      fourLom: "SHD_188",
      zuckuss: "SHD_190",
      hylobonEnforcer: "SHD_027",
      dengar: "SHD_133",
      tech: "SHD_248",
      warbirdStowaway: "SHD_086",
      chewbaccaPykesbane: "SHD_050",
      sugi: "SHD_052",
      djBlatantThief: "SHD_213",
      theMandalorian: "SHD_049",
      tobiasBeckett: "SHD_217",
      supercommandoSquad: "SHD_034",
      followerOfTheWay: "SHD_056",
      ketsuOnyo: "SHD_147",
      kraytDragon: "SHD_172",
      collectionsStarhopper: "SHD_111", // 2/2 Space, Smuggle [3, Command] and no other ability
      reyKeepingThePast: "SHD_046",
      adelphiPatrolWing: "SHD_101",
      cobbVanth: "SHD_115",
      kylosTieSilencer: "SHD_135",
      kyloRenKillingThePast: "SHD_141",
      preVizsla: "SHD_142",
      ig11: "SHD_170",
      firstLight: "SHD_036",
      embo: "SHD_059",
      kraganGorr: "SHD_241",
      ephantMon: "SHD_088",
      scanningOfficer: "SHD_114",
      vigilantPursuitCraft: "SHD_065",
      qira: "SHD_202",
    },
    jtl: {
      radiantViiAmbassadorsArrival: "JTL_226",   // -1/-0 per damage on enemies; 5 indirect
      kimogilaHeavyFighter: "JTL_222",   // 3 indirect, exhaust damaged units
      rafaMartezShrewdSister: "JTL_219",   // 1 dmg friendly + ready resource
      dorneanGunship: "JTL_116",   // indirect = Vehicles
      uWingLander: "JTL_070", // 2/2 Space — WP: 3 XP on itself; completes an attack: move an upgrade
      shuttleTydirium: "JTL_200", // 2/4 Space — On Attack: discard top card; odd cost: XP
      deathSpaceSkirmisher: "JTL_217", // 3/3 Space — WP: with another space unit, may exhaust a unit
      skywayCloudCar: "JTL_220", // 3/3 Ground — WD: may bounce a ≤2 power non-leader unit
      sithTrooper: "JTL_238", // 3/3 Ground — On Attack: +1/+0 per damaged enemy unit
      directorKrennicVerge: "JTL_032",    // 2/2 Ground — Shielded; first WD unit each round costs 1 less
      tamRyvora: "JTL_035",               // pilot — grants OA: enemy unit in this arena –1/–1
      idenVersioAdapt: "JTL_036",         // pilot — when it attaches: Shield the host
      corvus: "JTL_038",                  // 4/5 Space — Restore 2; WP: may attach a friendly Pilot
      annihilator: "JTL_041", // Tagge's Flagship — 12/12 Space, WP/WD: defeat + discard by name
      tieBomber: "JTL_237", // -/4 Space — On Attack: 3 indirect damage (reprint of JTL_149)
      goldLeader: "JTL_054", // 5/5 Space — Shielded; attacker gets -1/-0 while it defends
      firstOrderStormtrooper: "JTL_132",
      specialForcesTieFighter: "JTL_135",
      massassiTacticalOfficer: "JTL_146",
      relentlessFirespray: "JTL_157",
      crackshotVWing: "JTL_158",
      supportingEta2: "JTL_160",
      chamSyndulla: "JTL_164",
      ahsokaTanoChasingWhispers: "JTL_201",
      pantoranStarshipThief: "JTL_083",
      captainPhasmaOnMyCommand: "JTL_088",
      invisibleHand: "JTL_089",
      veteranFleetOfficer: "JTL_099",
      generalDraven: "JTL_117",
      swarmingVultureDroid: "JTL_256",
      banshee: "JTL_037",
      dqarCargoFrigate: "JTL_052",
      silverAngel: "JTL_062",
      landingShuttle: "JTL_063",
      cloakedStarViper: "JTL_067",
      frisk: "JTL_148", // 3/2 Ground New Republic Pilot, Piloting 2
      nienNunb: "JTL_093", // 1/2 Ground Rebel Pilot, Piloting 1
      fireball: "JTL_198",   // 3/3 Space Vehicle, Ambush
      bb8: "JTL_145",        // 1/4 Ground Droid Pilot
      paigeTico: "JTL_046",  // 3/2 Ground Resistance Pilot
      tieAmbushSquadron: "JTL_087",
      droidMissilePlatform: "JTL_162",
      huntingAggressor: "JTL_165",
      allegiantGeneralPryde: "JTL_133",
      redLeader: "JTL_101",
      victorLeader: "JTL_085",
      cloneCombatSquadron: "JTL_115",
      wingmanVictorTwo: "JTL_084",
      wingmanVictorThree: "JTL_086",
      redSquadronXWing: "JTL_051",
      redSquadronYWing: "JTL_149",
      biggsDarklighter: "JTL_150",
      kijimiPatrollers: "JTL_082",
      mistHunter: "JTL_186",
      hondoOhnaka: "JTL_056",
      l337: "JTL_049",
      warJuggernaut: "JTL_170",
      ig2000: "JTL_140",
      lukeSkywalker: "JTL_094",
      blueLeader: "JTL_096",
      rebelliousHammerhead: "JTL_153",
      snapWexley: "JTL_098",
      r2d2: "JTL_245",
      millenniumFalcon: "JTL_249",
      theMandalorianPilot: "JTL_210",
      sidonIthano: "JTL_213",
      shuttleSt149: "JTL_242",
      redFive: "JTL_151",
      devastator: "JTL_143",
      onyxSquadronBrute: "JTL_033",
      chimaera: "JTL_039",
      desperateCommando: "JTL_060",
      anakinSkywalker: "JTL_197",
      blackOne: "JTL_147",
      poeDameron: "JTL_100",
      raddus: "JTL_104",
      resistanceBlueSquadron: "JTL_102",
      resistanceXWing: "JTL_247",
      dilapidatedSkiSpeeder: "JTL_248",
      phoenixSquadronAWing: "JTL_095", // 2-cost Space Vehicle, no abilities — a cheap pilot host
      chewbacca: "JTL_103", // Faithful First Mate — grants "can't be defeated/returned by enemy abilities"
      darthVaderScourgeOfSquadrons: "JTL_142", // Piloting 3 — grants the host an On Attack
      fleetInterdictor: "JTL_040",
      cassianAndor: "JTL_048",
      theGhost: "JTL_053",
      astromechPilot: "JTL_057",
      traceMartez: "JTL_066",
      cr90ReliefRunner: "JTL_071",
      wingGuardSecurityTeam: "JTL_072",
      executor: "JTL_090",
      leiaOrgana: "JTL_097",
      theStarhawk: "JTL_105",
      seasonedFleetAdmiral: "JTL_111",
      generalHux: "JTL_134",
      decimatorOfDissidents: "JTL_138",
      dengar: "JTL_139",
      ig88: "JTL_141",
      profundity: "JTL_154",
      atDPOccupier: "JTL_163",
      insurgentSaboteurs: "JTL_168",
      bossk: "JTL_187",
      bobaFett: "JTL_189",
      hanSolo: "JTL_203",
      homeOne: "JTL_204",
      boshek: "JTL_215",
      contractedHunter: "JTL_216",
      tantiveIV: "JTL_252",
      retrofittedAirspeeder: "JTL_259",
      resupplyCarrier: "JTL_119",          // 4/5 Space, cost 6 — WP: top of deck → resource
      tacticalHeavyBomber: "JTL_152",      // 3/5 Space, cost 5 — OA: indirect = power; base hit → draw
      shadowCaster: "JTL_169",             // 4/7 Space, cost 6 — friendly unit defeated: re-use its When Defeated
      zygerrianStarhopper: "JTL_183",      // 2/3 Space, cost 2 — WD: 2 indirect to a player
      invincibleNavalAdversary: "JTL_191", // 6/6 Space, cost 6 — cheaper with a unique Separatist; leader deploy: bounce ≤3
      bladeSquadronBWing: "JTL_199",       // 3/3 Space, cost 3 — WP: 3+ enemy exhausted → Shield
      jediLightCruiser: "JTL_251",         // 6/7 Space, cost 6 — no abilities
      echoBaseEngineer: "JTL_044",         // 2/3 Ground, cost 2 — WP: may Shield a damaged Vehicle unit
      blackSquadronScoutWing: "JTL_202",   // 4/6 Space, cost 5 — you play an upgrade on it: may attack, +1/+0
      guerillaSoldier: "JTL_218",          // 2/3 Ground, cost 3 — WP: 3 indirect to a player; base hit → ready
      stolenATHauler: "JTL_221",           // 4/5 Space, cost 3 — WD: opponent may play it from the discard free
      razorCrestRideForHire: "JTL_223",    // 3/5 Space, cost 4 — Pilot attaches: bounce a cheap/exhausted unit
      tieDaggerVanguard: "JTL_239",        // 2/2 Space, cost 3 — WP: may deal 2 to a damaged unit
      fettsFirespray: "JTL_240",           // 4/4 Space, cost 4 — WP/OA: 1 indirect (2 with Boba Fett)
      quasarTieCarrier: "JTL_243",         // 5/7 Space, cost 6 — OA: TIE Fighter token
      sabinesMasterpiece: "JTL_250",       // 3/3 Space, cost 3 — OA: one effect per aspect you control
      houndsTooth: "JTL_185",
      admiralYularen: "JTL_047",
      rampart: "JTL_182",
      moffGideon: "JTL_188",
      interceptorAce: "JTL_034",
    },
    lof: {
      jocastaNu: "LOF_248",
      yoda: "LOF_101",
      theDaughter: "LOF_252",
      secondSister: "LOF_184",
      watto: "LOF_065",
      peliMotto: "LOF_258",
      caretakerMatron: "LOF_243",
      stingerMantis: "LOF_198",
      adeptOfAnger: "LOF_178",
      paladinTrainingCorvette: "LOF_099",
      priestessesOfTheForce072: "LOF_072",
      grapplingGuardian: "LOF_071",
      jediGuardian: "LOF_049",
      ezraBridger: "LOF_046",
      jediVector: "LOF_244",
      refugeeOfThePath: "LOF_242",
      theSon: "LOF_237",
      scimitar: "LOF_233",
      kyloRen: "LOF_229",
      lothCat: "LOF_207",
      vernestraRwoh: "LOF_195",
      younglingPadawan: "LOF_193",
      bendu: "LOF_170",
      asajjVentress: "LOF_165",
      quinlanVos: "LOF_163",
      merrin: "LOF_160",
      infusedBrawler: "LOF_156",
      pazVizsla: "LOF_153",
      cinDrallig: "LOF_150",
      kiAdiMundi: "LOF_146",
      jediStarfighter: "LOF_144",
      adiGallia: "LOF_142",
      mazKanata: "LOF_111",
      malakili: "LOF_108",
      acclamatorAssaultShip: "LOF_106",
      leiaOrgana: "LOF_098",
      obiWanKenobi: "LOF_096",
      pointRainReclaimer: "LOF_092",
      captainEnoch: "LOF_083",
      aurraSingPatientAndDeadly: "LOF_179", // 1/4 Ground, Cunning/Villainy, Hidden + Raid
      armyOfTheDead: "LOF_236", // 7/6 Ground Villainy, no abilities
      drk1ProbeDroid: "LOF_155", // 2/3 Ground — WP: may defeat a non-unique upgrade
      hk87AssassinDroid: "LOF_235", // 4/4 Ground — WD: 2 damage to each ground unit
      lorSanTekka: "LOF_095", // 3/2 Ground, unique — WD: may give Experience to a unique unit
      huntingNexu: "LOF_162", // reprint of SHD_168 — Raid 2 with another Aggression unit
      medicalFrigate: "LOF_250", // reprint of SOR_059 — On Attack: may heal 2 from another unit
      raveningGundark: "LOF_259", // 5/4 Ground — When Played: deal 1 to a ground unit (mandatory)
      jTypeNubianStarship: "LOF_194", // 2/4 Space — WP: draw; WD: discard a card from your hand
      maceWinduLeaping: "LOF_149", // 6/6 Ground Force Jedi Republic, Overwhelm + When Played
      rey: "LOF_148", // With Palpatine's Power — 5/5 Ground, "when you draw this card" reveal
      curiousFlock: "LOF_255", // 1/1/1 Ground Creature — When Played: pay up to 6 for that many XP
      kelleranBeq: "LOF_100",
      darthMalak: "LOF_234",
      sithLegionnaire: "LOF_081", // Sith/Trooper Ground — non-unique Sith unit, not a leader
      jediConsular: "LOF_094",
      hyperspaceWayfarer: "LOF_119", // 4/10 Space, no abilities — a durable test defender
      grogu: "LOF_246",
      gungi: "LOF_093",
      babuFrik: "LOF_206",
      nightsisterWarrior: "LOF_059",
      hk47: "LOF_130",
      darthVader: "LOF_037",
      priestessesOfTheForce: "LOF_072",
      strikeship: "LOF_131",
      witchOfTheMist: "LOF_154",
      theLegacyRun: "LOF_213",
      outerRimMystic: "LOF_112", // 2/6 Ground, cost 3, Command, Force+Fringe, no abilities
      sandtrooperCavalry: "LOF_232",
      vanee: "LOF_082",
      darthTyranus: "LOF_231",
      itinerantWarrior: "LOF_048",
      yaddle: "LOF_045",
      theFather: "LOF_260",
      oggdoBogdo: "LOF_063",
      guardianOfTheWhills: "LOF_058",
      karis: "LOF_031",
      anakinSkywalkerChampionOfMortis: "LOF_070",
      hyenaBomber: "LOF_158",
      lukeSkywalker: "LOF_249", // A Hero's Beginning — 3/5 Ground, unique
      eethKoth: "LOF_097",
      talzinsAssassin: "LOF_035",
      deceptiveShade: "LOF_180", // 2/3 Ground Sith/Undead (not Night), Villainy, cost 2
      oldDaka: "LOF_036", // 6/6 Ground Force/Night, When Played defeat-and-replay a Night unit
      acolyteOfTheBeyond: "LOF_129", // 2/3 Ground Sith, On Attack/When Defeated create the Force
      purgeTrooper: "LOF_133", // 4/2 Ground Imperial/Trooper, When Played 2 dmg to a Force unit
      heavyMissileGunship: "LOF_134", // 4/3 Space Separatist/Droid, Action: 2 dmg to a ground unit
      scythe: "LOF_135", // 3/5 Space Imperial/Inquisitor, On Attack +2/+0 to another Inquisitor
      awakenedSpecters: "LOF_066", // 4/5 Ground Night — no card text, a plain Night body
      pongKrell: "LOF_038",
      darthSidious: "LOF_039",
      owenLars: "LOF_057",
      padawanStarfighter: "LOF_060",
      axeWoves: "LOF_062",
      chirrutImwe: "LOF_067",
      drengirSpawn: "LOF_086",
      eighthBrother: "LOF_087",
      supremacy: "LOF_089",
      kaadu: "LOF_114",
      thePurrgilKing: "LOF_121",
      savageOpress: "LOF_137",
      kitFistosAethersprite: "LOF_147",
      jediInHiding: "LOF_159",
      blockadeRunner: "LOF_166",
      baylanSkoll: "LOF_185",
      marchionRo: "LOF_186",
      bd1: "LOF_191",
      quiGonJinn: "LOF_200",
      tuskenTracker: "LOF_209",
      dooku: "LOF_211",
      jediKnight: "LOF_145",
      dume: "LOF_055",
      tauntaun: "LOF_064",
      saeseeTiin: "LOF_167",
      t6Shuttle1974: "LOF_047",
      luthenRael: "LOF_068",
      dagoyanMaster: "LOF_115",
      sifoDyas: "LOF_117",
      zuckuss: "LOF_204",
    },
    twi: {
      droidekaSecurity: "TWI_037",
      sabineWren: "TWI_195",
      masAmedda: "TWI_101",
      finn: "TWI_053",
      theInvisibleHand: "TWI_234",
      soullessOne: "TWI_179",
      resolute: "TWI_151",
      steelaGerrera: "TWI_146",
      theZilloBeast: "TWI_067",
      barrissOffee: "TWI_042",
      freelanceAssassin: "TWI_212",
      republicAttackPod: "TWI_197",
      wolfPackEscort: "TWI_191",
      eliteP38Starfighter: "TWI_181",
      generalsGuardian: "TWI_083",
      tradeFederationShuttle: "TWI_060",
      royalGuardAttache: "TWI_059",
      knightOfTheRepublic: "TWI_049",
      b1AttackPlatform: "TWI_133",      // 5/2 Ground Separatist/Droid/Trooper, cost 3, no text
      ahsokaTanoUnit: "TWI_194",           // Jedi unit — Ahsoka Tano by title
      calculatingMagnaGuard: "TWI_033",   // 3/4 Ground — WP / friendly unit defeated: Sentinel this phase
      morganElsbethKeeper: "TWI_035",     // 3/6 Ground — Restore 1; OA: may defeat another friendly unit → draw
      devastatingGunship: "TWI_036",      // 3/5 Space — Grit; WP: defeat an enemy with ≤2 remaining HP
      providenceDestroyer: "TWI_038",     // 5/7 Space — Exploit 2; OA: enemy space unit –2/–2
      malevolence: "TWI_039",             // 7/7 Space — Exploit 4, Restore 2; WP: enemy –4/–0 and can't attack
      outspokenRepresentative: "TWI_043", // 0/3 Ground — Sentinel w/ Republic; WD: Clone Trooper
      kashyyykDefender: "TWI_044",        // 0/5 Ground — Grit; WP: heal ≤2 from another unit, take that much
      captainTypho: "TWI_046",            // 2/4 Ground — WP/OA: a unit gains Sentinel this phase
      luminaraUnduliSoftSpoken: "TWI_050", // 4/9 Ground — Coordinate Grit; WP: heal a base 1 per friendly unit
      multiTroopTransport: "TWI_066",     // 3/6 Ground — Exploit 2; OA: Battle Droid
      admiralYularenAdvising: "TWI_092",  // 2/5 Ground — Restore 1; other friendly Heroism units +0/+1
      republicDefenseCarrier: "TWI_098",  // 6/7 Space — Sentinel; 1 less per enemy unit
      obedientVanguard: "TWI_104",        // 1/1 Ground — Raid 1; WD: may give a Trooper +2/+2
      osiSobeck: "TWI_115",               // 3/6 Ground — Exploit 3; WP: capture a ground unit costing ≤ resources paid
      boKatanDeathWatch: "TWI_130",       // 2/3 Ground — +1/+0 with another Trooper
      asajjVentressAssassin: "TWI_134",   // 2/4 Ground — Exploit 2; OA: +3/+0 if another Separatist attacked
      countDookuFallenJedi: "TWI_138",    // 6/6 Ground — Exploit 2, Overwhelm; WP: exploited powers as damage
      jesse: "TWI_145",                   // 4/4 Ground — Raid 1; WP: opponent creates 2 Battle Droids
      senatorialCorvette: "TWI_148",      // 5/4 Space — Saboteur; WD: each opponent discards a card
      lowAltitudeGunship: "TWI_149",      // 6/5 Ground — Overwhelm; WP: 1 damage per friendly Republic unit
      sawGerreraResistance: "TWI_150",    // 4/8 Ground — Raid 2; OA: at 15+ base damage, 1 to each enemy ground unit
      hevy: "TWI_164",                    // 4/4 Ground — Coordinate Raid 2; WD: 1 to each enemy ground unit
      aurraSingCrackshot: "TWI_166",      // 7/6 Ground — Overwhelm; enemy ground unit attacks your base: ready
      heavyPersuaderTank: "TWI_167",      // 6/5 Ground — Exploit 2; WP: may deal 2 to a ground unit
      rushClovisScion: "TWI_183",         // 3/5 Ground — Raid 2; OA: Battle Droid if defender has no ready resources
      tacticalDroidCommander: "TWI_184",  // 4/4 Ground — Exploit 2; play another Separatist: may exhaust a cheaper unit
      enfysNestChampion: "TWI_198",       // 5/7 Ground — Saboteur; WP/OA: may bounce a weaker enemy non-leader
      geonosisPatrolFighter: "TWI_215",   // 3/2 Space — Exploit 2; WP: may bounce a non-leader costing ≤3
      fives: "TWI_216",                   // 5/5 Ground — Saboteur; you play an event: may recycle a Clone → draw
      triDroidSuppressor: "TWI_217",      // 4/7 Ground — Exploit 2; WP: exhaust an enemy ground unit
      battleDroidLegion: "TWI_235",       // 6/5 Ground — Exploit 2; WD: 3 Battle Droids
      atteVanguard: "TWI_247",            // 6/9 Ground — Restore 3; WD: 2 Clone Troopers
      jarJarBinks: "TWI_202",     // Foolish Gungan — 2/3 Ground, cost 2 Cunning×2, unique
      patrollingVWing: "TWI_107", // reprint of SOR_111 — When Played: draw a card
      volunteerSoldier: "TWI_254", // reprint of SOR_248 — Raid 1; costs 1 less with a Trooper
      favorableDelegate: "TWI_208", // 1/5 Ground — WP: draw; WD: discard a card from your hand
      generalGrievousTrophyCollector: "TWI_034",
      obiWansAethersprite: "TWI_048",
      poggleTheLesser: "TWI_080",
      huyang: "TWI_110",
      darthMaulRevengeAtLast: "TWI_135",
      misterBones: "TWI_154",
      runeHaako: "TWI_031",
      wartimeTradeOfficial: "TWI_032",
      padawanStarfighter: "TWI_058",
      vultureInterceptorWing: "TWI_063",
      kraken: "TWI_084",
      captainRexLeadByExample: "TWI_097",
      oomSeriesOfficer: "TWI_131",
      savageOpressMonster: "TWI_137",
      batchBrothers: "TWI_144",
      anakinSkywalkerMaverickMentor: "TWI_147",
      vanguardDroidBomber: "TWI_160",
      relentlessRocketDroid: "TWI_163",
      kitFisto: "TWI_165", // 7/6 Ground Force/Jedi, Saboteur + Coordinate
      infiltratingDemolisher: "TWI_182",
      echoArcTrooper: "TWI_090",
      republicTacticalOfficer: "TWI_091", // 1/4 Ground Republic/Clone, When Played attack-with
      phaseIClonetrooper: "TWI_241", // 3/2 Ground Republic/Clone/Trooper, no card text
      stalwart332nd: "TWI_240", // 1/2 Ground Republic/Clone/Trooper, Coordinate +1/+1
      tranquility: "TWI_246", // 7/6 Space Republic/Vehicle/Capital Ship
      shaakTi: "TWI_094",
      anakinsInterceptor: "TWI_142",
      admiralTrench: "TWI_086",
      sanHill: "TWI_186",
      r2d2FullOfSolutions: "TWI_193",
      battleDroidEscort: "TWI_229",
      droidStarfighter: "TWI_228", // 1/1 Space, Villainy only — a single-aspect cost test card
      superBattleDroid: "TWI_230", // 4/3 Ground Separatist/Droid/Trooper, no card text
      brainInvaders: "TWI_255", // 2/4 Ground — each leader loses all abilities except epic actions
      wartimeChancellor: "TWI_203", // Chancellor Palpatine (unit) — 2/6 Ground, token-ready static
      hotshotVWing: "TWI_209",     // 3/2 Space, Cunning only — a single-aspect cost test card
      cloneHeavyGunner: "TWI_158",
      separatistCommando: "TWI_180",
      confederateCourier: "TWI_079",
      hailfireTank: "TWI_233",
      subjugatingStarfighter: "TWI_112",
      confederateTriFighter: "TWI_132",
      the501stLiberator: "TWI_109",
      kalani: "TWI_085",
      clone: "TWI_116",
      aggrievedParliamentarian: "TWI_252",
      ziroTheHutt: "TWI_185",
      magnaguardWingLeader: "TWI_082",
      slyMoore: "TWI_211",
      satineKryze: "TWI_047",
      luxBonteri: "TWI_210",
    },
    sec: {
      aatIncinerator: "SEC_169",
      valiantCommando: "SEC_150",
      chancellorValorum: "SEC_107",
      umbaranMobileCannon: "SEC_067",
      populistAdvisor: "SEC_041",
      velSartha: "SEC_224",
      ebonHawk: "SEC_219",
      soullessOne: "SEC_190",
      cintaKaz: "SEC_172",
      mirajScintel: "SEC_139",
      arihndaPryce: "SEC_136",
      c3po: "SEC_093",
      congressOfMalastare: "SEC_064",
      darthSion: "SEC_035",
      inspiringSenator: "SEC_261",
      b2emo: "SEC_248",
      hunter: "SEC_208",
      lightmaker: "SEC_207",
      corellianHounds: "SEC_170",
      crosshair: "SEC_162",
      assassinProbe: "SEC_263",
      heroicArc170: "SEC_254",
      covertOperative: "SEC_253",
      maarvaAndor: "SEC_252",
      highCommandCouncilor: "SEC_249",
      fnTrooperCorps: "SEC_243",
      politicalBully: "SEC_241",
      huttCartelStarfighter: "SEC_240",
      emissarysSheathipede: "SEC_215",
      rebelPropagandist: "SEC_202",
      juniorSenator: "SEC_200",
      bailOrgana: "SEC_198",
      lurkingSnubFighter: "SEC_189",
      academyDisciplinarian: "SEC_165",
      alexsandrKallus: "SEC_155",
      innerRimCoalition: "SEC_154",
      fulminatrix: "SEC_142",
      nabooSecurityForce: "SEC_120",
      kinoLoy: "SEC_114",
      renownedDignitaries: "SEC_102",
      belovedOrator: "SEC_097",
      theedSecurity: "SEC_095",
      premorPersonnelCarrier: "SEC_089",
      senateWarden: "SEC_059",
      dhaniPilgrim: "SEC_055",
      theChancellorsShuttle: "SEC_027",
      punishingOne: "SEC_171",
      warriorOfClanOrdo: "SEC_164",
      kazudaXiono: "SEC_151",
      drydenVos: "SEC_137",
      directorKrennic: "SEC_090",
      vigil: "SEC_050",
      senatorChuchi: "SEC_045",
      cassianAndor: "SEC_042",
      kyloRensCommandShuttle: "SEC_032",
      imperialDarkTrooper: "SEC_080",   // 3/3 Ground Imperial/Droid/Trooper, cost 2, no text
      craitVeteran: "SEC_251", // 4/3 Ground Resistance/Trooper, cost 3, no text
      jarJarBinksMesaPropose: "SEC_111", // 2/1 Ground, cost 2 — WP: may give another friendly unit +2/+2; Plot
      queenAmidala: "SEC_101", // Championing Her People — 5/3 Ground, Naboo/Official
      populistChampion: "SEC_044", // 3/5 Ground New Republic/Official, cost 3, no text
      supremeCouncilAide: "SEC_237", // 2/2 Ground First Order/Official, cost 1, no text
      cruelCommandos: "SEC_086", // 5/5 Ground Republic Clone Trooper, Sentinel + Overwhelm
      coronet: "SEC_047", // 4/6 Space, unique — Restore 1; each other friendly unit gains Restore 1
      rotundaSenateGuards: "SEC_063", // 4/5 Ground — Sentinel while undamaged (as SOR_048)
      senatorsAide: "SEC_108", // -/3 Ground — +2/+0 while you have the initiative
      hondoOhnakaYouBetterHurry: "SEC_140", // 6/5 Ground, unique — others gain Raid 1; Plot
      skyhopperCanyonRunner: "SEC_214", // 1/4 Ground, cost 1 — Fringe, Vehicle, Speeder; no text
      strikeForceXWing: "SEC_152", // 3/2 Space Rebel Vehicle Fighter, When Played + Plot
      furtiveHandmaiden: "SEC_197", // 2/2 Ground Naboo, cost 1
      blueAce: "SEC_204",          // 4/5 Space Resistance Vehicle, Ambush
      imperialOccupier: "SEC_132", // 2/2 Ground Imperial Trooper
      contrabandStarhopper: "SEC_161", // 2/3 Space Aggression Vehicle, no abilities
      cadBane: "SEC_034",
      captainRex: "SEC_048",
      consularsCruiser: "SEC_117",
      crucible: "SEC_119",
      diplomaticEnvoy: "SEC_109",
      dedraMeeroUnit: "SEC_087",
      unrulyAstromech: "SEC_221",
      huntingAssassinDroid: "SEC_134",
      chancellorPalpatine: "SEC_082",
      isbShuttle: "SEC_083",
      viceAdmiralRampart: "SEC_085",
      dogmaticShockSquad: "SEC_036", // 4/6 Ground, Vigilance/Villainy — Sentinel, Plot, no When Played
      bardottanOrnithopter: "SEC_062", // 3/4 Space, Vigilance — When Played: may disclose Vigilance, draw
      nalaSe: "SEC_065",
      gnkPowerDroid: "SEC_110",
      outerRimConstable: "SEC_163",
      darthTraya: "SEC_188",
      karisNemik: "SEC_148",
      grandAdmiralThrawn: "SEC_193",
      sithAssassin: "SEC_238",
      darthNihilus: "SEC_244",
      garindan: "SEC_186",
      nuteGunray: "SEC_031",
      slyMoore: "SEC_033",
      escapePod: "SEC_056",
      landoCalrissian: "SEC_068",
      majorPartagaz: "SEC_081",
      masAmedda: "SEC_084",
      firstLight: "SEC_088",
      minaBonteri: "SEC_094",
      captainTypho: "SEC_098",
      monMothma: "SEC_103",
      theEliteSquad: "SEC_143",
      chopper: "SEC_147",
      kaydelConnix: "SEC_149",
      theMandalorian: "SEC_209",
      synaraSan: "SEC_225",
      tradeFederationDelegates: "SEC_191",
      taylanderShuttle: "SEC_115",
      emissariesFromRyloth: "SEC_206",
      zitonMoj: "SEC_168",
      remoteEscortTank: "SEC_255",
      theGalleon: "SEC_141",
      regulationsBureaucrat: "SEC_216",
      screechingTieFighter: "SEC_185",
      talaDurith: "SEC_203",
      sawGerrerasUWing: "SEC_174",
      ornFreeTaa: "SEC_112",
      luthensHaulcraft: "SEC_153",
      duchesssInvestigators: "SEC_223",
      ahsokaTano: "SEC_096",
      chairmanPapanoida: "SEC_159",
      libertine: "SEC_212",
      muckrakerCrabDroid: "SEC_135",
      generalGrievous: "SEC_187",
      grandMoffTarkin: "SEC_192",
      obiWanKenobi: "SEC_205",
      eliaKane: "SEC_242",
      syrilKarn: "SEC_133",
      cantwellArrestorCruiser: "SEC_037",
      cikatroVizago: "SEC_218",
      hiredSlicer: "SEC_220",
      willrowHood: "SEC_061",
      inspectorsShuttle: "SEC_260",
      galenErso: "SEC_046",
    },
    law: {
      sebulbasPodracer: "LAW_176",
      anakinSkywalker: "LAW_088",
      canyonFrontrunner: "LAW_228",
      anakinsPodracer: "LAW_219",
      hiddenHandSupplier: "LAW_257",
      fettsFirespray: "LAW_252",
      blackSunCabalist: "LAW_249",
      milodonRider: "LAW_240",
      bixCaleen: "LAW_236",
      ladyProxima: "LAW_235",
      championsKt9Podracer: "LAW_232",
      weequayPirate: "LAW_231",
      rookieRocketJumper: "LAW_227",
      cutthroatPodracer: "LAW_213",
      tantiveIv: "LAW_109",
      interrogationDroid: "LAW_075",
      targetTagger: "LAW_157",   // may attack, Bounty Hunter +2/+0
      profiteeringHunter: "LAW_151",   // another friendly +1/+1
      jauntyLightFreighter: "LAW_147",   // XP per aspect
      r2d2PartOfThePlan: "LAW_145",   // top 5 shares aspect
      intimidatorCitadelOverwatch: "LAW_140",   // resources -> Credits
      syndicateSpiceRunner: "LAW_136",   // top 3 Underworld
      bibFortunaDieWannaWanga: "LAW_134",   // Credit with another Underworld
      industriousTeam: "LAW_124",   // may defeat <=4 HP unit
      maxReboBandJatzWailers: "LAW_071",   // regroup Credit
      l337RadicalInstigator: "LAW_063",   // Hidden; search Droids
      chopperSpectreThree: "LAW_055",   // Raid 1; Experience
      defiantHammerhead: "LAW_062", // 6/6 Space — On Attack: +4/+0 then defeat itself
      asajjVentressReluctantHunter: "LAW_061", // 3/3 Ground — WP: may ready another Bounty Hunter
      jangoFettWilyMercenary: "LAW_087", // 6/5 Ground — Shielded; On Attack (upgraded): exhaust an enemy
      millenniumFalconDodgingPatrols: "LAW_068", // same title as JTL_249, different subtitle
      landoCalrissianEyesOpen: "LAW_108", // 4/5 Ground — Sentinel; attacker gets -1/-0 while it defends
      cloudRiderVeteran: "LAW_181", // 1/4 Ground — On Attack: deal 2 damage to a base
      streetGangRecruiter: "LAW_261", // reprint of SHD_260 — WP: may return an Underworld card from discard
      doggedPursuers: "LAW_198", // 5/5 Ground — WP: may pay 1 to deal 2 damage to a ground unit
      theBladeWing: "LAW_241", // reprint of SOR_202 — WP: may return a non-leader unit
      mercenaryFleet: "LAW_164", // 10/10 Space Vehicle, no abilities — a legal Pilot host
      bWingSkirmisher: "LAW_183", // 4/4 Space Rebel Vehicle Fighter, When Played
      beilertValance: "LAW_051", // 3/6 Ground Underworld Bounty Hunter, On Attack
      highsinger: "LAW_059",   // 4/2 Ground Droid/Bounty Hunter, Command+Aggression
      tobiasBeckett: "LAW_002", // deployed leader unit side
      admiralMottiLaw: "LAW_139",
      imperialDoorTechnician: "LAW_097",
      scavengingSandcrawler: "LAW_238",
      bt1: "LAW_173",
      tripleZero: "LAW_174",
      k2so: "LAW_079",
      galenErso: "LAW_233",
      zebOrellios: "LAW_045",
      chioFain: "LAW_048",
      honnah: "LAW_050",
      ig88: "LAW_042",
      lawbringer: "LAW_101",
      expendableMercenary: "LAW_159",
      sabineWren: "LAW_078",
      shieldedHauler: "LAW_122",
      ohnakaGangBandits: "LAW_199",
      vigilantScouts: "LAW_120",
      guildAmbushTeam: "LAW_239",
      cavernAngelsXWing: "LAW_189",
      salaciousCrumbLaw: "LAW_210", // 0/2 Ground Underworld/Creature, Raid 2 + Jabba enters-ready
      cassianAndorLaw: "LAW_056", // 4/4 Ground Rebel — watches every friendly unit's attack
      benthicTwoTubesLaw: "LAW_057", // 3/2 Ground Underworld/Trooper, On Attack + When Defeated
      honorBoundPartisan: "LAW_058", // 2/2 Ground Rebel/Twi'lek, When Played + When Defeated
      bobaFettForAPrice: "LAW_214", // 6/5 Ground Underworld/Bounty Hunter, pay 1 → 3 damage
      chewbaccaMightyRescuer: "LAW_034", // 4/4 Ground Rebel/Wookiee, Overwhelm + When Attack Ends
      theStranger: "LAW_086",
      rioDurantBecketts: "LAW_093",           // 2/5 Ground — WP: may bounce a ≤3-cost unit; its owner may replay it free (Shielded)
      finnLookingCloser: "LAW_095",           // 6/5 Ground — Ambush; OA: may Shield a non-unique unit
      governorsShuttle: "LAW_099",            // 2/4 Space — WP: each player chooses a unit they control; defeat them
      cintaKaz: "LAW_105",                    // 3/5 Ground — Sentinel while upgraded
      defiantScrapper: "LAW_106",             // 3/4 Ground — WP: may defeat an enemy Credit
      swoopBikeMarauder: "LAW_107",           // 4/4 Ground — OA: draw a card
      phoenixSquadronFighters: "LAW_110",     // 6/6 Space — costs 1 less per friendly damaged unit
      rodianBondsman: "LAW_116",              // 2/3 Ground — WD: each player creates a Credit
      conveyexSecurityCaptain: "LAW_117",     // 2/4 Ground — enemy Credits lose their abilities
      cantoBightSecurity: "LAW_121",          // 3/5 Ground — Sentinel; On Defense: create a Credit
      ruthlessDuo: "LAW_137",                 // 3/5 Ground — WP: with another Villainy unit, may deal 2 to a ground unit
      scarifLieutenant: "LAW_142",            // 2/1 Ground — WD: XP to a friendly Rebel
      phantomSpectreShuttle: "LAW_144",       // 2/2 Space — WP: may play a Heroism unit from hand, +XP
      smugglersYt2400: "LAW_148",             // 4/5 Space — Ambush; WP: may pay 1 → +1/+1
      reySkywalker: "LAW_149",                // 9/9 Ground — can't be taken control of / defeated by enemy abilities
      khetannaUponTheDuneSea: "LAW_158",      // 2/4 Ground — WP/OA: next Underworld unit costs 1 less
      sarlaccOfCarkoon: "LAW_163",            // 8/9 Ground — OA: discard unit → deck bottom, damage = its power
      persecutorFireOverScarif: "LAW_178",    // 9/7 Space — WP/OA: arena choice, 3 to each unit
      weazelFightingBack: "LAW_182",          // 2/3 Ground — OA: another friendly unit gains Raid 2
      aerieCloudRider: "LAW_184",             // 3/7 Space — OA: 2 to an enemy ground unit and 2 to a base
      benSoloFacingTheLight: "LAW_185",       // 8/8 Ground — Hidden; WP/WD: ready another friendly, can't be attacked
      arvelSkeenWinAndWalkAway: "LAW_191",    // 4/3 Ground — WP/OA: may defeat a Credit → 1 damage
      overchargedTransport: "LAW_195",        // 4/3 Space — WP/WD: may defeat an upgrade on a space unit
      lieutenantGornIDeserveWorse: "LAW_221", // 4/4 Ground — OA: take an enemy Credit
      roseTicoNowItsWorthIt: "LAW_223",       // 5/5 Ground — enters ready with a non-unique unit
      libertyDrawTheirFire: "LAW_224",        // 9/7 Space — Sentinel; WP/OA: exhaust an enemy unit, bounce its cheap upgrades
      taramynBarcona: "LAW_040",              // 4/6 Ground — WP: may defeat a Credit → XP to itself and another unit
      chirrutImweLaw: "LAW_046",              // 8/6 Ground — Saboteur; WAE: dealt base damage → may heal 4 from another unit
      bazeMalbusGoodLuck: "LAW_047",          // 6/8 Ground — Sentinel; healed → may deal that much to a unit
      theMandalorianLetsSeeThePuck: "LAW_052", // 6/5 Ground — WP draw; drawing in the action phase → Shield
      dengarTakeYourShot: "LAW_053",          // 4/3 Ground — highest-cost enemy defeated → Credit (once a round)
      maulMasterOfTheShadowCollective: "LAW_054", // 6/8 Ground — Overwhelm; WAE: base damage → borrow a unit
      zuckussDangerous: "LAW_064",            // 3/5 Ground — Saboteur; OA with another Bounty Hunter: power damage to ground
      fourLomDevious: "LAW_065",              // 4/5 Ground — WP: may attack with a Bounty Hunter, even exhausted
      jynErsoTakeTheNextChance: "LAW_067",    // 2/2 Ground — WP: XP to a unit OR exhaust a unit
      theGhostHomeOfTheSpectres: "LAW_069",   // 4/4 Space — WP: XP + Shield to a unit (2 with Vigilance/Aggression)
      vultSkerrissDefender: "LAW_076",        // 3/3 Space — WP: Shield if you discarded; OA: 1 dmg + exhaust a space unit
      lukeSkywalkerProfitOrBeDestroyed: "LAW_080", // 9/7 Ground — WP: opponent picks Credit+ready or you deal 5
      krrsantanHitAndRun: "LAW_084",          // 7/7 Ground — Ambush, Overwhelm; Action: discard 2 → return to hand
      kananJarrusSpectreOne: "LAW_089",       // 3/4 Ground — Restore 1; WP: may bounce a cheap unit
      valItsBeenARideBabe: "LAW_091",         // 2/4 Ground — WP: Shield another friendly; WD: Shield an enemy
      twoFacedTroig: "LAW_092",               // 2/4 Ground — Sentinel; WP: may give to opponent → 2 Credits
      shieldDriveOutfitter: "LAW_113",        // 1/3 Ground, cost 1 — WP: may pay 1 → Shield token to a unit
      bosskJoinOurMerryBand: "LAW_031",       // 3/5 Ground — OA: +1/+1 to a unit, may give –1/–1 to a unit
      cadBaneNowItsMyTurn: "LAW_032",         // 6/6 Ground — Shielded, Overwhelm; OA: defeat Credits → XP
      ezraBridgerSpectreSix: "LAW_035",       // 4/5 Ground — Raid 1; WP: may heal 2 (4 with Aggression/Cunning)
      obiWanKenobiProtectorOfFelucia: "LAW_036", // 7/7 Ground — Sentinel; 7+ units → printed 7/7
      hanSoloHibernationSick: "LAW_037",      // 1/1 Ground — Shielded; OA: XP to himself
      lattsRazziDeadlyWhipmaster: "LAW_039",  // 2/1 Ground — WP: Shield or XP, then damage = power to enemy ground
      ricketyQuadjumper: "LAW_115",
      bankJobFugitives: "LAW_262",
      partisanUWing: "LAW_161",
      getawayFreighter: "LAW_155",
      bodhiRook: "LAW_104",
      undercityHuntingTeam: "LAW_138",
      braccaShipbreaker: "LAW_192",
      shiftySuspects: "LAW_197",
      criminalContact: "LAW_258",
      brokenHorn: "LAW_083",
      midRimSharpshooter: "LAW_193",
      houndsTooth: "LAW_033",
      boontaEveFlagbearer: "LAW_112",
      c3PO: "LAW_152",
      theMasterCodebreaker: "LAW_229",
      quiGonJinn: "LAW_237",
      doctorAphra: "LAW_194",
      rogueOne: "LAW_119",
      jabbasRancor: "LAW_216",
      patientHunter: "LAW_073",
      malakili: "LAW_212",
      hondoOhnaka: "LAW_094",
      hunterForHire: "LAW_156",
      mazKanata: "LAW_074",
      vermillion: "LAW_215",
    },
    ash: {
      eyeOfSion: "ASH_245",
      pathfinderSergeant: "ASH_106",
      wookieeChieftain: "ASH_175",   // 4/6 Ground Wookiee, not unique — a Wookiee fixture that never trips the unique rule
      anakinYouWereRightAboutMe: "ASH_255",   // Hidden, Saboteur; Shield another friendly unit
      deathTrooperSquad: "ASH_242", // 5/4 Ground Villainy, no abilities
      enoch: "ASH_027",
      pazVizslaBrighterFuture: "ASH_028",
      tatooineRepulsorTrain: "ASH_035",
      purrgilUltra: "ASH_038",
      heraSyndullaRenegadeGeneral: "ASH_031",
      barrissOffee: "ASH_044",
      homeOne: "ASH_065",
      palaceChefDroid: "ASH_073",
      nebulonCFrigate: "ASH_081",
      captainPellaeon: "ASH_093",
      atStRaider: "ASH_098",
      mandalorianFlagship: "ASH_113",
      lang: "ASH_123",
      theTwins: "ASH_127",
      zebOrrelios: "ASH_161",
      helixStarfighter: "ASH_221",
      theMandalorianDevotedRescuer: "ASH_062",
      theArmorerSecrecyIsOurSurvival: "ASH_064",
      wicket: "ASH_034",
      shinHatiGoingSomewhere: "ASH_049",
      koskaReeves: "ASH_079",
      crixMadine: "ASH_108",
      childrenOfTheWatch: "ASH_111",
      traskWalker: "ASH_133",
      ninthSister: "ASH_148", // 5/4 Ground, Shielded + spend-a-Shield damage prevention
      dinosaurTurtle: "ASH_131", // 7/7 Ground Creature, cost 6, Command only — clean cost fixture
      remnantOfficial: "ASH_076", // 3/3 Ground, Restore 2 and nothing else — clean Restore fixture
      bWingRearguard: "ASH_078", // 3/5 Space Rebel Vehicle Fighter, conditional Sentinel
      lothalEWing: "ASH_057", // 2/3 Space New Republic Vehicle Fighter, conditional Restore 2
      antDroid: "ASH_116",
      ravager: "ASH_102",
      poeDameron: "ASH_040",
      moffGideonRemnantCommander: "ASH_097",
      helgait: "ASH_195",
      praetorianElite: "ASH_145",
      outlandProtector: "ASH_117",
      fangFighterSquadron: "ASH_130",
      flankingTieInterceptor: "ASH_215",
      mosEisleyModifier: "ASH_074",
      remnantInterceptor: "ASH_095",
      blurrg: "ASH_121",
      honorableNiteOwl: "ASH_154",
      unsanctionedPatrol: "ASH_222",
      marroksFiendFighter: "ASH_241",
      domesticatedLothCat: "ASH_068",
      emperorsMessenger: "ASH_189",
      perideaBandit: "ASH_190", // 4/1 Ground, cost 2, Cunning+Villainy, no abilities
      doctorPershing: "ASH_072",
      leiaOrgana: "ASH_059",
      gozantiAssaultCarrier: "ASH_099",
      r5d4: "ASH_156",
      migsMayfeld: "ASH_168",
      mandosN1Starfighter: "ASH_203",
      ezraBridger: "ASH_209",
      yellowAcesBomber: "ASH_253",
      scionShuttle: "ASH_046",
      carsonTeva: "ASH_202",
      grandAdmiralThrawn: "ASH_033",
      rukh: "ASH_036",
      redLeader: "ASH_037",
      morganElsbeth: "ASH_050",
      theGreatMothers: "ASH_101",
      halo: "ASH_223",
      snubFighterSquadron: "ASH_194",
      marrok: "ASH_030",
      rancorKeeper: "ASH_032",
      coronaFour: "ASH_043",
      huyang: "ASH_056",
      atAttinSafetyDroid: "ASH_070",
      summaVerminoth: "ASH_083",
      ferryDroid: "ASH_218",
      boKatanKryze: "ASH_105",
      t6Shuttle1974: "ASH_109",
      lukeSkywalker: "ASH_112",
      warriorOfClanKryze: "ASH_120",
      protectorateFighter: "ASH_124",
      queenSoruna: "ASH_132",
      mortarTrooper: "ASH_142",
      vanesSnubFighter: "ASH_144",
      justifier: "ASH_146",
      theCyborgMech: "ASH_147",
      eviscerator: "ASH_149",
      greenLeader: "ASH_153",
      dangerSquadronWingmen: "ASH_157",
      hanSolo: "ASH_158",
      clanVizslaSoldier: "ASH_165",
      flarestarAttackShuttle: "ASH_167",
      desertSharpshooter: "ASH_170",
      pegasusTriWing: "ASH_171",
      razorCrest: "ASH_172",
      starfortressHeavyBomber: "ASH_174",
      inspiringVeteran: "ASH_205",
      imposingScoutWalker: "ASH_176",
      executor: "ASH_197",
      shinHatisFiendFighter: "ASH_191",
      bladeThree: "ASH_204",
      bobaFettsRancor: "ASH_179",
      gorianShardsCorsair: "ASH_196",
      kelleranBeq: "ASH_206",
      heroicPurrgil: "ASH_207",
      sabineWren: "ASH_208",
      mandalorianScout: "ASH_216",
      remnantLookouts: "ASH_220",
      qira: "ASH_226",
      mouseDroid: "ASH_237",
      attendantNavigator: "ASH_238",
      mandalorianSuperCommandos: "ASH_240",
      darthVader: "ASH_243",
      neel: "ASH_248",
      zealousSoldier: "ASH_251",
      gallofreeTransport: "ASH_254",
      lepRatcatcher: "ASH_259",
      // Leader units (the deployed side of the ASH leaders)
      ahsokaTano: "ASH_009",
      theMandalorian: "ASH_014",
      bothan5: "ASH_128",
      consortiumStarViper: "ASH_122",
      duchesssProtector: "ASH_058",
      covertBelievers: "ASH_080",
      reinforcingLightCruiser: "ASH_051",
      stolenEtaShuttle: "ASH_125",
      trexlerArmoredMarauder: "ASH_082",
      amnestyOfficer: "ASH_214",
      mayorsMajordomo: "ASH_217",
      imperialDefector: "ASH_250",
      alphabetSquadronUWing: "ASH_159",
      knobbyWhiteIceSpider: "ASH_178",
      batteredHaulcraft: "ASH_071",
      outcast: "ASH_041",
      mosEspaWatermonger: "ASH_260",
      reanimatedNightTrooper: "ASH_045",
      garSaxon: "ASH_047",
      cobbVanth: "ASH_060",
      grogu: "ASH_155",
      onyxCinder: "ASH_177",
      galliusRax: "ASH_100",
      axeWoves: "ASH_169",
      greefKarga: "ASH_119",
      jodNaNawood: "ASH_219",
      kachirhoMilitia: "ASH_160",
      clanWrenLoyalist: "ASH_107",
      boKatansGauntlet: "ASH_063",
      the8d8: "ASH_118",
      peliMotto: "ASH_212",
      pitDroidTeam: "ASH_075",
      jabbaTheHutt: "ASH_042",
      baylanSkoll: "ASH_039",
      admiralAckbar: "ASH_110",
      elzarMann: "ASH_224",
      moffJerjerrod: "ASH_094",
      ryderAzadi: "ASH_077",
      preVizsla: "ASH_053",
    },
    ts26: {
      tribunal: "TS26_36",
      jendirianValley_18: "TS26_18",
      darthSidious_13: "TS26_13",
      deployedDroideka: "TS26_77",
      darthSidious: "TS26_13",       // 4/6 Ground, Hidden, Separatist lord
      yoda: "TS26_14",               // 4/4 Ground, cost 5 (2 less with 7+ resources)
      kingKatuunko: "TS26_16",       // 2/4 Ground, grants everyone Restore 1 for the phase
      jendirianValley: "TS26_18",    // 1/5 Space Transport, Restore 1
      colemanTrebor: "TS26_19",      // 2/2 Ground, Hidden
      veteran501st: "TS26_20",       // 0/4 Ground — Grit, Raid 1, Sentinel while undamaged
      assaultLanderLaat: "TS26_23",  // 3/5 Ground Transport
      sundariGauntlet: "TS26_24",    // 6/5 Space, Sentinel + On Defense
      // Leader units (the deployed side of the TS26 leaders)
      countDooku: "TS26_01",
      anakinSkywalker: "TS26_02",
      maul: "TS26_03",
      padmeAmidala: "TS26_04",
      savageOpress: "TS26_05",
      rex: "TS26_06",
      asajjVentress: "TS26_07",
      ahsokaTano: "TS26_08",
      jediGeneral: "TS26_55",
      twilight: "TS26_41",
      reliefFrigate: "TS26_42",
      obiWanKenobi: "TS26_40",
      wartimeRefugee: "TS26_43",
      wartimePirate: "TS26_66",
      coruscantiSpy: "TS26_53",
      rupingRider: "TS26_67",
      wartimeMercenaries: "TS26_54",
      wartimeProfiteer: "TS26_76",
      captainVaughn: "TS26_39",
      r2d2Raid: "TS26_62",
      maulSentinel: "TS26_30",
      zitonMoj: "TS26_29",
      primeMinisterAlmec: "TS26_28",
      moraloEval: "TS26_73",
      jangoFett: "TS26_75",
      barrissOffee: "TS26_78",
      separatistCouncil: "TS26_49",
      fortuneAndGlory: "TS26_27",
      dookusSolarSailer: "TS26_38",
      generalGrievous: "TS26_50",
      boKatanKryze: "TS26_65",
      motherTalzin: "TS26_26",
      lomPyke: "TS26_51",
      c3P0: "TS26_15",
    },
    ibh: {
      lukeSkywalker: "IBH_020", // Do You Read Me? — Restore 2; WP: may deal 3 to a ground unit
      tauntaunMount: "IBH_015",
      tauntaunMount2: "IBH_028",
      tauntaunMount3: "IBH_051",
      millenniumFalconBucketOfBolts: "IBH_031",
      avengerHuntingTheRebels: "IBH_072",
      // Each card has multiple identical printings within IBH; suffix letters are alternate printings.
      echoCoordinator: "IBH_007", // 1/5 Ground, no abilities — survives a hit and barely counters
      firstLegionTrooper: "IBH_055", // 3/4 Ground, cost 3, Vigilance+Villainy, no abilities
      hothTrooper: "IBH_037",        // 2/3 Ground, cost 2, Cunning+Heroism, no abilities
      chewbacca: "IBH_003", chewbaccaB: "IBH_046",
      rogueSquadronSpeeder: "IBH_004", rogueSquadronSpeederB: "IBH_017", rogueSquadronSpeederC: "IBH_034",
      rebellionYWing: "IBH_006", rebellionYWingB: "IBH_024", rebellionYWingC: "IBH_032",
      brightHope: "IBH_014", brightHopeB: "IBH_026",
      ionCannon: "IBH_016", ionCannonB: "IBH_027",
      generalRieekan: "IBH_023", generalRieekanB: "IBH_036",
      hanSolo: "IBH_010", hanSoloB: "IBH_042",
      admiralPiett: "IBH_060", admiralPiettB: "IBH_065",
      hothLieutenant: "IBH_064", hothLieutenantB: "IBH_092",
      imperialDeckOfficer: "IBH_062", imperialDeckOfficerB: "IBH_100",
      ewebGunner: "IBH_069", ewebGunnerB: "IBH_083",
      blizzardForceAtst: "IBH_070", blizzardForceAtstB: "IBH_089", blizzardForceAtstC: "IBH_103",
      deathSquadronStarDestroyer: "IBH_079", deathSquadronStarDestroyerB: "IBH_098",
      lambdaShuttle: "IBH_058", lambdaShuttleB: "IBH_084", lambdaShuttleC: "IBH_090",
      generalVeers: "IBH_068", generalVeersB: "IBH_088",
      surfaceAssaultBomber: "IBH_078", surfaceAssaultBomberB: "IBH_093", surfaceAssaultBomberC: "IBH_094",
      blizzardOne: "IBH_099",
      scoutingTieFighter: "IBH_075", // 2/2 Space Villainy, no abilities — cheap discard-replay fodder
      c3PO: "IBH_019",
      c3PO041: "IBH_041",
      r2D2: "IBH_011",
      r2D2049: "IBH_049",
      admiralOzzel: "IBH_082",
      admiralOzzel085: "IBH_085",
    },
    hmw: {
      remoteScout: "HMW_085",           // WP: search top 8 for an upgrade, draw it
      separatistHarbinger: "HMW_244",   // opponent chooses; may deal 2
      dragonboatFreighter: "HMW_231",   // may Weakness; unique -> exhaust
      rishLooTraitorousMinister: "HMW_200",   // Hidden; steal Weakened enemy until regroup
      cidScalebackCantBeTrusted: "HMW_197",   // opponent picks own unit for Weakness
      qimirEveryoneHasAWeakness: "HMW_196",   // WD: discard top, non-Villainy -> Weakness
      neebrayManta: "HMW_189",   // draw 3
      aggrocrab: "HMW_184",   // 1 less with initiative
      stormchaser: "HMW_180",   // Disaster reveal -> draw
      teeboStripedHunter: "HMW_162",   // Hidden; other Ewoks Hidden
      babwaVenomor: "HMW_152",   // Overwhelm; opponent creates a Beast
      lifetreeCaravan: "HMW_136",   // 3+ units: may resource
      kingGrakchawwaa: "HMW_123",   // resource + ready per other Wookiee
      garnacLetTheHuntBegin: "HMW_104",   // Hidden vs unique; WAE attack
      starlitPurrgil: "HMW_092",   // Restore 2; may exhaust a unit
      peltaReliefFrigate: "HMW_091",   // heal base + unit
      radiantViiNegotiatingForNaboo: "HMW_079",   // may take 3 to gain a Shield
      akobaRestlessRaider: "HMW_052",   // Raid 1; +2/+0 for the phase
      infernoSquad: "HMW_202", // We Can Grieve Later — 3/6 Ground, WP/WD: may deal 1 + Weakness
      captainTarpals: "HMW_254", // 0/2 Ground — Shielded, Raid 2; a 0-power unit for the power floor
      adamantEwoks: "HMW_177",      // 3/2 Ground
      adamantEwoksPromo: "HMWP_014", // promo reprint of HMW_177 — same title, different id
      nightbrotherMaulsGauntlet: "HMW_204",
      ewokBrigade: "HMW_116", // 2/4 Ground, cost 2, no abilities — clean "costs 3 or less" fixture
      victorSquadron: "HMW_203", // 5/5 Space — enters play ready
      coronaSquadronXWing: "HMW_209", // reprint of SHD_199 — On Attack: may ready a resource
      pykeSarisa: "HMW_246", // reprint of SOR_086 — WP: give a unit Sentinel for this phase
      jediInterceptor: "HMW_256", // reprint of SHD_083 — +2/+0 with 6+ resources
      coastalCatamarans: "HMW_093", // 8/8 Ground, cost 7, Vigilance, no abilities
      mae: "HMW_055",               // 2/4 Ground — Ambush + Shielded + Grit, nothing else
      peppiBow: "HMW_073",          // 2/3 Ground — Restore 1 + "+1/+1 while upgraded"
      nuvoVindi: "HMW_062",         // 1/4 Ground — Weakness tokens on play and on an enemy defeat
      zilloClone: "HMW_065",        // 6/6 Ground — other friendly units get -2/-2
      theFirstLegion: "HMW_108",    // 5/5 Ground — On Attack: name a trait, enemy cards lose it
      yordFandar: "HMW_074",        // 1/5 Ground — Sentinel while a base is at 15+ damage
      commanderGree: "HMW_138",     // 3/6 Ground — Raid 4 on 3+ friendly Command icons
      carrionSpike: "HMW_066",      // 3/5 Space — Shielded; scales off upgrades on your base
      rhoMedicalShuttle: "HMW_063", // 3/3 Space — When Played/On Attack: may heal another
      invasionLander: "HMW_111",    // 3/7 Space — When Played: each other friendly +2/+2 this phase
      logray: "HMW_045",            // 1/5 Ground — reacts to a cheap friendly taking damage
      sawGerrera: "HMW_119",        // 3/6 Ground — resources on an opponent's event
      luminaraUnduli: "HMW_124",    // 7/7 Ground — reacts to you playing a unit, incl. herself
      emperorPalpatineConsolidating: "HMW_110", // 3/2 Ground — steal a cheap enemy unit + 2 Weakness
      zamWesell: "HMW_134",         // 2/4 Ground — Hidden; gains friendly leader traits except Force
      viceAdmiralRampart: "HMW_060", // 1/5 Ground — dies in place of a base upgrade
      fettsFirespray: "HMW_053",     // 6/6 Space — friendly ambushers may attack bases
      clevertrapper: "HMW_220",      // Ambush, Ground (keyword not yet registered — see wave notes)
      thirdSister: "HMW_051",        // 6/3 Ground — Overwhelm + the alternating damage chain
      darthVaderAnyMethods: "HMW_043", // 9/8 Ground — Saboteur + search 8, play 2 free, 2 damage
      maceWindu: "HMW_128",         // 4/5 Ground, cost 3, Command, UNIQUE, no abilities
      nalaSe: "HMW_082",            // 1/7 Ground, cost 2, Vigilance, UNIQUE, no abilities
      arenaReek: "HMW_135",         // 4/4 Ground, cost 3, Command, UNIQUE, no abilities
      desperateNantex: "HMW_178",   // 2/3 Space, cost 2, Aggression, no abilities
      rylothRevolutionaryRider: "HMW_258", // 4/3 Ground, cost 3, Heroism, no abilities
      emerieKarr: "HMW_130",        // 2/1 Ground, cost 1 — WP: may 1 damage to another ground unit; own unit → next unit costs 1 less
      v19Skirmisher: "HMW_137",     // 3/3 Space — Sentinel while you control 3+ units
      villageTroublemaker: "HMW_176", // 2/2 Ground, cost 1 — Hidden + Saboteur while you control an Endor base
      surveillanceCruiser: "HMW_247", // 4/4 Space — WP: draw if the opponent has an Endor/Kashyyyk/Naboo/Tatooine base
      queenAmidalaRetakingTheed: "HMW_260", // 4/4 Ground, cost 4 — 2 less with an upgraded base; Restore 2
      jaxxon: "HMW_219",            // 3/3 Ground, cost 1, Cunning, UNIQUE, no abilities
      filthyDianoga: "HMW_155",     // 5/5 Ground, cost 4, Aggression/Villainy, Creature, no abilities
      rexOutservedHisPurpose: "HMW_141", // 5/6 Ground — friendly units with no abilities get +1/+1
      motherTalzinPledged: "HMW_039", // 3/4 Ground — Raid 1; each other friendly unit gains Restore 1
      chiefChirpa: "HMW_164",       // 1/5 Ground Ewok — +1/+0 for each other friendly Ewok unit
      duneSeaNomads: "HMW_167",     // 3/5 Ground — Raid 3, nothing else
      outerRimGarrison: "HMW_146",  // 6/6 Ground, cost 7 — Ambush + Overwhelm, nothing else
      grandArmyMarine: "HMW_072",   // 2/2 Ground Gungan, cost 2 — WP: Shield a friendly Gungan
      krrsantanSanto: "HMW_046",      // 4/4 Ground — WP: may deal (resources − 3) damage to a ground unit
      bossLyonie: "HMW_057",          // 5/5 Ground — WP/OA: copy a token upgrade onto another unit
      nuteGunrayPerfectlyLegal: "HMW_105", // 2/2 Ground — WP: each friendly unit pings a different enemy unit
      boga: "HMW_122",                // 6/6 Ground — WP/WD: replay a non-vehicle unit from discard for 1 less
      childOfDathomir: "HMW_129",     // 1/2 Ground — +2/+0 while you control 3+ units
      soaringCanCell: "HMW_131",      // 1/4 Ground — Raid 1; Ambush with a Kashyyyk base
      geonosianPicador: "HMW_199",    // 2/2 Ground — WP: Beast token, then Weakness a friendly unit
      lukeDreamingFarmboy: "HMW_208", // 1/3 Ground — Raid 1; enters play ready in round 1
      theChieftain: "HMW_212",        // 2/5 Ground — Raid per other Tusken; Tusken defenders +1/+0 per Raid
      pheeGenoa: "HMW_214",           // 5/4 Ground — Hidden; enemy leader deploys: pay 2 or exhaust it
      l337ProgrammedToLearn: "HMW_215", // 5/7 Ground — replay a cheap event from discard, once a phase
      bobaFettFamilyFound: "HMW_225", // 1/5 Ground — Ambush; friendly Ambush units gain Raid 1 + Saboteur
      lakesideShaaks: "HMW_228",      // 4/4 Ground — WP: ready a friendly resource
      awakenedExogorth: "HMW_233",    // 7/7 Space — Hidden; defender gets -3/-0 while it attacks
      occupationOfficer: "HMW_242",   // 3/2 Ground — WP: with 6+ resources, may give a Weakness token
      defoliatorTank: "HMW_248",      // 4/6 Ground Vehicle — Overwhelm; OA: pay 2 → 2 Weakness (non-Droid/Vehicle)
      frenziedTriFighters: "HMW_249", // 5/3 Space — WP: may defeat an upgrade costing 3 or less
      imperialCavalry: "HMW_250",     // 4/4 Ground — WP: Beast token + 1 damage to an enemy unit
      blockadeShip: "HMW_251",        // 5/8 Space — Sentinel; enemy ground units get -1/-0 attacking
      c3poCaptivatingStoryteller: "HMW_255", // 2/3 Ground — WP: +2/+2 to an Ewok and/or a Rebel
      ewokArchers: "HMW_257",         // 2/5 Ground Ewok — Ambush while another unit costs 3 or less
      benKenobiDontBeAfraid: "HMW_261", // 5/5 Ground — WP exhaust ≤3 power unit; OA heal 3 from another
      mylayaRider: "HMW_262",         // 4/4 Ground — WP: Beast token + heal 2 from your base
      wildSpaceWanderer: "HMW_270",   // 3/2 Space — WP: may defeat an upgrade on a base
      fambaaShieldTeam: "HMW_080",  // 4/7 Ground — When Played: Shield each unshielded friendly ground unit
      bossNass: "HMW_077",          // 4/6 Ground Gungan — WP/OA: swap a friendly Gungan's Shield for a shielded Beast
      n1Patroller: "HMW_086",       // 2/2 Space — When Played: may defeat a non-leader with ≤1 remaining HP
      venomousWyyyshokk: "HMW_087", // 3/4 Ground — When Defeated: may Weakness a damaged unit
      numa: "HMW_088",              // 4/4 Ground — Restore 1; prevents 1 of each damage to her
      opeeSeaKiller: "HMW_090",     // 5/6 Ground — Grit while you control a Naboo base
      sandoAquaMonster: "HMW_094",  // 5/9 Ground, cost 8 — Grit; WP: Naboo base → defeat ground units by power budget
      disposableB1: "HMW_103",      // 2/1 Ground, cost 1 — WP: draw if another friendly unit entered play this phase
      tirelessMagnaguard: "HMW_109", // 5/3 Ground, cost 4 — WD: if 5+ power, replay from discard free with 2 Weakness
      leiaOrganaTheseAreMyFriends: "HMW_115", // 2/3 Ground, cost 1 — you play another unit costing ≤3: heal 1 base
      chewbaccaResourcefulWookiee: "HMW_117", // 0/5 Ground — Raid 1 per exhausted resource; Overwhelm if all exhausted
      theMarauder: "HMW_125",       // 5/7 Space, cost 7 — while playing: damage friendly units for −1 cost each
      wroshyrRebel: "HMW_133",      // 0/4 Ground — +1/+0 per 2 resources you control
      howlerPack: "HMW_144",        // 3/3 Ground, cost 6 — When Played/When Defeated: create a Beast
      poachersStarfighter: "HMW_153", // 3/1 Space, cost 2 — WP: may defeat itself → Beast with 1 damage
      commandeeredTourShuttle: "HMW_165", // 2/2 Space, cost 3 — WP: may ready another unit with ≤3 power
      dookuCorruption: "HMW_042",   // 8/7 Ground — Overwhelm; When Played: may ready another unit, heal a base by its cost
      yodaTrickster: "HMW_056",     // 4/4 Ground — Hidden; When Defeated: may go discard → deck top, heal 2 from a base

      eravana: "HMW_047",           // 1/7 Space — On Attack: create a Beast token and ready it
      arenaAcklay: "HMW_156",       // 5/6 Ground — dealt damage and survives: 2 to each enemy base
      crosshairIveChanged: "HMW_169", // 5/6 Ground — damaged & survives: each player draws; opponent draws → 2 to their base
      battleScarredDestroyer: "HMW_158", // 7/8 Space — When Played: deal 4 damage to a friendly unit
      imperialCommandos: "HMW_068", // 4/4 Ground — When Played: may defeat a non-leader unit with 4 or less power
      greaterSarlacc: "HMW_049",    // 9/8 Ground, cost 9 — Overwhelm; defeat ready resources, -3 cost each
      vernestraRwoh: "HMW_048",     // 5/5 Ground, cost 6 — Sentinel; recycle up to 2 cost-≤5 units, gains their When Played
      hijackedAtSt: "HMW_121",      // 7/7 Ground, cost 5 — Overwhelm; When Played: this unit doesn't ready next regroup
      gungi: "HMW_166",
      arenaNexu: "HMW_182",
      tyYorrick: "HMW_185",
      miningGuildTrespasser: "HMW_186",
      tech: "HMW_211",
      teeka: "HMW_221",
      sandcrawlerSalesTeam: "HMW_222",
      raidingParty: "HMW_230",
      monCalCruiser: "HMW_232",
      sunFac: "HMW_243",
      packGuardian: "HMW_259",
      wrecker: "HMW_263",
      batcher: "HMW_083",
      dookusSolarSailer: "HMW_154",
      talzinsShuttle: "HMW_040",
      ezraBridgerFear: "HMW_168",
      gungaCityGuard: "HMW_084",
      keeperOfSkaraNal: "HMW_041",
      imaGunDi: "HMW_044",
      quiGonJinn: "HMW_078",
      theGreatProgenitor: "HMW_067",
      giantGorax: "HMW_188",
      thermScissorpunch: "HMW_223",
    },
    ic27: {
      yoda: "IC27_035",
      morganElsbethTalesBasedOnTruths: "IC27_179",   // On Attack reveal top; 6+ draw else discard
      hanSoloGamblinMan: "IC27_155",   // Saboteur; search top 10, discard random
      concordDawnInterceptors: "IC27_036", // reprint of SHD_042 — Sentinel; +2/+0 while defending
      munificentFrigate: "IC27_051", // reprint of JTL_069 — vanilla 4/7 Space
      knightOfRen: "IC27_061", // reprint of LOF_084 — vanilla 4/4 Ground
      homesteadMilitia: "IC27_090", // reprint of SOR_113 — Sentinel with 6+ resources
      jediKnight: "IC27_118", // reprint of LOF_145 — When Played: initiative → 2 to an enemy ground unit
      swoopRacer: "IC27_171", // reprint of SOR_210 — vanilla 4/3 Ground
      separatistCommando: "IC27_140", // reprint of TWI_180
      watTambor: "IC27_143", // 4/2 Ground — Sentinel; When Played: may attack with a unit
      jTypeNubianStarship: "IC27_156", // reprint of LOF_194
      clanWrenRescuer: "IC27_033", // reprint of SHD_040
      phasmaOnMyCommand: "IC27_064", // reprint of JTL_088
      lorSanTekka: "IC27_072", // reprint of LOF_095
      senatorsAide: "IC27_088", // reprint of SEC_108
      resupplyCarrier: "IC27_092", // reprint of JTL_119
      specialForcesTieFighter: "IC27_100", // reprint of JTL_135
      kananJarrus: "IC27_121", // text-less 8/7 Ground
      chamSyndulla: "IC27_131", // reprint of JTL_164
      insurgentSaboteurs: "IC27_132", // reprint of JTL_168
      kintanIntimidator: "IC27_137", // reprint of SHD_183
      bibFortuna: "IC27_139", // reprint of SOR_177
      desperateCommando: "IC27_048",     // reprint of JTL_060
      rotundaSenateGuards: "IC27_050",   // reprint of SEC_063
      nuteGunrayRingRing: "IC27_013",    // 1/4 Ground — other friendly Separatists gain Restore 1
      drydenVos: "IC27_014",             // 1/4 Ground — OA: 1 damage to a friendly; XP if it survives
      soullessOne: "IC27_019",           // 3/5 Space — WP: chosen enemy ground unit gets -3/-0 while in play
      grandMoffTarkinLothal: "IC27_023", // 3/6 Ground — friendly Sentinel units get +1/+1
      bb8FrazzledFriend: "IC27_031",     // 0/4 Ground — OA: heal 1 from a friendly → 1 damage to an enemy
      obiWansInterceptor: "IC27_034",    // 2/3 Space — other friendly Republic units get +0/+1
      finnStandAndFight: "IC27_037",     // 4/5 Ground — Sentinel; Restore 2 while upgraded
      roseTicoInTheFight: "IC27_040",    // 6/6 Ground — Shielded; OA: Shield another Resistance unit
      admiralMotti: "IC27_062",          // 2/6 Ground — Hidden; OA: XP to each other friendly Imperial
      // Keyword-only (new and reprinted).
      redLeader: "IC27_075",            // 2/4 Space — Sentinel, Restore 2
      commanderPyre: "IC27_098",        // 3/3 Ground — Saboteur
      brightHope: "IC27_080",           // reprint of IBH_014
      aWing: "IC27_169",                // reprint of SEC_213
      hiddenSharpshooter: "IC27_173",   // reprint of TWI_214
      rogueClassStarfighter: "IC27_181", // reprint of JTL_241
      eta2LightInterceptor: "IC27_192", // reprint of TWI_244
      magistratesScout: "IC27_018",     // reprint of LOF_032 — 2/4 Ground, Restore 2
      // Reprints with abilities.
      onyxSquadronBrute: "IC27_015",    // reprint of JTL_033
      runeHaako: "IC27_016",            // reprint of TWI_031
      deathTrooper: "IC27_017",         // reprint of SOR_033
      admiralPiett: "IC27_020",         // reprint of IBH_060
      blizzardOne: "IC27_025",          // reprint of IBH_099
      generalGrievousFourArmedMenace: "IC27_021", // 4/5 Ground — upgrade played on him: choose one (XP / heal 3 / draw)
      chimaera: "IC27_029",             // 8/8 Space, cost 10 — Shielded; When Played: XP per upgrade, heal per upgrade
      atAtSuppressor: "IC27_027",       // reprint of SOR_039
      avenger: "IC27_028",              // reprint of IBH_072
      generalVeers: "IC27_105",         // reprint of IBH_068
      savageOpress: "IC27_108",         // reprint of TWI_137
      grogu: "IC27_154",                // reprint of SHD_196
      hanSolo: "IC27_161",              // reprint of IBH_010
      millenniumFalcon: "IC27_164",     // reprint of IBH_031
      r2d2: "IC27_186",                 // reprint of SOR_236
      dilapidatedSkiSpeeder: "IC27_190", // reprint of JTL_248
      medicalFrigate: "IC27_191",       // reprint of LOF_250
      lukeSkywalker: "IC27_082",        // reprint of IBH_020
      drk1ProbeDroid: "IC27_129",       // reprint of LOF_155
      hk87AssassinDroid: "IC27_182",    // reprint of LOF_235
      c3po: "IC27_188",                 // reprint of SOR_238
      // New cards.
      moffGideon: "IC27_022",           // 3/6 Ground, cost 5 — Cold Calling
      grandAdmiralThrawn: "IC27_024",   // 4/4 Ground, cost 6 — Listen to Me Carefully
      quiGonJinn: "IC27_079",           // 5/5 Ground, cost 5 — Unwavering Belief
      eighthBrother: "IC27_099",        // 3/1 Ground, cost 2 — Ill-Fated Escape
      theInvisibleHand: "IC27_149",     // 9/9 Space, cost 10 — Confederate Might
      jarJarBinks: "IC27_187",          // 1/5 Ground, cost 2 — Bumbling Representative
      darthSidious: "IC27_026",         // 5/8 Ground, cost 7 — Move Against the Jedi
      asajjVentress: "IC27_147",        // 5/7 Ground, cost 6 — Death From Above
      admiralHoldo: "IC27_038",         // 3/7 Ground, cost 5 — We Are the Spark
      ahsokaTano: "IC27_039",           // 4/5 Ground, cost 5 — Not on My Death Watch
      obiWanKenobi: "IC27_042",         // 5/9 Ground, cost 8 — I Sense a Trap
      raddus: "IC27_043",               // 8/9 Space, cost 9 — Hope of the Resistance
      qira: "IC27_045",                 // 1/1 Ground, cost 3 — Survivor
      allegiantGeneralPryde: "IC27_056", // 2/2 Ground, cost 1 — Heartless Efficiency
      directorKrennic: "IC27_057",      // 0/4 Ground, cost 2 — Architect of Annihilation
      jabbaTheHutt: "IC27_060",         // 0/8 Ground, cost 3 — Bounties Left and Right
      motherTalzin: "IC27_066",         // 5/5 Ground, cost 7 — The Time Has Come
      darthVader: "IC27_067",           // 8/8 Ground, cost 8 — Useless to Resist
      devastator: "IC27_068",           // 9/9 Space, cost 10 — Lord Vader's Flagship
      c3poImpulseBuy: "IC27_070",       // 1/3 Ground, cost 1 — Impulse Buy
      avarKriss: "IC27_071",            // 0/5 Ground, cost 2 — For Light and Life
      cloneCommanderCody: "IC27_076",   // 4/4 Ground, cost 4 — Loyal to the Republic
      monMothma: "IC27_077",            // 3/6 Ground, cost 4 — Truth is an Abyss
      anakinSkywalker: "IC27_078",      // 7/4 Ground, cost 5 — Destined for Darkness
      maceWindu: "IC27_081",            // 5/5 Ground, cost 6 — Dropping By
      padmeAmidala: "IC27_083",         // 5/7 Ground, cost 8 — With Great Pleasure
      negotiator: "IC27_084",           // 9/7 Space, cost 9 — Prepare the Troops
      grandInquisitor: "IC27_103",      // 3/6 Ground, cost 4 — damaged: Raid 3 + Saboteur
      kyloRenRelentless: "IC27_106",    // 5/5 Ground, cost 5 — Hidden; first attack readies him
      aurraSing: "IC27_107",            // 1/7 Ground, cost 6 — Hidden; Action [Exhaust]: 4 damage
      snoke: "IC27_109",                // 8/6 Ground, cost 8 — Overwhelm; 4 to each other unit
      supremacy: "IC27_110",            // 10/10 Space, cost 10 — half a base's remaining HP
      ezraBridger: "IC27_113",          // 1/3 Ground, cost 2 — Raid 2; grants Raid 2
      poeDameron: "IC27_115",           // 2/4 Ground, cost 2 — +1/+0 per Resistance card played
      blackOne: "IC27_116",             // 2/2 Space, cost 3 — WP/WD: draw
      heraSyndulla: "IC27_117",         // 4/3 Ground, cost 3 — 1 to a base per Rebel card played
      reyEmbracingDestiny: "IC27_120",  // 6/6 Ground, cost 5 — Action [1, discard]: attack +2/+0
      jynErso: "IC27_123",              // 8/7 Ground, cost 8 — Saboteur; ready ≤3 units (≤7 cost)
      k2so: "IC27_124",                 // 10/5 Ground, cost 9 — WD: 5 to each enemy unit and base
      sawGerrera: "IC27_126",           // 6/5 Ground, cost 5 — On Attack: double another's power
      greedo: "IC27_142",               // 5/3 Ground, cost 3 — Ambush; deals combat damage second
      jangoFett: "IC27_144",            // 4/4 Ground, cost 4 — Ambush; WD discard → return event
      poggle: "IC27_145",               // 3/5 Ground, cost 4 — On Attack: next card costs 3 less
      bobaFett: "IC27_146",             // 4/7 Ground, cost 5 — WAE: defender defeated → ready 2
      r2d2FirstProtagonist: "IC27_151", // 1/3 Ground, cost 1 — On Attack: choose one of three
      millenniumFalconYaHoo: "IC27_158", // 4/4 Space, cost 4 — WAE: pay 1, bounce ≤3, replay free
      tantiveIV: "IC27_160",            // 3/5 Space, cost 5 — other Rebels: Raid 2 + Saboteur
      chewbacca: "IC27_162",            // 4/6 Ground, cost 6 — Sentinel; damaged: +4/+0
      boKatanKryze: "IC27_163",         // 7/6 Ground, cost 7 — Shielded; enemies –7/–0
      lukeOverplaying: "IC27_165",      // 9/9 Ground, cost 8 — WP: bottom an enemy unit, owner draws 2
      landoCalrissian: "IC27_167",      // 4/4 Ground, cost 3 — WP: return 3 resources, resource ≤3
      razorCrest: "IC27_172",           // 2/5 Space, cost 3 — each unit loses When Defeated
      kylosTieSilencer: "IC27_063",     // 4/4 Space, cost 4 — Restore 1; discarded from hand: replay it this phase
      enfysNest: "IC27_086",            // 4/6 Ground, cost 5 — Ambush; vs cost ≤3: +2/+0 and Overwhelm
      mazKanataCallsToYou: "IC27_089",  // 2/1 Ground, cost 2 — Hidden; you resource a card: XP to her
      generalHux: "IC27_101",           // 3/4 Ground, cost 3 — Overwhelm; other First Order: +1/+0 and Overwhelm
      thirdSisterReckless: "IC27_102",  // 3/5 Ground, cost 3 — OA: 1 to a friendly ground and 1 to an enemy ground
      inquisitorsTie: "IC27_104",       // 4/5 Space, cost 4 — OA: each player with 4+ cards discards one
      sabineKrownest: "IC27_119",       // 5/4 Ground, cost 4 — Saboteur; WP: discard 2 from a deck, damage = cost gap
      theGhostWhaleWatching: "IC27_122", // 7/7 Space, cost 7 — Overwhelm; friendly hits enemy base: draw (≤7 in hand)
      bansheeScreamMachine: "IC27_138", // 2/3 Space, cost 2 — OA: search top 5 for a non-unit, put on top
      theMandalorianShadows: "IC27_157", // 5/3 Ground, cost 4 — Shielded; OA: exhausted defender –4/–0
      princessLeiaDistraction: "IC27_159", // 5/5 Ground, cost 5 — WP/OA: exhaust up to 2 same-arena units, cost ≤4 total
      dexterJettster: "IC27_049",
      countDooku: "IC27_148",
    },
    c26: {
      zamWesell: "C26_003",
    },
  },
  upgrades: {
    token: {
      experience: "SOR_T01",
      shield: "SOR_T02",
      advantage: "ASH_T02",
    },
    sor: {
      entrenched: "SOR_072",
      snapshotReflexes: "SOR_215",
      protector: "SOR_057",
      resilient: "SOR_069",     // cost 1 Vigilance, +0/+3, no text
      academyTraining: "SOR_120",
      traitorous: "SOR_122",
      hardpointHeavyBlaster: "SOR_121",
      smugglingCompartment: "SOR_214",
      lukesLightsaber: "SOR_053",
      vadersLightsaber: "SOR_136",
      jediLightsaber: "SOR_054",
      electrostaff: "SOR_071",
      fallenLightsaber: "SOR_137",
    },
    shd: {
      topTarget: "SHD_071",            // Bounty — heal 4 (6 if unique) from a unit or base
      vambraceGrappleshot: "SHD_074",  // +2/+2 non-Vehicle — attached unit gains "On Attack: exhaust the defender"
      bountyHuntersQuarry: "SHD_123",  // Bounty — search 5 (10 if unique) for a unit ≤3, play it free
      priceOnYourHead: "SHD_125",      // Bounty — top card of your deck becomes a resource
      deathMark: "SHD_176",            // Bounty — draw 2
      enticingReward: "SHD_222",       // Bounty — search 10 for 2 non-units, draw; non-unique: discard 1
      bobaFettsArmor: "SHD_224",       // +2/+2 — on Boba Fett, prevent 2 of each damage
      jetpack: "SHD_225",              // +2/+0 — WP: a Shield, defeated at regroup start; Smuggle
      theMandaloriansRifle: "SHD_251", // +3/+0 — WP: on The Mandalorian, capture an exhausted enemy non-leader
      richReward: "SHD_261",           // Bounty — XP to each of up to 2 units
      inspiringMentor: "SHD_104", // grants On Attack/When Defeated: XP to another friendly unit
      legalAuthority: "SHD_124",
      publicEnemy: "SHD_068",
      guildTarget: "SHD_173",
      imprisoned: "SHD_072",
      hotshotBlaster: "SHD_174",
      armedToTheTeeth: "SHD_175", // +2/+0, Smuggle [4 Aggression]
      theDarksaber: "SHD_126",
      mandalorianArmor: "SHD_073",
      vambraceFlamethrower: "SHD_177",
      frozenInCarbonite: "SHD_193",
      wanted: "SHD_221",
      unrefusableOffer: "SHD_226",
      ruthlessness: "SHD_143",
      secondChance: "SHD_053",
    },
    jtl: {
      superheavyIonCannon: "JTL_227",   // Capital/Transport; On Attack exhaust + indirect
      twinLaserTurret: "JTL_172",
      dorsalTurret: "JTL_120",
      jarekYeager: "JTL_109",
      targetingComputer: "JTL_171",
      deathStarPlans: "JTL_260",   // +0/+0 — swaps hands when attacked; first unit each round costs 2 less
      grimValor: "JTL_073",
      inDebtToCrimsonDawn: "JTL_192",
    },
    lof: {
      jediHolocron: "LOF_051",
      yodasLightsaber: "LOF_102",
      darthRevansLightsabers: "LOF_238",
      bolsteredEndurance: "LOF_074",
      constructedLightsaber: "LOF_261",
      sizeMattersNot: "LOF_056",
      cravingPower: "LOF_091",
      sithHolocron: "LOF_138", // +1/+1, attaches to a Force unit, grants an On Attack
      battleFury: "LOF_139", // +3/+3, grants "On Attack: Discard a card from your hand."
      inquisitorsLightsaber: "LOF_090", // +1/+3 Lightsaber, attaches to any non-Vehicle unit
      kyloRensLightsaber: "LOF_040",
      pillioStarCompass: "LOF_122",
      darthMaulsLightsaber: "LOF_140",
      heavyBlasterCannon: "LOF_171",
      corruptedSaber: "LOF_187",
      quiGonJinnsLightsaber: "LOF_201",
    },
    ash: {
      gravCharge: "ASH_085",
      sabinesLightsaber: "ASH_114",
      camtono: "ASH_229",
      nowhereToHide: "ASH_198",
      whistlingBirds: "ASH_183",
      bladeOfTalzin: "ASH_055",
      durasteelPlating: "ASH_086",
      cyberneticEnhancements: "ASH_087",
      deadlyVulnerability: "ASH_150",
      bokkenSaber: "ASH_180",
      markMyWords: "ASH_181",
      unfetteredAmbition: "ASH_182",
      preparation: "ASH_228",
      faithInTheEmpire: "ASH_262",
      theWayOfTheMandalor: "ASH_263",
      lukesJediLightsaber: "ASH_066",
      warriorsLegacy: "ASH_134",
      heightenedAwareness: "ASH_227",
      pointlessToResist: "ASH_054",
      thereIsNoConflict: "ASH_199",
      ddcDefender: "ASH_210",
      theConflictWithin: "ASH_088",
      arcanaStarMap: "ASH_084",
    },
    twi: {
      shadowedIntentions: "TWI_220",
      oldAccessCodes: "TWI_168",
      forTheRepublic: "TWI_051",          // +2/+2 — 2 less with 3 Republic units; grants Coordinate — Restore 2
      namelessValor: "TWI_119",           // +2/+2 — attach to a token unit; Overwhelm
      generalsBlade: "TWI_121",           // +3/+3 — Jedi host gains OA: next unit costs 2 less
      cloneCohort: "TWI_169",             // +0/+0 — Raid 2 and WD: Clone Trooper
      grievousWheelBike: "TWI_236",       // +3/+3 — 2 less on General Grievous; Overwhelm
      ahsokasPadawanLightsaber: "TWI_248", // +2/+0 — WP on Ahsoka: may attack with a unit
      holdOutBlaster: "TWI_256",          // +1/+0 — WP: may have the host deal 1 to a ground unit
      droidCohort: "TWI_218",        // +1/+1 — attached unit gains "When Defeated: Create a Battle Droid token"
      rogerRoger: "TWI_069",
      perilousPosition: "TWI_070",   // -2/-2, no attach restriction
      twiceThePride: "TWI_155",      // +4/+0
      maceWindusLightsaber: "TWI_152",
      unshakeableWill: "TWI_071",
      squadSupport: "TWI_122",
      onTopOfThings: "TWI_219",
      foresight: "TWI_068",
    },
    sec: {
      diplomaticImmunity: "SEC_052",
      suddenFerocity: "SEC_176",
      creditorsClaim: "SEC_039",
      specialModifications: "SEC_227",
      figureOfUnity: "SEC_104",
      nimbleProwess: "SEC_069",
      condemn: "SEC_038", // while attacking: defender may disclose VigilanceVillainy for –6/–0; loses all other abilities
      clandestineConnections: "SEC_264",
      disciplesDevotion: "SEC_071",
      moralAuthority: "SEC_256", // +2/+0 on a friendly unique unit; When Played it captures
      stolenStarpathUnit: "SEC_210", // +1/+1; grants On Attack "name a card" → Spy tokens
      nemiksManifesto: "SEC_156",
      ambitionsReward: "SEC_175",
    },
    law: {
      hansGoldenDice: "LAW_225",
      fulcrum: "LAW_150", // +2/+2 Rebel upgrade, cost 5 — attached unit gains Rebel + a Rebel aura
      shadowOfStygeonPrime: "LAW_077", // Condition — attached unit can't ready
      killSwitch: "LAW_127", // -1/-1 Condition — When Played: exhaust attached unit
      leiasDisguise: "LAW_111",
      adventurerSniperRifle: "LAW_126",
      veiledStrength: "LAW_128",
      enfysNestsHelmet: "LAW_186",
      staccatoLightningRepeater: "LAW_187",
      thermalDetonator: "LAW_201",
      mastery: "LAW_129", // +3/+3 Learned upgrade, cost 4 — 1 less on a unique unit
      targetedForRemoval: "LAW_141", // Condition — attached unit gains WD: opponent creates Credits = its cost
      watchful: "LAW_125",
      salvagedBlaster: "LAW_200",
    },
    hmw: {
      gaderffiiStick: "HMW_235",   // non-Vehicle, power <= 3
      chewbaccasBowcaster: "HMW_127",   // non-Vehicle; Chewbacca resource
      allianceShieldGenerator: "HMW_081", // Fortify — prevents a 5+ damage hit on your base
      trapField: "HMW_171",              // Fortify — 3 damage to a ground unit entering play
      bestialBond: "HMW_038",            // +2/+2 Innate — Beast token on a Creature or Force host
      verdantFortress: "HMW_126",        // Fortify — attached base grants friendly units Raid 1
      militaryAcademy: "HMW_112",        // Fortify — attached base grants friendly units Overwhelm
      sinisterWarMemorial: "HMW_113",    // Fortify — base heals 1 when a friendly unit is defeated
      bactaTank: "HMW_037",              // Fortify — Action [defeat this upgrade]: recur a unit to the deck
      heavyIonCannon: "HMW_172",         // Fortify — draw on play; base Action [discard]: 2 damage to a unit, once per phase
      intelligenceAgency: "HMW_205",     // Fortify — When Played: peek opponent's hand, may discard a card (they draw)
      tarkinDoctrine: "HMW_206",         // unique Fortify — base gains "play a Fortification: exhaust an enemy"
      twilekKalikori: "HMW_265",         // +2/+2 Item, cost 4 — an upgrade costing MORE than 3
      enraged: "HMW_190",                // +1/+1 Innate — attached unit gains Raid 2
      direProwess: "HMW_097",            // +1/+1 Learned — When Played: may give a Weakness token
      devotion: "HMW_096",               // +1/+1 Innate — attached unit gains Restore 2
      huntersInstinct: "HMW_191",
      insurgentCamp: "HMW_216",
      boomaBall: "HMW_236",
      villainousAmbition: "HMW_252",
      heroicBravery: "HMW_264",
      landingPad: "HMW_271",
      localSupport: "HMW_148",
      noxiousRefinery: "HMW_160",
      carboniteChamber: "HMW_095",
      beastLair: "HMW_147",
    },
    ic27: {
      frozenInCarbonite: "IC27_150", // reprint of SHD_193
      preparation: "IC27_174", // reprint of ASH_228
      battleFury: "IC27_111", // reprint of LOF_139
      infiltratorsSkill: "IC27_133", // reprint of SOR_166
      disciplesDevotion: "IC27_053",     // reprint of SEC_071
      inspiringMentor: "IC27_085",       // reprint of SHD_104
    },
    ts26: {
      theDarksaber: "TS26_22",
      ahsokasLightsabers: "TS26_35",
      sithTraditions: "TS26_52",
      rexsDC17s: "TS26_63",
      underestimated: "TS26_79",
      fieryAlliance: "TS26_25",
      abandonedTheOrder: "TS26_37",
    },
  },
  events: {
    shd: {
      relentlessPursuit: "SHD_232",
      lookTheOtherWay: "SHD_227",
      covertStrength: "SHD_075",       // heal 2 from a unit + XP; Smuggle
      commission: "SHD_127",           // search 10 for a Bounty Hunter / Item / Transport, draw it; Smuggle
      smugglersAid: "SHD_252",         // heal 3 from your base; Smuggle
      outflank: "SHD_128",       // Attack with 2 units (one at a time)
      theChaosOfWar: "SHD_159",
      spareTheTarget: "SHD_206",
      aNewAdventure: "SHD_207",
      finalShowdown: "SHD_208",
      evacuate: "SHD_233",
      timelyIntervention: "SHD_129",
      chooseSides: "SHD_132",
      midnightRepairs: "SHD_054",
      daringRaid: "SHD_178",
      pillage: "SHD_181",
      maKlounkee: "SHD_229",
      palpatinesReturn: "SHD_094",
      rivalsFall: "SHD_079",
      calculatedLethality: "SHD_039",
      mysticReflection: "SHD_051",
      fellTheDragon: "SHD_078",
      momentOfGlory: "SHD_130",
      takeCaptiveShd: "SHD_131",
      sparkOfHope: "SHD_105",
      surpriseStrikeShd: "SHD_231", // identical reprint of SOR_220
      unexpectedEscape: "SHD_076",
      evidenceOfTheCrime: "SHD_077",
      ruleWithRespect: "SHD_106",
      endlessLegions: "SHD_109",
      detentionBlockRescue: "SHD_180",
      bravado: "SHD_182",
      remnantReserves: "SHD_093",
      thisIsTheWay: "SHD_253",
      crippleAuthority: "SHD_156",
      alteringTheDeal: "SHD_243",
      headhunting: "SHD_145",
      bountyPosting: "SHD_228",
      tripleDarkRaid: "SHD_194",
      letTheWookieeWin: "SHD_205",
    },
    sor: {
      searchYourFeelings: "SOR_042",
      theForceIsWithMe: "SOR_055",
      emperorsLegion: "SOR_091",
      itBindsAllThings: "SOR_075",
      superlaserBlast: "SOR_043",
      repair: "SOR_074",
      powerOfTheDarkSide: "SOR_041",
      momentOfPeace: "SOR_073",
      rebelAssault: "SOR_103",
      strikeTrue: "SOR_127",
      forceChoke: "SOR_139",
      rallyingCry: "SOR_154",
      resupply: "SOR_126",
      prepareForTakeoff: "SOR_125",
      asteroidSanctuary: "SOR_218",
      medalCeremony: "SOR_245",
      heroicSacrifice: "SOR_150",
      precisionFire: "SOR_168",
      waylay: "SOR_222",
      changeOfHeart: "SOR_224",
      confiscate: "SOR_251",
      attackPatternDelta: "SOR_106",
      takedown: "SOR_077",
      overwhelmingBarrage: "SOR_092",
      vanquish: "SOR_078",
      sneakAttack: "SOR_219",
      recruit: "SOR_123",
      uWingReinforcement: "SOR_104",
      makeAnOpening: "SOR_076",
      tacticalAdvantage: "SOR_124",
      karabast: "SOR_151",
      forACauseIBelieveIn: "SOR_152",
      iHadNoChoice: "SOR_187",
      iAmYourFather: "SOR_233",
      maximumFirepower: "SOR_234",
      galacticAmbition: "SOR_235",
      shootFirst: "SOR_217",
      dontGetCocky: "SOR_223",
      keepFighting: "SOR_169",
      powerFailure: "SOR_170",
      missionBriefing: "SOR_171",
      openFire: "SOR_172",
      youreMyOnlyHope: "SOR_246", // look at the top card, may play it for 5 less (free at ≤5 HP)
      bombingRun: "SOR_173",
      disarm: "SOR_216",
      surpriseStrike: "SOR_220",
      outmaneuver: "SOR_221",
      sparkOfRebellion: "SOR_200",
      forceThrow: "SOR_167",
      smokeAndCinders: "SOR_174",
      forcedSurrender: "SOR_175",
      noGoodToMeDead: "SOR_186",
      forceLightning: "SOR_138", // a unit loses all abilities for this phase
      bamboozle: "SOR_199",
      vigilance: "SOR_058",
      command: "SOR_107",
      aggression: "SOR_155",
      cunning: "SOR_203",
    },
    twi: {
      theCloneWars: "TWI_125",
      executeOrder66: "TWI_239",
      mercilessContest: "TWI_238",
      prisonerOfWar: "TWI_227",
      politicalPressure: "TWI_222",
      unmaskingTheConspiracy: "TWI_223",
      inPursuit: "TWI_221",
      creativeThinking: "TWI_200",
      clearTheField: "TWI_199",
      manufacturedSoldiers: "TWI_102",
      reprocess: "TWI_088",
      equalize: "TWI_055",
      guardingTheWay: "TWI_074",          // Sentinel this phase; +2/+2 with the initiative
      inDefenseOfKamino: "TWI_129",       // friendly Republic units: Restore 2 + WD Clone Trooper this phase
      heroesOnBothSides: "TWI_249",       // up to 1 Republic + 1 Separatist: +2/+2 and Saboteur
      swordAndShieldManeuver: "TWI_250",  // Troopers Raid 1, Jedi Sentinel this phase
      tacticalAdvantage: "TWI_124", // reprint of SOR_124
      resupply: "TWI_127", // reprint of SOR_126
      nowThereAreTwoOfThem: "TWI_225", // play a trait-sharing non-Vehicle unit for 5 less
      lethalCrackdown: "TWI_041",
      pyrrhicAssault: "TWI_103",
      cornerThePrey: "TWI_139",
      boldResistance: "TWI_153",
      unlimitedPower: "TWI_156",
      caughtInTheCrossfire: "TWI_176",
      grievousReassembly: "TWI_073",
      disruptiveBurst: "TWI_075",
      encouragingLeadership: "TWI_126",
      selfDestruct: "TWI_140",
      grenadeStrike: "TWI_171",
      openFireTwi: "TWI_174",     // verbatim second printing of SOR_172
      bloodSport: "TWI_173", // Deal 2 damage to each ground unit
      christophsis: "TWI_078",
      vanquish: "TWI_077",
      waylay: "TWI_226", // reprint of SOR_222
      droidDeployment: "TWI_237",
      dropIn: "TWI_251",
      takeCaptive: "TWI_128",
      daringRaid: "TWI_170",
      unnaturalLife: "TWI_189",
      breakingIn: "TWI_224",
      synchronizedStrike: "TWI_099",
      deathByDroids: "TWI_076",
      consolidationOfPower: "TWI_089",
      helloThere: "TWI_052",
      outflank: "TWI_123",
      strategicAnalysis: "TWI_175",
      petitionTheSenate: "TWI_100",
      privateManufacturing: "TWI_257",
      wartimeProfiteering: "TWI_188",
      guerillaInsurgency: "TWI_177",
      iHaveTheHighGround: "TWI_072",
      aidFromTheInnocent: "TWI_201",
      aFineAddition: "TWI_040",
      improprietyAmongThieves: "TWI_204",
    },
    jtl: {
      sweepTheArea: "JTL_233",   // bounce up to 2 combined cost 3
      barrelRoll: "JTL_228",   // attack with space unit, then exhaust space unit
      catAndMouse: "JTL_195",   // exhaust enemy, ready friendly
      lightspeedAssault: "JTL_127",   // defeat friendly space, damage enemy space
      closeTheShieldGate: "JTL_074",   // prevent next damage to base
      commencePatrol: "JTL_205", // Put a discard-pile card on the bottom of its deck, then X-Wing
      coordinatedFront: "JTL_253", // +2/+2 ground and/or space
      evasiveManeuver: "JTL_262", // Exhaust a unit
      jumpToLightspeed: "JTL_232",
      prepareForTakeoff: "JTL_128", // reprint of SOR_125
      noDisintegrations: "JTL_144",
      theyHateThatShip: "JTL_155",
      fightFireWithFire: "JTL_173",
      hotshotManeuver: "JTL_174",
      systemShock: "JTL_175",
      shootDown: "JTL_176",
      koiogranTurn: "JTL_179",
      piercingShot: "JTL_180",
      jamCommunications: "JTL_207",
      neverTellMeTheOdds: "JTL_208",
      coveringTheWing: "JTL_076",
      directHit: "JTL_078",
      nebulaIgnition: "JTL_080",
      apologyAccepted: "JTL_091",
      salvage: "JTL_121",
      dogfight: "JTL_123",
      tandemAssault: "JTL_124",
      eject: "JTL_126",
      focusFire: "JTL_129",
      turbolaserSalvo: "JTL_131",
      powerFromPain: "JTL_042",
      youreAllClearKid: "JTL_055",
      iHaveYouNow: "JTL_193",
      planetaryBombardment: "JTL_181",
      repair: "JTL_075",
      stayOnTarget: "JTL_177",
      trenchRun: "JTL_156",
      torpedoBarrage: "JTL_234",
      dedicatedWingmen: "JTL_254",
      unityOfPurpose: "JTL_106",
      flyCasual: "JTL_206",
      noGloryOnlyResults: "JTL_043",
      punchIt: "JTL_231",
      attackRun: "JTL_261",
      outTheAirlock: "JTL_079",
      scrambleFighters: "JTL_092",
      airSuperiority: "JTL_125", // cost 2 Command Tactic
      timelyReinforcements: "JTL_130",
      diversion: "JTL_229",
      allWingsReportIn: "JTL_122",  // cost 1 — exhaust up to 2 friendly space units; X-Wing per unit
      heartlessTactics: "JTL_194",  // cost 2 — exhaust + –2/–0; at 0 power, may bounce
      itsATrap: "JTL_209",                  // cost 3 — more enemy space units: ready each of yours
      electromagneticPulse: "JTL_230",      // cost 1 — 2 damage to a Droid/Vehicle and exhaust it
      commandeer: "JTL_235",                // cost 5 — borrow a Vehicle ≤6 until regroup
      faceOff: "JTL_178",
    },
    ts26: {
      brothers: "TS26_59",
      backedByThePykes: "TS26_58",
      takeCharge: "TS26_60",
      armsDeal: "TS26_68",
      urgentMission: "TS26_64",
      galacticEscalation: "TS26_56",
      vanquishTheLegion: "TS26_48",
      fervor: "TS26_72",
      takeAction: "TS26_71",
      evadeArrest: "TS26_82",
      mislead: "TS26_81",
      takeCover: "TS26_47",
      mechanize: "TS26_57",
      removeTheChip: "TS26_69",
      takeAim: "TS26_83",
      fearlessAttack: "TS26_84",
      recklessLanding: "TS26_32",
      kouhunAssassination: "TS26_33",
      backedByBlackSun: "TS26_70",
      secretMarriage: "TS26_46",
      encircle: "TS26_61",
      chaoticDiversion: "TS26_31",
      revealIntentions: "TS26_80",
    },
    sec: {
      oneWayOut: "SEC_157",
      dismantleTheConspiracy: "SEC_106",
      restoreFreedom: "SEC_257",
      beguile: "SEC_233",
      accelerateOurPlans: "SEC_228",
      itsNotOverYet: "SEC_177",
      chargedWithCorruption: "SEC_127",
      undercoverOperation: "SEC_236",
      catchUnawares: "SEC_229",
      ferrixUprising: "SEC_130",
      evilIsEverywhere: "SEC_247",
      contemptForCulture: "SEC_246",
      tempestAssault: "SEC_144",
      budgetScheming: "SEC_124",
      corporateWarmongering: "SEC_091",
      reliefRequest: "SEC_074",
      chargedWithMurder: "SEC_076",
      retaliation: "SEC_077",
      letsCallItWar: "SEC_180", // Deal 3, then if initiative may deal 2 in same arena
      aggressiveNegotiations: "SEC_179", // Attack with a unit, +1/+0 per card in hand
      hyperspaceDisaster: "SEC_078", // 7-cost: defeat all space units
      kreiasWhispers: "SEC_232",
      arrest: "SEC_195", // Your base captures an enemy non-leader unit; rescued at regroup
      iAmTheSenate: "SEC_092",
      grassrootsResistance: "SEC_258",
      emergencyPowers: "SEC_040",
      knowledgeAndDefense: "SEC_075", // Give a unit –2/–2 for this phase. Draw a card.
      withThunderousApplause: "SEC_129",
      toppleTheSummit: "SEC_183",
      reconnaissance: "SEC_125",
      scourTheArchives: "SEC_072",
      noOneEverKnew: "SEC_196",
      theWrongRide: "SEC_235",
      renewedFriendship: "SEC_105",
      conveneTheSenate: "SEC_128",
      oppressionBreedsRebellion: "SEC_158",
      pursueTheLead: "SEC_178",
      bogDownInProcedure: "SEC_234",
      chargedWithEspionage: "SEC_230",
      faithInYourFriends: "SEC_211",
      implicate: "SEC_231",
      fullyArmedAndOperational: "SEC_194",
      letsTalk: "SEC_131",
      tradeRouteTaxation: "SEC_126",
      confidenceInVictory: "SEC_145",
      oneInAMillion: "SEC_053",
      whenHasBecomeNow: "SEC_245",
      theEyeOfAldhani: "SEC_073",
    },
    ash: {
      displayOfStrength: "ASH_136",
      getLost: "ASH_067",
      turningTheTide: "ASH_138",
      // Identical reprint of SEC_258 Grassroots Resistance.
      grassrootsResistance: "ASH_258",
      galvanizedLeap: "ASH_188",
      strongerTogether: "ASH_140",
      foundlingRescue: "ASH_092",
      wipeThemOut: "ASH_137",
      holdThemOff: "ASH_139",
      studentGuidesTheMaster: "ASH_115",
      longLiveTheEmpire: "ASH_103",
      operationCinder: "ASH_151",
      recklessSacrifice: "ASH_163",
      followMe: "ASH_184",
      treacherousMinefield: "ASH_186",
      reckoning: "ASH_187",
      rehabilitation: "ASH_200",
      fatefulGoodbye: "ASH_211",
      diplomaticPageantry: "ASH_231",
      fullOfSurprises: "ASH_232",
      masterstroke: "ASH_234",
      senseThroughTheForce: "ASH_235",
      farFarAway: "ASH_236",
      oneMustDestroyToCreate: "ASH_247",
      chooseYourPath: "ASH_257",
      intimidation: "ASH_185",
      aNewOrder: "ASH_264",
      keepThemTalking: "ASH_233",
      perseverance: "ASH_089",
      buyTime: "ASH_091",
      exploitAdvantage: "ASH_246",
      rashAction: "ASH_162",
      reforge: "ASH_090",
      dathomiriMagicks: "ASH_104",
    },
    law: {
      flashTheVents: "LAW_205",
      fromACertainPointOfView: "LAW_264",
      windfall: "LAW_248",
      attackFromAllSides: "LAW_207",
      commonCause: "LAW_167",   // +1/+1 per aspect
      displayPiece: "LAW_103",   // defeat enemy, controller resources it
      rhydoniumDetonation: "LAW_096",   // each may bounce, defeat all
      tearThisShipApart: "LAW_066",   // play opponent resource free
      commenceTheFestivities: "LAW_202", // attack: Saboteur; +2/+0 if you control fewer resources
      collateralDamage: "LAW_208", // Deal 2, then deal 2 to a base or another unit in same arena
      thatsARock: "LAW_206", // Deal 1; when discarded from hand or deck, may deal 1
      improvise: "LAW_242",
      unmarkedCredits: "LAW_244",
      backedByTheHutts: "LAW_247",
      haymaker: "LAW_168",
      lostAndForgotten: "LAW_133",
      singleReactorIgnition: "LAW_044",
      doubleCross: "LAW_170",
      theTreeRemembers: "LAW_132",
      theAxeForgets: "LAW_246",
      holdForQuestioning: "LAW_217", // Exhaust an enemy unit, then peek + aspect-matched discard
      chokeOnAspirations: "LAW_102", // up to 5 damage to a friendly non-Vehicle; survives → heal base
      betrayedTrust: "LAW_130", // an enemy unit can't deal combat damage this phase
      incapacitate: "LAW_131", // –2/–2 for this phase
      nothingLeftToFear: "LAW_041", // +2/+2 to a friendly unit, then may defeat a unit with power ≤ it
      shadowCloaking: "LAW_043", // ready a unit and give it a Shield token
      youHoldThis: "LAW_085", // opponent takes a friendly unit; 4 damage to another unit in that arena
      puttingATeamTogether: "LAW_166",
      everyDayMoreLies: "LAW_204",
      combatExercise: "LAW_165",
      stockpile: "LAW_171",
      daringDelve: "LAW_203",
      fearAndDeadMen: "LAW_179",
      secretBattleOfPretend: "LAW_226",
      salvagedMaterials: "LAW_245",
      transmissionJamming: "LAW_243",
    },
    lof: {
      theBurdenOfMasters: "LOF_125",
      lastWords: "LOF_263",
      ataruOnslaught: "LOF_174",
      soresuStance: "LOF_076",
      flightOfTheInquisitor: "LOF_240",
      inTheShadows: "LOF_241",
      tipTheScale: "LOF_226",
      trustYourInstincts: "LOF_221",
      forceSlow: "LOF_217",
      disturbanceInTheForce: "LOF_216",
      timeOfCrisis: "LOF_177",
      unleashRage: "LOF_173",
      rampage: "LOF_127",
      luminousBeings: "LOF_104",
      whirlwindOfPower: "LOF_078",
      crushingBlow: "LOF_077",
      consumedByTheDarkSide: "LOF_239", // Give 2 Experience to a unit, then deal 2 damage to it
      cureWounds: "LOF_075",
      itsWorse: "LOF_264", // reprint of SOR_078 Vanquish
      pounce: "LOF_224", // attack with a Creature unit, +4/+0
      directedByTheForce: "LOF_123",
      sorcerousBlast: "LOF_172",
      shatterpoint: "LOF_079",
      protectThePod: "LOF_128",
      shienFlurry: "LOF_220",
      theWillOfTheForce: "LOF_227",
      nimanStrike: "LOF_124",
      deathField: "LOF_141",
      drainEssence: "LOF_041",
      lightsaberThrow: "LOF_176",
      overpower: "LOF_126",
      doOrDoNot: "LOF_175",
      impossibleEscape: "LOF_218",
      followingThePath: "LOF_103",
      goIntoHiding: "LOF_262",
      psychometry: "LOF_219",
      liberatedByDarkness: "LOF_189",
      asIHaveForeseen: "LOF_188",
      premonitionOfDoom: "LOF_203",
      theTragedyOfPlagueis: "LOF_043",
      alwaysTwo: "LOF_042",
      aPrecariousPredicament: "LOF_222",
      calmInTheStorm: "LOF_054",
    },
    ibh: {
      recovery: "IBH_013",
      watchThis: "IBH_052",
      // Suffix letters are alternate identical printings within IBH.
      theDesolationOfHoth: "IBH_104",
      youHaveFailedMe: "IBH_095",
      tooStrongForBlasters: "IBH_066", tooStrongForBlastersB: "IBH_091",
      wereInTrouble: "IBH_061", wereInTroubleB: "IBH_086",
      targetTheMainGenerator: "IBH_059", targetTheMainGeneratorB: "IBH_071",
      illCoverForYou: "IBH_005", illCoverForYouB: "IBH_039",
      improvisedDetonation: "IBH_021", improvisedDetonationB: "IBH_030",
      goForTheLegs: "IBH_018",
      goForTheLegs045: "IBH_045",
      iveFoundThem: "IBH_009",
      iveFoundThem025: "IBH_025",
      iWantProofNotLeads: "IBH_074",
      iWantProofNotLeads102: "IBH_102",
    },
    hmw: {
      newTactics: "HMW_218",   // top or bottom of deck
      runAmok: "HMW_194",           // Create a Beast; 1 damage to a friendly ground unit and 1 to an enemy ground unit
      maim: "HMW_207",              // 1 damage to a unit and exhaust it
      exploitConfidence: "HMW_238", // Return a non-leader unit with 6+ power to its owner's hand
      familiarStrategem: "HMW_266", // Attack with a unit; +2/+0 if it shares a Trait with another friendly unit
      renew: "HMW_267",             // May defeat a Condition upgrade; heal 3 from your base
      resonate: "HMW_098",          // Shared leader trait → heal 4 from a unit or base
      rebelOperation: "HMW_173",    // Costs 1 less per friendly Rebel unit/leader; draw 2
      volleyFire: "HMW_192",        // A friendly unit deals damage equal to its Raid to an enemy unit
      dragonsMight: "HMW_102",      // Defeat a non-leader unit with 4 or less power
      breach: "HMW_114",            // A friendly unit deals its power; Overwhelm spills to a base
      alwaysABiggerFish: "HMW_099", // Defeat a friendly Creature, play a bigger one free
      pounce: "HMW_239", // reprint of LOF_224 — attack with a Creature unit, +4/+0
      seismicDetonation: "HMW_054",  // Choose an arena; 3 to each enemy there at regroup start
      lowAltitudeCombat: "HMW_050", // Move a space unit to the ground arena, then maybe attack
      logTrap: "HMW_149",           // Attack with a friendly unit, then again (exhausted), not a base
      mysteriousDisappearance: "HMW_058", // A player picks their non-leader unit; may defeat → Beast
      torrent: "HMW_100",           // 1 Weakness to a unit; 2 instead with a Naboo base
      migrate: "HMW_150",           // Create a Beast per 3 resources you control
      catchTheScent: "HMW_195",
      sandstorm: "HMW_240",
      howl: "HMW_241",
      growth: "HMW_272",
      overgrowth: "HMW_151",        // cost 5 — Kashyyyk: friendly deals power to enemy; resources itself
      dontTouchAnything: "HMW_217",
      razeToRuin: "HMW_161",
      trustYourself: "HMW_101",
      forcedPacification: "HMW_253",
    },
    ic27: {
      helloThere: "IC27_044", // reprint of TWI_052
      breakingIn: "IC27_176", // reprint of TWI_224
      forceIllusion: "IC27_177", // reprint of LOF_223
      coordinatedFront: "IC27_193", // reprint of JTL_253
      momentOfPeace: "IC27_054", // reprint of SOR_073
      apologyAccepted: "IC27_069", // reprint of JTL_091
      dogfight: "IC27_094", // reprint of JTL_123
      tandemAssault: "IC27_095", // reprint of JTL_124
      momentOfGlory: "IC27_096", // reprint of SHD_130
      boldResistance: "IC27_125", // reprint of TWI_153
      desperateAttack: "IC27_134", // reprint of SHD_179
      powerFailure: "IC27_135", // reprint of SOR_170
      lethalCrackdown: "IC27_030",  // reprint of TWI_041
      shootFirst: "IC27_175",       // reprint of SOR_217
      iAmYourFather: "IC27_185",    // reprint of SOR_233
      iveGotABadFeeling: "IC27_166", // cost 4 — new
      consumedByTheDarkSide: "IC27_184", // reprint of LOF_239
      vigilantDefense: "IC27_046",  // cost 4 — +0/+3 & Sentinel, heal 3, defeat ≤3 HP enemy
      actOfAggression: "IC27_127",  // cost 4 — draw; may deal 3; +3/+0 & Overwhelm
      openFire: "IC27_136",         // reprint of SOR_172
      cunningPloy: "IC27_168",      // cost 4 — opp hand discard; exhaust enemy; attack +3/+0
      youreMyOnlyHope: "IC27_194",  // reprint of SOR_246
      issueACommand: "IC27_087",    // cost 4 — reveal top, draw if unit; XP; resource this event
      betrayedTrust: "IC27_055",
    },
  },
}
