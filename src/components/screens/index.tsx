"use client";

import type { ComponentType } from "react";
import { BreakthroughScreen, MovesScreen, PopulationScreen, RankScreen, WatchScreen } from "./eta";
import { EventScreen, PatchScreen, SoulLinkScreen } from "./info";
import { AvatarScreen, EquipmentScreen } from "./db";
import { ExpBuffScreen, OneKillScreen } from "./calc";
import { EncryptScreen, TutuScreen } from "./sim";
import { CoordiScreen, QnaScreen } from "./board";
import { AddonScreen, BaseballScreen } from "./addon";

const SCREENS: Record<string, ComponentType> = {
  rank: RankScreen, watch: WatchScreen, moves: MovesScreen, population: PopulationScreen, breakthrough: BreakthroughScreen,
  patch: PatchScreen, event: EventScreen, soullink: SoulLinkScreen,
  equipment: EquipmentScreen, avatar: AvatarScreen,
  onekill: OneKillScreen, expbuff: ExpBuffScreen,
  encrypt: EncryptScreen, tutu: TutuScreen,
  qna: QnaScreen, coordi: CoordiScreen,
  addon: AddonScreen, baseball: BaseballScreen,
};

export function Screen({ tpl }: { tpl: string }) {
  const C = SCREENS[tpl];
  return C ? <C /> : null;
}
