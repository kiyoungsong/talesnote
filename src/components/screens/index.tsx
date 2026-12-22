"use client";

import type { ComponentType } from "react";
import { BreakthroughScreen, MovesScreen, PopulationScreen, RankScreen, WatchScreen } from "./eta";
import { EventScreen, PatchScreen, SoulLinkScreen } from "./info";
import { EtaInfoScreen, SkillScreen } from "./info-tables";
import { AbilityScreen, AvatarScreen, CostumeScreen, EquipmentScreen, HairScreen, OptionScreen, WeaponScreen } from "./db";
import { ExpBuffScreen, OneKillScreen } from "./calc";
import { EncryptScreen, TutuScreen } from "./sim";
import { CoordiScreen, QnaScreen } from "./board";
import { AddonScreen, BaseballScreen } from "./addon";

const SCREENS: Record<string, ComponentType> = {
  rank: RankScreen, watch: WatchScreen, moves: MovesScreen, population: PopulationScreen, breakthrough: BreakthroughScreen,
  patch: PatchScreen, event: EventScreen, soullink: SoulLinkScreen, skill: SkillScreen, etainfo: EtaInfoScreen,
  equipment: EquipmentScreen, ability: AbilityScreen, option: OptionScreen,
  avatar: AvatarScreen, weapon: WeaponScreen, costume: CostumeScreen, hair: HairScreen,
  onekill: OneKillScreen, expbuff: ExpBuffScreen,
  encrypt: EncryptScreen, tutu: TutuScreen,
  // 게시판은 우리 사이트에서 새로 쌓아요 (테일즈DB 글은 가져오지 않음)
  qna: () => <QnaScreen empty />, coordi: () => <CoordiScreen empty />,
  addon: AddonScreen, baseball: BaseballScreen,
};

export function Screen({ tpl }: { tpl: string }) {
  const C = SCREENS[tpl];
  return C ? <C /> : null;
}
