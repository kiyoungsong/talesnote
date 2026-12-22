"use client";

import { useEffect, useState } from "react";

/** public/data/*.json (scripts/build_gamedata.py 로 만들어요) */
export type Equipment = {
  img: string; name: string; cat: string; type: string;
  st: Record<string, [number | null, number | null, number | null]>;
  ch: string[]; lv: number | null; req: string; mat: string[]; no: string; new: boolean;
};
export type Ability = { img: string; part: string; kind: string; name: string; baseP: string; base: string; addP: string; adds: string[]; no: string; new: boolean };
export type CollectionItem = { img: string; img2: string; name: string; src: string[]; p: string[]; type: string; ex: boolean; ch: string[]; no: string; new: boolean; dye?: string[] };
export type BonusOption = { no: string; div: string; part: string; grade: string; text: string; lv: string; cat: string; scroll: string; desc: string; use: string };

export type SkillBlock = { p?: string; t?: string[][] };
export type SkillInfo = { source: string; updated: string; chars: { key: string; name: string }[]; skills: { c: string; id: number; name: string; icon: string; blocks: SkillBlock[] }[] };
export type Mastery = { id: number; name: string; desc: string; effect: string; icon: string };
/** 캐릭터별로 [묶음][3택1 후보] */
export type MasteryInfo = { chars: Record<string, Mastery[][]> };
export type EtaInfo = { summary: string[][]; levels: { lv: number; exp: string; seed: string; sub: string; water: string; dmg: string; hp: string; def: string; stat: string; awaken: string }[] };

type Files = {
  "skill-info": SkillInfo; "mastery-info": MasteryInfo; "eta-info": EtaInfo; equipment: Equipment[]; ability: Ability[]; avatar: CollectionItem[]; weapon: CollectionItem[]; costume: CollectionItem[]; hair: CollectionItem[]; option: BonusOption[] };

const cache = new Map<string, unknown>();
const pending = new Map<string, Promise<unknown>>();

function load(name: string) {
  if (!pending.has(name)) {
    pending.set(name, fetch(`/data/${name}.json`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).then((d) => { cache.set(name, d); return d; }));
  }
  return pending.get(name)!;
}

/** 게임 DB를 한 번만 받아서 화면끼리 같이 써요 */
export function useGameData<K extends keyof Files>(name: K): { data: Files[K] | null; error: boolean } {
  const [state, setState] = useState<{ name: string; data: Files[K] | null; error: boolean }>(() => ({ name, data: (cache.get(name) as Files[K]) ?? null, error: false }));
  useEffect(() => {
    if (cache.has(name)) return;
    let alive = true;
    load(name)
      .then((d) => alive && setState({ name, data: d as Files[K], error: false }))
      .catch(() => { pending.delete(name); if (alive) setState({ name, data: null, error: true }); });
    return () => { alive = false; };
  }, [name]);
  const data = state.name === name ? state.data : ((cache.get(name) as Files[K]) ?? null);
  return { data: data ?? ((cache.get(name) as Files[K]) ?? null), error: state.name === name && state.error };
}

/** 이미지 주소: NEXT_PUBLIC_ITEM_IMG_BASE 가 있으면 그 아래에서, 없으면 그림 자리만 보여줘요 */
export const IMG_BASE = process.env.NEXT_PUBLIC_ITEM_IMG_BASE ?? "";
