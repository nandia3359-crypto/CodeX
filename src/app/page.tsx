"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { CodexStudio, type StudioPanel } from "./game-studio";
import { createInitialSave, loadGameSave, normalizeGameSave, persistGameSave, type GameSave } from "@/lib/game-save";

const menuItems = [
  { label: "LEARN TO CODE", icon: "⌨", action: "learn" },
  { label: "NEW BATTLE", icon: "♢", action: "battle" },
  { label: "HERO LAB", icon: "♙", action: "hero" },
  { label: "CODE LAB", icon: "</>", action: "code" },
  { label: "SKILL LIBRARY", icon: "✦", action: "skills" },
  { label: "BATTLE ARENA", icon: "⚔", action: "arena" },
  { label: "CODING QUESTS", icon: "◇", action: "quests" },
  { label: "CONTINUE", icon: "♧", action: "continue" },
  { label: "PROFILE", icon: "♧", action: "profile" },
];

const inventory = [
  { icon: "◆", count: 10, name: "Crystal" },
  { icon: "♜", count: 5, name: "Sword" },
  { icon: "✥", count: 3, name: "Relic" },
  { icon: "●", count: 2, name: "Orb" },
  { icon: "♢", count: 1, name: "Gem" },
];

const heroes = [
  { id: "assassin", name: "ASSASSIN", title: "Swift shadow striker", clan: "SHAQI SCAR CLAN", ability: "SHADOW DASH", icon: "◈", colors: "assassin", physical: 88, stamina: 72, magic: 46, agility: 98, speed: 98, damage: 90, description: "" },
  { id: "thief", name: "THIEF", title: "Silent blade", clan: "OSHA CLAN", ability: "QUICK STRIKE", icon: "⚔", colors: "thief", physical: 72, stamina: 88, magic: 40, agility: 78, speed: 78, damage: 70, description: "" },
  { id: "mage", name: "MAGE", title: "Arcane keeper", clan: "XUPLAUCIA CLAN", ability: "ARCANE BLAST", icon: "✦", colors: "mage", physical: 55, stamina: 69, magic: 96, agility: 68, speed: 68, damage: 80, description: "" },
  { id: "tank", name: "TANK", title: "Ironbound guardian", clan: "STONEWARD LEGION", ability: "AEGIS WALL", icon: "⬟", colors: "tank", physical: 98, stamina: 96, magic: 34, agility: 44, speed: 48, damage: 72, description: "" },
];

const assassins = [
  { id: "nyra", name: "NYRA", gender: "FEMALE", title: "Veil dancer", clan: "SHAQI SCAR CLAN", ability: "VEILSTEP", description: "Blink behind your rival and strike before they can react.", speed: 99, damage: 84, physical: 78, stamina: 72, magic: 54, agility: 99, palette: "rose", beard: false },
  { id: "kael", name: "KAEL", gender: "MALE", title: "The quicksilver", clan: "NIGHT VEIL", ability: "QUICKSILVER RUSH", description: "Chain three rapid strikes; the final hit deals bonus damage.", speed: 98, damage: 91, physical: 88, stamina: 74, magic: 42, agility: 96, palette: "steel", beard: false },
  { id: "riven", name: "RIVEN", gender: "MALE", title: "Scar of the dusk", clan: "DUSK ORDER", ability: "AFTERIMAGE", description: "Leave a shadow double that draws an incoming attack.", speed: 90, damage: 86, physical: 80, stamina: 82, magic: 52, agility: 91, palette: "teal", beard: true },
  { id: "dagan", name: "DAGAN", gender: "MALE", title: "The red viper", clan: "ASHEN DAGGER", ability: "VENOM EDGE", description: "Poison the target; damage builds while your rival keeps coding.", speed: 82, damage: 98, physical: 96, stamina: 88, magic: 38, agility: 76, palette: "crimson", beard: true },
  { id: "soren", name: "SOREN", gender: "MALE", title: "Ghost of the north", clan: "FROST VEIL", ability: "PHANTOM CHAIN", description: "Pull the rival into range and interrupt their next move.", speed: 94, damage: 88, physical: 82, stamina: 70, magic: 70, agility: 93, palette: "ice", beard: false },
  { id: "varek", name: "VAREK", gender: "MALE", title: "The silent oath", clan: "OBSIDIAN COVENANT", ability: "NIGHTFALL", description: "Turn a perfect solution into one devastating finishing blow.", speed: 86, damage: 100, physical: 94, stamina: 80, magic: 56, agility: 84, palette: "gold", beard: true },
];

type Assassin = (typeof assassins)[number];
type Outfit = "field" | "battle" | "ceremonial";
type HeroImage = { src: string; name: string; filter?: string };

const mages = [
  { id: "elara", name: "ELARA", gender: "FEMALE", title: "Starfall oracle", clan: "CELESTIAL COVENANT", ability: "COMET VEIL", description: "Raise a veil of starlight that turns a clever solution into a burst of arcane damage.", speed: 78, damage: 92, physical: 42, stamina: 68, magic: 99, agility: 82, palette: "amethyst", beard: false, mark: "moon" },
  { id: "orion", name: "ORION", gender: "MALE", title: "Keeper of the deep", clan: "ABYSSAL ARCHIVE", ability: "GRAVITY WELL", description: "Pull your rival's defenses inward and leave them open to your next spell.", speed: 62, damage: 95, physical: 52, stamina: 82, magic: 98, agility: 58, palette: "ocean", beard: true, mark: "star" },
  { id: "maelis", name: "MAELIS", gender: "FEMALE", title: "Ember hymn", clan: "CINDER CHOIR", ability: "PHOENIX NOTE", description: "A single flame restores your focus and scorches the opposing guard.", speed: 85, damage: 90, physical: 48, stamina: 72, magic: 94, agility: 86, palette: "ember", beard: false, mark: "flame" },
  { id: "theron", name: "THERON", gender: "MALE", title: "Thorn sage", clan: "GREENWOLD CIRCLE", ability: "WILDBLOOM", description: "Roots the rival in place while living vines amplify your next strike.", speed: 69, damage: 82, physical: 66, stamina: 90, magic: 91, agility: 64, palette: "verdant", beard: true, mark: "leaf" },
  { id: "vesper", name: "VESPER", gender: "FEMALE", title: "Mistbound seer", clan: "VEILWATER SANCTUM", ability: "MIRROR TIDE", description: "Reflect an incoming hit and answer with a wave of cold moonlight.", speed: 91, damage: 86, physical: 38, stamina: 65, magic: 96, agility: 94, palette: "frost", beard: false, mark: "wave" },
  { id: "aureon", name: "AUREON", gender: "MALE", title: "Sun-crowned archon", clan: "GOLDEN DAWN", ability: "SOLAR DECREE", description: "Call down a solar seal that grows stronger with every passing test.", speed: 72, damage: 100, physical: 58, stamina: 78, magic: 97, agility: 70, palette: "sun", beard: true, mark: "sun" },
];

const tanks = [
  { id: "brynn", name: "BRYNN", gender: "FEMALE", title: "The unbroken", clan: "GRANITE WATCH", ability: "BASTION PULSE", description: "Brace behind an unshakable shield and return a portion of every hit.", speed: 55, damage: 78, physical: 96, stamina: 100, magic: 38, agility: 48, palette: "cobalt", beard: false, mark: "tower" },
  { id: "torren", name: "TORREN", gender: "MALE", title: "Mountain's oath", clan: "IRONROOT HOLD", ability: "QUAKE STEP", description: "Stomp the arena, interrupting the rival and fortifying your defenses.", speed: 48, damage: 88, physical: 100, stamina: 96, magic: 30, agility: 40, palette: "bronze", beard: true, mark: "mountain" },
  { id: "kaida", name: "KAIDA", gender: "FEMALE", title: "Jade bulwark", clan: "JADE DRAGON GUARD", ability: "SCALE AEGIS", description: "Summon layered jade scales that absorb the next burst of damage.", speed: 69, damage: 80, physical: 92, stamina: 94, magic: 52, agility: 66, palette: "jade", beard: false, mark: "dragon" },
  { id: "garruk", name: "GARRUK", gender: "MALE", title: "Ashen colossus", clan: "OBSIDIAN ANVIL", ability: "FORGEHEART", description: "Turn incoming force into a crushing counterattack.", speed: 42, damage: 98, physical: 100, stamina: 98, magic: 36, agility: 34, palette: "embersteel", beard: true, mark: "anvil" },
  { id: "selene", name: "SELENE", gender: "FEMALE", title: "Dawnshield captain", clan: "SUNWARD SENTINELS", ability: "RADIANT GUARD", description: "Shield yourself and your allies with a burst of restorative light.", speed: 74, damage: 76, physical: 88, stamina: 91, magic: 68, agility: 72, palette: "ivory", beard: false, mark: "sun" },
  { id: "doran", name: "DORAN", gender: "MALE", title: "Last gatekeeper", clan: "FROSTGATE ORDER", ability: "GLACIER LOCK", description: "Raise a wall of ice that slows the enemy and protects your next move.", speed: 51, damage: 86, physical: 94, stamina: 100, magic: 46, agility: 42, palette: "glacier", beard: true, mark: "wolf" },
];

type ClassCharacter = (typeof mages)[number] | (typeof tanks)[number];

function ClassPortrait({ character, className = "", outfit = "field" }: { character: ClassCharacter; className?: string; outfit?: Outfit }) {
  const palettes = {
    amethyst: ["#30244a", "#9d78c8", "#e0c3a2", "#b9a3df"],
    ocean: ["#1b3148", "#5588a4", "#c79e80", "#777c9a"],
    ember: ["#4a2725", "#c06a45", "#e1b99b", "#d18b53"],
    verdant: ["#243b2c", "#71945a", "#bd9679", "#77704a"],
    frost: ["#243746", "#77a7b6", "#ead2b4", "#c4d6d7"],
    sun: ["#44351d", "#b8954c", "#d3a887", "#d1b263"],
    cobalt: ["#1d2c49", "#637ca0", "#d2ae91", "#a9b5c3"],
    bronze: ["#3c3027", "#9d7046", "#be9675", "#83705b"],
    jade: ["#1e3c36", "#4b8c76", "#ddb99a", "#3b6655"],
    embersteel: ["#352326", "#a34f3d", "#b88b71", "#765042"],
    ivory: ["#393331", "#b6a987", "#ddbb9b", "#bb9b6b"],
    glacier: ["#253646", "#7693a2", "#cda58a", "#848d91"],
  };
  const [base, accent, skin, hair] = palettes[character.palette as keyof typeof palettes];
  const isTank = tanks.some((tank) => tank.id === character.id);
  const robe = outfit === "field" ? base : outfit === "battle" ? "#172029" : "#29202e";
  const trim = outfit === "field" ? accent : outfit === "battle" ? "#a7adb0" : "#d5b66f";
  const capeHem = outfit === "ceremonial" ? "#d9c58d" : accent;

  return (
    <svg className={`class-art ${className}`} viewBox="0 0 320 440" role="img" aria-label={`${character.gender} ${isTank ? "tank" : "mage"} ${character.name}`}>
      <defs>
        <linearGradient id={`class-cloak-${character.id}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={accent}/><stop offset=".46" stopColor={robe}/><stop offset="1" stopColor="#0d131b"/></linearGradient>
        <linearGradient id={`class-skin-${character.id}`} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#f0d4b8"/><stop offset=".55" stopColor={skin}/><stop offset="1" stopColor="#694e44"/></linearGradient>
        <linearGradient id={`class-metal-${character.id}-${outfit}`} x1="0" y1="0" x2="1" y2=".2"><stop stopColor="#202832"/><stop offset=".42" stopColor={trim}/><stop offset=".62" stopColor="#5b6265"/><stop offset="1" stopColor="#171d23"/></linearGradient>
        <filter id={`class-shadow-${character.id}`}><feDropShadow dx="0" dy="14" stdDeviation="10" floodColor="#02060a" floodOpacity=".65"/></filter>
      </defs>
      <ellipse cx="160" cy="421" rx="100" ry="15" fill="#02070b" opacity=".8"/>
      <g filter={`url(#class-shadow-${character.id})`}>
        <path d={isTank ? "M55 183 L14 244 L25 342 L71 368 L103 290Z" : "M74 178 Q32 217 24 314 L10 402 Q69 429 133 406 L150 296Z"} fill={`url(#class-cloak-${character.id})`} stroke="#171e25" strokeWidth="8"/>
        <path d={isTank ? "M265 183 L306 244 L295 342 L249 368 L217 290Z" : "M246 178 Q288 217 296 314 L310 402 Q251 429 187 406 L170 296Z"} fill={`url(#class-cloak-${character.id})`} stroke="#171e25" strokeWidth="8"/>
        <path d={isTank ? "M48 246 L102 180 L218 180 L272 246 L250 405 Q160 430 70 405Z" : "M52 252 Q78 191 119 177 L201 177 Q246 199 269 252 L248 405 Q160 429 72 405Z"} fill={`url(#class-cloak-${character.id})`} stroke="#1b2228" strokeWidth="8"/>
        {!isTank && <path d={outfit === "ceremonial" ? "M53 210 L101 188 L116 355 L69 400 L40 387Z M267 210 L219 188 L204 355 L251 400 L280 387Z" : "M71 225 L113 194 L124 349 L80 386 L57 369Z M249 225 L207 194 L196 349 L240 386 L263 369Z"} fill={robe} stroke={trim} strokeWidth="5" opacity=".94"/>}
        {isTank && <><path d={outfit === "battle" ? "M43 213 L112 180 L137 239 L104 281 L51 266Z" : "M37 217 L106 175 L143 229 L105 283 L45 267Z"} fill={`url(#class-metal-${character.id}-${outfit})`} stroke="#171d23" strokeWidth="8"/><path d={outfit === "battle" ? "M277 213 L208 180 L183 239 L216 281 L269 266Z" : "M283 217 L214 175 L177 229 L215 283 L275 267Z"} fill={`url(#class-metal-${character.id}-${outfit})`} stroke="#171d23" strokeWidth="8"/></>}
        <path d="M92 207 L122 185 L198 185 L228 207 L216 276 L160 300 L104 276Z" fill={`url(#class-metal-${character.id}-${outfit})`} stroke="#272b2c" strokeWidth="7"/>
        {isTank ? <><path d="M111 216 L160 199 L209 216 L197 278 L160 292 L123 278Z" fill={base} stroke={trim} strokeWidth="5"/><path d="M160 207 L160 278" stroke={trim} strokeWidth="5"/><path d="M123 237 L197 237" stroke="#151b20" strokeWidth="5"/><path d="M100 294 L220 294 L244 365 L160 386 L76 365Z" fill={`url(#class-metal-${character.id}-${outfit})`} stroke="#292d30" strokeWidth="6"/></> : <><path d="M108 214 Q160 240 212 214 L202 258 Q160 281 118 258Z" fill={`url(#class-skin-${character.id})`} opacity=".9"/><path d={outfit === "ceremonial" ? "M86 273 Q160 293 234 273 L265 406 Q160 432 55 406Z" : "M101 268 L219 268 L248 405 Q160 430 72 405Z"} fill={robe} stroke={trim} strokeWidth="5"/><path d="M122 280 L160 314 L198 280 L184 405 L136 405Z" fill={accent} opacity=".7"/><path d="M160 301 L160 384" stroke={trim} strokeWidth="4"/></>}
        {!isTank && <><path d="M127 334 L157 339 L150 407 L132 416 L119 404Z M163 339 L193 334 L201 404 L188 416 L170 407Z" fill="#11171d" stroke={trim} strokeWidth="4"/><path d="M120 405 L151 407 L148 422 L111 427Z M169 407 L200 405 L209 427 L172 422Z" fill={`url(#class-metal-${character.id}-${outfit})`} stroke="#12181e" strokeWidth="4"/><path d="M126 351 L151 355 M169 355 L194 351 M124 375 L149 378 M171 378 L196 375" stroke={accent} strokeWidth="3" opacity=".8"/></>}
        <path d="M70 319 L249 309 L251 331 L72 349Z" fill={`url(#class-metal-${character.id}-${outfit})`} stroke="#272b2b" strokeWidth="4"/>
        <circle cx="160" cy="329" r="13" fill={outfit === "ceremonial" ? "#f0d176" : accent} stroke="#29241c" strokeWidth="5"/>
        <g transform="translate(160 30) scale(.82 .82) translate(-160 -30)">
        <path d="M114 96 Q119 45 160 42 Q206 46 209 101 L204 180 Q160 214 116 180Z" fill={`url(#class-skin-${character.id})`} stroke="#171c22" strokeWidth="6"/>
        <path d={outfit === "ceremonial" ? "M104 116 Q91 55 145 22 Q174 4 216 35 Q246 67 219 131 L207 89 Q173 102 133 80Z" : "M107 110 Q99 56 145 27 Q181 4 214 43 L224 101 L203 83 Q164 97 128 78Z"} fill={hair} stroke="#171d24" strokeWidth="7"/>
        {character.gender === "FEMALE" && <path d="M113 82 Q91 94 105 145 L91 191 L87 245 Q113 222 120 181 L132 118 M207 82 Q229 94 215 145 L229 191 L233 245 Q207 222 200 181 L188 118" fill={hair} stroke="#171d24" strokeWidth="5" strokeLinejoin="round"/>}
        {outfit === "battle" && <path d="M105 88 Q160 64 215 88 L207 112 Q160 95 113 113Z" fill={trim} stroke="#20252a" strokeWidth="4"/>}
        {!isTank && outfit !== "field" && <path d="M105 187 L215 187 L227 212 L160 244 L93 212Z" fill={`url(#class-metal-${character.id}-${outfit})`} stroke="#252d32" strokeWidth="5"/>}
        <path d="M111 104 Q124 73 160 71 Q199 74 211 105 L197 132 Q160 116 123 135Z" fill={`url(#class-skin-${character.id})`} stroke="#171c22" strokeWidth="5"/>
        <path d="M129 104 L148 108 M171 108 L192 103" stroke="#211d1c" strokeWidth="7" strokeLinecap="round"/>
        <path d="M132 114 L146 116 M174 116 L188 113" stroke={accent} strokeWidth="4" strokeLinecap="round"/>
        <path d="M128 108 Q138 101 149 109 Q139 119 128 108Z M171 109 Q182 101 193 107 Q182 119 171 109Z" fill="#f0e2d4"/>
        <ellipse cx="139" cy="109" rx="4" ry="5" fill={accent}/><ellipse cx="182" cy="109" rx="4" ry="5" fill={accent}/>
        <circle cx="140" cy="107" r="1.5" fill="#fff5e8"/><circle cx="183" cy="107" r="1.5" fill="#fff5e8"/>
        <path d="M128 101 Q138 96 149 102 M171 102 Q183 96 194 100" fill="none" stroke="#33272a" strokeWidth="4" strokeLinecap="round"/>
        <path d="M156 115 L151 135 L164 137" fill="none" stroke="#754f42" strokeWidth="4" strokeLinecap="round"/>
        <path d="M145 150 Q161 157 177 149" fill="none" stroke="#713f3e" strokeWidth="3" strokeLinecap="round"/>
        <path d="M148 146 Q161 141 174 145" fill="none" stroke="#f0c2ae" strokeWidth="2" opacity=".8"/>
        <path d="M115 131 Q123 137 130 136 M205 131 Q197 137 190 136" fill="none" stroke="#d88983" strokeWidth="2" opacity=".6"/>
        {character.beard && <path d="M126 145 Q159 164 194 143 L184 174 Q159 192 137 173Z" fill={hair} opacity=".92"/>}
        </g>
        <g transform="translate(160 235)" fill="none" stroke={outfit === "ceremonial" ? "#f0d176" : trim} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          {character.mark === "moon" && <path d="M2 -13 A15 15 0 1 0 13 10 A12 12 0 0 1 2 -13Z"/>}
          {character.mark === "star" && <path d="M0 -16 L4 -5 L16 -5 L7 2 L10 14 L0 7 L-10 14 L-7 2 L-16 -5 L-4 -5Z"/>}
          {character.mark === "flame" && <path d="M0 15 Q-16 7 -8 -4 Q-3 -10 -3 -17 Q8 -8 6 -1 Q14 -5 12 -12 Q25 9 0 15Z"/>}
          {character.mark === "leaf" && <><path d="M0 14 Q-15 -1 0 -16 Q15 -1 0 14Z"/><path d="M0 14 L0 -10 M0 1 L-7 -4 M0 -3 L7 -8"/></>}
          {character.mark === "wave" && <><path d="M-16 -3 Q-8 -13 0 -3 Q8 7 16 -3 M-16 7 Q-8 -3 0 7 Q8 17 16 7"/></>}
          {character.mark === "sun" && <><circle r="8"/><path d="M0 -16 V-12 M0 12 V16 M-16 0 H-12 M12 0 H16 M-11 -11 L-8 -8 M8 8 L11 11 M11 -11 L8 -8 M-8 8 L-11 11"/></>}
          {character.mark === "tower" && <><path d="M-11 13 V-10 L-6 -15 L0 -10 L6 -15 L11 -10 V13Z"/><path d="M-4 13 V3 H4 V13"/></>}
          {character.mark === "mountain" && <path d="M-17 12 L-5 -12 L1 0 L6 -8 L17 12Z M-5 -12 L-1 -5 L3 -5"/>}
          {character.mark === "dragon" && <path d="M-13 9 Q-17 -12 0 -14 Q14 -12 11 2 L17 8 L7 7 Q2 15 -7 11 L-12 15 M-5 -4 L-1 -2 M5 -4 L8 -2"/>}
          {character.mark === "anvil" && <path d="M-15 -8 H8 L16 -13 V-5 L8 0 H4 V8 H11 V14 H-11 V8 H-3 V0 H-13Z"/>}
          {character.mark === "wolf" && <path d="M-15 -11 L-5 -7 L0 -13 L5 -7 L15 -11 L12 8 L0 15 L-12 8Z M-7 0 H-3 M3 0 H7"/>}
        </g>
        {isTank && outfit !== "field" && <path d="M105 78 L160 45 L215 78 L205 103 L160 89 L115 103Z" fill={`url(#class-metal-${character.id}-${outfit})`} stroke="#171d23" strokeWidth="6"/>}
        {!isTank && <path d={outfit === "ceremonial" ? "M160 166 L149 184 L160 202 L171 184Z" : "M160 170 L152 184 L160 194 L168 184Z"} fill={trim} stroke="#352a2a" strokeWidth="3"/>}
        {isTank && <path d="M160 207 L148 232 L160 256 L172 232Z" fill={trim} stroke="#22292d" strokeWidth="4"/>}
        <path d="M92 363 L73 413 L129 414 L145 382 M228 363 L247 413 L191 414 L175 382" fill="#111820" stroke={capeHem} strokeWidth="6"/>
        <path d="M52 259 L22 382 M268 259 L298 382" stroke={`url(#class-metal-${character.id}-${outfit})`} strokeWidth={isTank ? 18 : 10} strokeLinecap="round"/>
        <path d="M22 380 L14 410 M298 380 L306 410" stroke="#d4d5ca" strokeWidth="4" strokeLinecap="round"/>
        <path d="M160 185 L129 289 M168 186 L198 288" stroke={trim} strokeWidth="4" opacity=".85"/>
        <circle cx="118" cy="276" r="5" fill="#e1c276"/><circle cx="203" cy="276" r="5" fill="#e1c276"/>
        {!isTank && <><path d="M54 132 Q26 160 48 198 M266 132 Q294 160 272 198" fill="none" stroke={accent} strokeWidth="5" opacity=".85"/><path d="M78 305 L64 336 M242 305 L256 336" stroke={trim} strokeWidth="3"/></>}
      </g>
      <path d="M142 349 L160 369 L178 349" fill="none" stroke={trim} strokeWidth="4"/>
    </svg>
  );
}

function AssassinPortrait({ character, battle = false }: { character: Assassin; battle?: boolean }) {
  const palettes = {
    rose: ["#30252d", "#8d5968", "#e7c4a9", "#d0ad82"],
    steel: ["#202a36", "#4d667b", "#d4b69d", "#88644f"],
    teal: ["#182e31", "#426c69", "#bd967c", "#574038"],
    crimson: ["#302022", "#824348", "#c79a7d", "#554039"],
    ice: ["#1c2a38", "#4c7590", "#d6b69b", "#745347"],
    gold: ["#29231f", "#806744", "#bc8e70", "#42312c"],
  };
  const [cloak, armor, skin, hair] = palettes[character.palette as keyof typeof palettes];

  return (
    <svg className={`assassin-art ${battle ? "battle-art" : ""}`} viewBox="0 0 320 440" role="img" aria-label={`${character.gender} assassin ${character.name}`}>
      <defs>
        <linearGradient id={`cloak-${character.id}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={armor}/><stop offset=".48" stopColor={cloak}/><stop offset="1" stopColor="#0d131b"/></linearGradient>
        <linearGradient id={`skin-${character.id}`} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#f0d1b3"/><stop offset=".55" stopColor={skin}/><stop offset="1" stopColor="#684c45"/></linearGradient>
        <linearGradient id={`metal-${character.id}`} x1="0" y1="0" x2="1" y2=".2"><stop stopColor="#222a31"/><stop offset=".45" stopColor="#d0c4a4"/><stop offset=".62" stopColor="#59636a"/><stop offset="1" stopColor="#171d23"/></linearGradient>
        <filter id={`shadow-${character.id}`}><feDropShadow dx="0" dy="14" stdDeviation="10" floodColor="#02060a" floodOpacity=".65"/></filter>
      </defs>
      <ellipse cx="160" cy="421" rx="100" ry="15" fill="#02070b" opacity=".8"/>
      <g filter={`url(#shadow-${character.id})`}>
        <path d="M56 178 Q28 211 20 315 L8 405 Q72 433 137 407 L151 302Z" fill={`url(#cloak-${character.id})`} stroke="#141a20" strokeWidth="8"/>
        <path d="M264 178 Q292 211 300 315 L312 405 Q248 433 183 407 L169 302Z" fill={`url(#cloak-${character.id})`} stroke="#141a20" strokeWidth="8"/>
        <path d="M52 255 Q78 191 119 177 L201 177 Q246 199 269 255 L248 403 Q160 427 72 403Z" fill={`url(#cloak-${character.id})`} stroke="#1b2228" strokeWidth="8"/>
        <path d="M85 220 L122 185 L199 185 L235 221 L216 279 L160 303 L102 278Z" fill={`url(#metal-${character.id})`} stroke="#252d32" strokeWidth="6"/>
        <path d="M106 216 Q160 242 215 214 L203 260 Q160 281 117 258Z" fill={`url(#skin-${character.id})`} opacity=".9"/>
        <path d="M67 248 L119 271 L102 337 L49 316Z M253 248 L201 271 L218 337 L271 316Z" fill={`url(#metal-${character.id})`} stroke="#252b30" strokeWidth="6"/>
        <path d="M88 287 L231 287 L249 365 L160 386 L70 364Z" fill="#151c22" stroke="#8c7860" strokeWidth="5"/>
        <path d="M71 326 L246 309 L251 329 L76 349Z" fill={`url(#metal-${character.id})`} stroke="#282b2a" strokeWidth="4"/>
        <circle cx="160" cy="329" r="13" fill="#b08b50" stroke="#29241c" strokeWidth="5"/>
        <g transform="translate(160 30) scale(.8 .8) translate(-160 -30)">
        <path d="M114 96 Q119 45 160 42 Q206 46 209 101 L204 180 Q160 214 116 180Z" fill={`url(#skin-${character.id})`} stroke="#171c22" strokeWidth="6"/>
        <path d="M104 117 Q91 55 145 22 Q174 4 216 35 Q246 67 219 131 L207 89 Q173 102 133 80Z" fill={`url(#cloak-${character.id})`} stroke="#171d24" strokeWidth="10"/>
        <path d="M111 104 Q124 73 160 71 Q199 74 211 105 L197 132 Q160 116 123 135Z" fill={character.gender === "MALE" && character.id === "varek" ? "#101318" : `url(#skin-${character.id})`} stroke="#171c22" strokeWidth="5"/>
        <path d="M129 104 L148 108 M171 108 L192 103" stroke="#211d1c" strokeWidth="7" strokeLinecap="round"/>
        <path d="M134 114 L146 116 M174 116 L187 113" stroke={character.palette === "ice" ? "#89d5e0" : "#c89b5e"} strokeWidth="4" strokeLinecap="round"/>
        <path d="M128 108 Q138 101 149 109 Q139 119 128 108Z M171 109 Q182 101 193 107 Q182 119 171 109Z" fill="#f0e2d4"/>
        <ellipse cx="139" cy="109" rx="4" ry="5" fill={character.palette === "ice" ? "#65b6c8" : "#754348"}/><ellipse cx="182" cy="109" rx="4" ry="5" fill={character.palette === "ice" ? "#65b6c8" : "#754348"}/>
        <circle cx="140" cy="107" r="1.5" fill="#fff5e8"/><circle cx="183" cy="107" r="1.5" fill="#fff5e8"/>
        <path d="M128 101 Q138 96 149 102 M171 102 Q183 96 194 100" fill="none" stroke="#33272a" strokeWidth="4" strokeLinecap="round"/>
        <path d="M156 115 L151 135 L164 137" fill="none" stroke="#754f42" strokeWidth="4" strokeLinecap="round"/>
        <path d="M145 150 Q161 157 177 149" fill="none" stroke="#713f3e" strokeWidth="3" strokeLinecap="round"/>
        <path d="M148 146 Q161 141 174 145" fill="none" stroke="#f0c2ae" strokeWidth="2" opacity=".8"/>
        <path d="M115 131 Q123 137 130 136 M205 131 Q197 137 190 136" fill="none" stroke="#d88983" strokeWidth="2" opacity=".6"/>
        {character.beard && <path d="M126 145 Q159 164 194 143 L184 174 Q159 192 137 173Z" fill={hair} opacity=".92"/>}
        <path d={character.id === "kael" ? "M111 77 Q125 28 174 38 Q202 43 216 85 L188 74 L164 88 L137 75 L109 107Z" : character.id === "soren" ? "M107 74 Q117 28 162 25 Q203 29 217 79 L195 70 Q176 87 154 71 L126 90 L109 108Z" : "M115 69 Q156 44 205 70 L216 101 Q190 77 161 81 Q133 76 108 105Z"} fill={hair} opacity=".96"/>
        {character.id === "riven" && <path d="M184 109 L168 139" stroke="#e0c5ae" strokeWidth="3" strokeLinecap="round"/>}
        {character.id === "dagan" && <path d="M126 154 Q158 173 190 151" fill="none" stroke="#d7a278" strokeWidth="3" opacity=".8"/>}
        {character.id === "soren" && <path d="M111 130 Q119 139 126 145" fill="none" stroke="#8bd8e2" strokeWidth="3" opacity=".9"/>}
        {character.id === "kael" && <path d="M119 60 Q155 42 196 63" fill="none" stroke="#c1d0d5" strokeWidth="4" opacity=".8"/>}
        </g>
        <path d="M102 91 Q88 147 115 189 L87 176 Q58 132 81 79Z M215 91 Q236 143 207 190 L235 175 Q262 126 237 77Z" fill={`url(#cloak-${character.id})`} stroke="#171d24" strokeWidth="6"/>
        <path d="M77 186 Q160 227 244 186 L225 214 Q161 246 95 212Z" fill={`url(#metal-${character.id})`} stroke="#20272b" strokeWidth="5"/>
        <path d="M63 249 L95 235 L108 254 L77 272Z M257 249 L225 235 L212 254 L243 272Z" fill={`url(#metal-${character.id})`} stroke="#20272b" strokeWidth="5"/>
        <path d="M90 364 L71 413 L129 414 L145 382 M230 364 L249 413 L191 414 L175 382" fill="#111820" stroke="#343a3b" strokeWidth="7"/>
        <path d="M47 302 L24 383 M274 301 L296 382" stroke={`url(#metal-${character.id})`} strokeWidth="11" strokeLinecap="round"/>
        <path d="M24 381 L14 410 M296 380 L306 410" stroke="#d4d5ca" strokeWidth="4" strokeLinecap="round"/>
        <path d="M160 184 L129 289 M168 186 L198 288" stroke="#c1a66f" strokeWidth="4" opacity=".85"/>
        <circle cx="118" cy="276" r="5" fill="#c5a35e"/><circle cx="203" cy="276" r="5" fill="#c5a35e"/>
        <path d="M128 324 L154 333 L149 405 L132 422 L119 411Z M166 333 L192 324 L201 411 L188 422 L171 405Z" fill="#10171e" stroke="#a18b68" strokeWidth="4"/>
        <path d="M119 407 L151 411 L147 432 L108 438Z M169 411 L201 407 L212 438 L173 432Z" fill={`url(#metal-${character.id})`} stroke="#141a20" strokeWidth="4"/>
        <path d="M126 345 L151 351 M169 351 L194 345 M122 374 L149 379 M171 379 L198 374" stroke="#777064" strokeWidth="3" opacity=".8"/>
      </g>
    </svg>
  );
}

const storyScenes = [
  { eyebrow: "CHAPTER I · THE FALL", title: "A CROWN BURIED IN ASH", text: "The bells of Aurelion stopped on the night the capital fell. The Ashen Witch broke the empire's wards, and dawn has not reached its towers since.", image: "/fallen-empire.png", imageAlt: "The ruined towers of the fallen empire beneath a storm-dark sky", theme: "ruins" },
  { eyebrow: "CHAPTER II · THE BOND", title: "THE QUEEN'S LAST BEAST", text: "Vharos was once the empress's beloved dragon, her guardian since childhood. The Witch bound his heart in fire. He still knows the old song—somewhere beneath the rage.", image: "/ashen-dragon.png", imageAlt: "The fire dragon Vharos rising over a volcanic kingdom", theme: "dragon" },
  { eyebrow: "CHAPTER III · THE VOW", title: "SISTER ELOWEN'S LIGHT", text: "At the ruined abbey, Sister Elowen took up the Dawnblade. She will not destroy the dragon she once helped raise. Her sacred art can sever the curse and give Vharos his heart back.", image: "/abbess-sword.png", imageAlt: "A radiant golden sword, the Dawnblade", theme: "vow" },
  { eyebrow: "CHAPTER IV · THE LAST WAR", title: "EVERY FATE, ONE BATTLE", text: "The Ashen Witch waits in the throne hall. Your chosen champion must stand beside the abbess: save the dragon, end the Witch's reign, and decide whether the empire has a future.", image: "/fallen-empire.png", imageAlt: "The ruined throne city where the final battle will be fought", theme: "witch" },
];

const witchStoryScenes = [
  { eyebrow: "CHAPTER I · AURELION'S ROT", title: "A KINGDOM THAT FED ON ITS OWN", text: "The crown called Aurelion prosperous. Its ministers sold justice to the highest bidder, its governors took bribes for every scrap of bread, and the royal court feasted while whole districts went hungry. The empire did not fall in a day. It taught its people that their lives were worth less than a coin.", image: "/fallen-empire.png", imageAlt: "Aurelion's decaying capital, built on a kingdom in decline", theme: "poverty", caption: "AURELION · WHERE POWER HAD A PRICE" },
  { eyebrow: "CHAPTER II · THE ASH QUARTER", title: "BORN AMONG THE FORGOTTEN", text: "She was no princess. She was a girl from the Ash Quarter, where families patched their roofs with scraps and learned to make one meal last three days. She knew hunger before she knew the names of the nobles who caused it. Her family taught her to share even when there was almost nothing left.", image: "/fallen-empire.png", imageAlt: "The poor quarter beneath the imperial towers", theme: "family", caption: "THE ASH QUARTER · HER FIRST HOME" },
  { eyebrow: "CHAPTER III · THE LAST HEARTH", title: "THE PEOPLE SHE LOVED", text: "For a little while, a small home and the people inside it were enough. They dreamed of a life beyond the quarter: honest work, a safe door, a table where nobody had to count the last crust. She believed that love could keep the empire's cruelty outside.", image: "/fallen-empire.png", imageAlt: "Aurelion's poor district where the Witch's family made a home", theme: "family", caption: "BEFORE THE CROWN · BEFORE THE CURSE" },
  { eyebrow: "CHAPTER IV · THE BETRAYAL", title: "THE NIGHT THEY TOOK EVERYTHING", text: "A struggle for power swept through Aurelion. The court's bargains and rivalries reached the Ash Quarter, and her family was caught in the machinery of a kingdom that never saw them as people. She lost them all. The powerful called it collateral. In her grief, their excuse became the last thing she could forgive.", image: "/fallen-empire.png", imageAlt: "The city where the Ash Quarter and its people were abandoned", theme: "loss", caption: "NO JUSTICE CAME FOR THE FORGOTTEN" },
  { eyebrow: "CHAPTER V · THE DEATHLESS CROWN", title: "A GOD AWAKENS IN HER", text: "Grief opened a door inside her that the empire had never known existed. From the silence beyond death, an ancient power answered. She rose with strength that could rival a god of death, turned that power against the throne, and brought Aurelion down. Her revenge ended the corrupt empire—but it could not bring her family home.", image: "/fallen-empire.png", imageAlt: "Aurelion in ruins after the Witch's power awakened", theme: "awakening", caption: "THE ASHEN WITCH · SOVEREIGN OF ASH" },
  { eyebrow: "CHAPTER VI · THE FINAL WISH", title: "ONE LAST BATTLE", text: "Now a champion stands before her in the ruined throne hall. She will fight for the final wish she has carried through every loss. The Witch knows what her power can destroy. What she still does not know is whether the hero will hear the truth beneath her wrath—or what she will ask for if she wins.", image: "/fallen-empire.png", imageAlt: "The last battlefield in Aurelion's ruined throne city", theme: "last-wish", caption: "THE WITCH AGAINST YOUR CHOSEN CHAMPION" },
];

function WitchMemoryArtwork({ phase }: { phase: "poverty" | "family" | "loss" }) {
  return (
    <svg className={`witch-memory-art witch-memory-${phase}`} viewBox="0 0 640 500" aria-hidden="true">
      <defs>
        <linearGradient id="memory-sky" x2="0" y2="1"><stop stopColor="#5c4a3b" /><stop offset="1" stopColor="#141416" /></linearGradient>
        <linearGradient id="memory-fire" x2="0" y2="1"><stop stopColor="#e2b665" /><stop offset="1" stopColor="#8c3527" /></linearGradient>
        <filter id="memory-glow"><feGaussianBlur stdDeviation="13" /></filter>
      </defs>
      <path d="M0 0h640v500H0z" fill="url(#memory-sky)" />
      <circle cx="466" cy="139" r="87" fill="#c2864d" opacity=".14" filter="url(#memory-glow)" />
      <path d="M0 353 90 279l51 51 84-117 74 119 74-89 81 110 63-89 123 106v130H0Z" fill="#171719" />
      <path d="m55 353 80-112 82 112v147H55Zm304 0 85-147 104 147v147H359Z" fill="#252222" stroke="#584638" strokeWidth="5" />
      <path d="m47 252 89-79 93 79M348 215l96-91 113 91" fill="none" stroke="#877052" strokeWidth="9" opacity=".7" />
      <path d="M0 420h640v80H0z" fill="#0b0c0e" />
      <path d="M245 420q76-59 151 0v80H245Z" fill="#5b2820" />
      <ellipse cx="320" cy="422" rx="74" ry="17" fill="#d28b44" opacity=".36" filter="url(#memory-glow)" />
      <path className="memory-flame" d="M301 418q19-39 38 0l-9 23h-20Z" fill="url(#memory-fire)" />
      {phase !== "poverty" && <g className="memory-family-figures">
        <path d="M181 297q4-69 45-69t45 69v102H181Z" fill={phase === "loss" ? "#443b38" : "#78644e"} />
        <circle cx="226" cy="212" r="25" fill="#b68e70" />
        <path d="M273 329q4-90 54-90t54 90v94H273Z" fill={phase === "loss" ? "#51443d" : "#9b7958"} />
        <circle cx="327" cy="233" r="29" fill="#c39b77" />
        <path d="M359 344q3-58 36-58t35 58v77h-71Z" fill="#54474b" />
        <circle cx="394" cy="275" r="21" fill="#d0a17e" />
      </g>}
      {phase === "poverty" && <g className="memory-family-figures" fill="#171719">
        <path d="M188 396q3-57 37-57t37 57v57h-74Z" /><circle cx="225" cy="327" r="20" />
        <path d="M424 396q3-57 37-57t37 57v57h-74Z" /><circle cx="461" cy="327" r="20" />
      </g>}
      {phase === "loss" && <path d="M137 98 481 446M483 98 140 446" stroke="#bc7547" strokeWidth="3" opacity=".24" />}
      <path d="M0 0h640v500H0z" fill="none" stroke="#d4ae71" strokeWidth="2" opacity=".32" />
    </svg>
  );
}

function UploadedHeroPortrait({ src, name, className = "", filter }: { src: string; name: string; className?: string; filter?: string }) {
  return (
    <div className={`uploaded-hero-image ${className}`}>
      <Image
        src={src}
        alt={name}
        fill
        unoptimized
        sizes="(max-width: 700px) 48vw, 32vw"
        style={{ objectFit: "contain", objectPosition: "center center", filter }}
      />
    </div>
  );
}

function WitchPortrait({ className = "" }: { className?: string }) {
  return (
    <svg className={`witch-portrait ${className}`} viewBox="0 0 320 480" role="img" aria-label="The Ashen Witch, tall sorceress and sovereign of ash">
      <defs>
        <linearGradient id="witch-hair" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f4e9dc" /><stop offset=".42" stopColor="#a9abb5" /><stop offset="1" stopColor="#4a4650" /></linearGradient>
        <linearGradient id="witch-robe" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#393640" /><stop offset=".48" stopColor="#17191e" /><stop offset="1" stopColor="#080b10" /></linearGradient>
        <linearGradient id="witch-skin" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f2d9cb" /><stop offset=".58" stopColor="#c39b92" /><stop offset="1" stopColor="#755a61" /></linearGradient>
        <linearGradient id="witch-metal" x1="0" y1="0" x2="1" y2=".8"><stop stopColor="#d0b38b" /><stop offset=".35" stopColor="#55464c" /><stop offset="1" stopColor="#17151b" /></linearGradient>
        <radialGradient id="witch-eye"><stop stopColor="#ffd1a0" /><stop offset=".48" stopColor="#db5552" /><stop offset="1" stopColor="#751e31" /></radialGradient>
        <filter id="witch-shadow"><feDropShadow dx="0" dy="13" stdDeviation="11" floodColor="#030407" floodOpacity=".65" /></filter>
        <filter id="witch-aura"><feGaussianBlur stdDeviation="12" /></filter>
      </defs>
      <ellipse cx="160" cy="463" rx="74" ry="12" fill="#050609" opacity=".8" />
      <ellipse cx="160" cy="303" rx="108" ry="150" fill="#9b4252" opacity=".09" filter="url(#witch-aura)" />
      <g filter="url(#witch-shadow)">
        <path d="M117 142 Q70 166 48 238 L28 391 Q67 422 110 397 L144 259Z M203 142 Q250 166 272 238 L292 391 Q253 422 210 397 L176 259Z" fill="url(#witch-hair)" stroke="#34323b" strokeWidth="5" />
        <path d="M111 183 Q67 220 49 302 L40 410 Q82 432 120 402 L150 277Z M209 183 Q253 220 271 302 L280 410 Q238 432 200 402 L170 277Z" fill="url(#witch-robe)" stroke="#090b10" strokeWidth="7" />
        <path d="M105 188 L135 169 L185 169 L215 188 L249 271 L223 332 L97 332 L71 271Z" fill="url(#witch-metal)" stroke="#15151b" strokeWidth="6" />
        <path d="M115 204 L160 184 L205 204 L190 270 L160 290 L130 270Z" fill="#222027" stroke="#9e7d77" strokeWidth="4" />
        <path d="M135 211 L160 223 L185 211 L178 262 L160 279 L142 262Z" fill="#17171d" stroke="#c6a378" strokeWidth="3" />
        <path d="M116 289 Q160 309 204 289 L231 408 Q160 447 89 408Z" fill="url(#witch-robe)" stroke="#71616a" strokeWidth="5" />
        <path d="M145 299 L160 319 L175 299 L167 424 L153 424Z" fill="#832f42" opacity=".76" />
        <path d="M101 335 L219 335 L231 352 L160 372 L89 352Z" fill="url(#witch-metal)" stroke="#15151b" strokeWidth="4" />
        <path d="M160 334 L160 417" stroke="#d4ae78" strokeWidth="3" opacity=".8" />
        <circle cx="160" cy="351" r="8" fill="#d77b72" stroke="#e1c7a2" strokeWidth="3" />
        <path d="M121 397 L148 406 L142 453 L102 462 L91 450Z M199 397 L172 406 L178 453 L218 462 L229 450Z" fill="#15171d" stroke="#837078" strokeWidth="5" />
        <path d="M100 449 L143 446 L139 466 L84 470Z M180 446 L223 449 L236 470 L181 466Z" fill="#111319" stroke="#b49b7b" strokeWidth="4" />
        <path d="M116 78 Q119 37 160 34 Q202 37 204 80 L198 133 Q160 162 122 133Z" fill="url(#witch-skin)" stroke="#27232a" strokeWidth="5" />
        <path d="M108 88 Q88 37 134 14 L153 42 L162 5 L176 38 L205 11 L211 73 L197 89 L185 63 L161 79 L135 61Z" fill="url(#witch-hair)" stroke="#34313b" strokeWidth="5" />
        <path d="M112 92 Q92 147 115 207 L89 184 Q62 135 83 77Z M208 91 Q230 148 205 207 L232 184 Q258 133 237 77Z" fill="url(#witch-hair)" stroke="#34313b" strokeWidth="4" />
        <path d="M111 94 Q127 71 151 74 L148 89 Q132 84 120 103Z M169 74 Q195 70 210 94 L201 103 Q188 85 172 89Z" fill="#4a4650" />
        <path d="M120 105 Q135 94 151 104 Q136 118 120 105Z M169 104 Q186 94 201 104 Q185 118 169 104Z" fill="#f3e5d9" stroke="#4b3339" strokeWidth="3" />
        <ellipse cx="137" cy="105" rx="5" ry="7" fill="url(#witch-eye)" /><ellipse cx="184" cy="105" rx="5" ry="7" fill="url(#witch-eye)" />
        <circle cx="138" cy="103" r="1.7" fill="#fff2df" /><circle cx="185" cy="103" r="1.7" fill="#fff2df" />
        <path d="M116 96 L151 99 M169 99 L204 96" stroke="#30252b" strokeWidth="5" strokeLinecap="round" />
        <path d="M159 108 L153 127 L165 129" fill="none" stroke="#916b68" strokeWidth="3" strokeLinecap="round" />
        <path d="M150 140 Q160 145 171 139" fill="none" stroke="#7b444a" strokeWidth="3" strokeLinecap="round" />
        <path d="M122 126 Q136 139 150 132 M198 126 Q184 139 170 132" fill="none" stroke="#b87b76" strokeWidth="2" opacity=".8" />
        <path d="M119 62 Q140 42 160 54 Q180 39 202 63" fill="none" stroke="#e5c27e" strokeWidth="4" />
        <path d="M160 8 L168 42 L160 55 L152 42Z M133 22 L143 49 L136 57 L125 37Z M187 21 L195 45 L186 55 L177 43Z" fill="#b89a68" stroke="#27222a" strokeWidth="3" />
        <path d="M102 209 Q81 267 100 302 M218 209 Q239 267 220 302" fill="none" stroke="#f0e2d5" strokeWidth="5" opacity=".65" />
        <path d="M131 182 L160 204 L189 182" fill="none" stroke="#d4b28a" strokeWidth="3" />
        <path d="M112 195 L94 225 M208 195 L226 225" stroke="#bc5965" strokeWidth="4" opacity=".85" />
      </g>
    </svg>
  );
}

function ThiefPortrait({ className = "" }: { className?: string }) {
  return (
    <svg className={`thief-art ${className}`} viewBox="0 0 320 480" role="img" aria-label="A tall, handsome young thief with twin blades">
      <defs>
        <linearGradient id="thief-hair" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b8d7d2" /><stop offset=".35" stopColor="#426f78" /><stop offset="1" stopColor="#14242c" /></linearGradient>
        <linearGradient id="thief-coat" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#25444d" /><stop offset=".48" stopColor="#18232c" /><stop offset="1" stopColor="#0b1018" /></linearGradient>
        <linearGradient id="thief-skin" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f4d8bd" /><stop offset=".6" stopColor="#d0a88d" /><stop offset="1" stopColor="#806058" /></linearGradient>
        <linearGradient id="thief-steel" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e9f4e9" /><stop offset=".5" stopColor="#86b2b1" /><stop offset="1" stopColor="#273f4a" /></linearGradient>
        <filter id="thief-shadow"><feDropShadow dx="0" dy="14" stdDeviation="10" floodColor="#02060a" floodOpacity=".65" /></filter>
      </defs>
      <ellipse cx="160" cy="464" rx="72" ry="12" fill="#030609" opacity=".8" />
      <g filter="url(#thief-shadow)">
        <path d="M118 165 Q72 192 54 277 L40 405 Q79 425 118 402 L151 266Z M202 165 Q248 192 266 277 L280 405 Q241 425 202 402 L169 266Z" fill="url(#thief-coat)" stroke="#0a1118" strokeWidth="7" />
        <path d="M119 318 L151 330 L140 438 L112 450 L98 432Z M201 318 L169 330 L180 438 L208 450 L222 432Z" fill="#141a20" stroke="#647c7c" strokeWidth="4" />
        <path d="M106 434 L144 438 L140 461 L91 465Z M176 438 L214 434 L229 465 L180 461Z" fill="#10151b" stroke="#a78b63" strokeWidth="4" />
        <path d="M112 175 L137 156 L183 156 L208 175 L230 267 L207 322 L113 322 L90 267Z" fill="url(#thief-coat)" stroke="#50656a" strokeWidth="5" />
        <path d="M132 177 L160 197 L188 177 L205 239 L160 284 L115 239Z" fill="#25353b" stroke="#b09b75" strokeWidth="4" />
        <path d="M143 207 L160 221 L177 207 L171 255 L160 266 L149 255Z" fill="#172128" stroke="#719395" strokeWidth="3" />
        <path d="M104 272 L216 272 L224 289 L160 308 L96 289Z" fill="#10171d" stroke="#a18b68" strokeWidth="4" />
        <path d="M121 279 L199 279 M160 273 L160 306" stroke="#c1aa7a" strokeWidth="3" />
        <circle cx="160" cy="289" r="8" fill="#77c9bf" stroke="#d8e9d8" strokeWidth="3" />
        <path d="M117 192 L81 263 L104 281 L132 222 M203 192 L239 263 L216 281 L188 222" fill="none" stroke="#263b43" strokeWidth="14" strokeLinecap="round" />
        <path d="M75 251 L36 363 L48 374 L96 268Z M245 251 L284 363 L272 374 L224 268Z" fill="url(#thief-steel)" stroke="#23373e" strokeWidth="4" />
        <path d="M83 250 L101 266 M237 250 L219 266" stroke="#d2b778" strokeWidth="7" strokeLinecap="round" />
        <path d="M128 69 Q132 35 160 34 Q190 35 192 72 L187 126 Q160 151 133 126Z" fill="url(#thief-skin)" stroke="#28262a" strokeWidth="5" />
        <path d="M120 85 Q99 40 136 14 Q166 -3 193 21 Q220 48 199 98 L187 69 Q163 85 143 63 L127 102Z" fill="url(#thief-hair)" stroke="#12212a" strokeWidth="5" />
        <path d="M127 77 Q105 123 126 186 L98 161 Q77 110 101 61Z M193 76 Q215 126 193 190 L221 161 Q240 110 216 60Z" fill="url(#thief-hair)" stroke="#12212a" strokeWidth="4" />
        <path d="M131 88 Q145 79 156 88 Q145 100 131 88Z M164 88 Q178 79 190 87 Q177 100 164 88Z" fill="#f1e4d8" />
        <ellipse cx="145" cy="88" rx="5" ry="7" fill="#4a9d9a" /><ellipse cx="178" cy="88" rx="5" ry="7" fill="#4a9d9a" />
        <circle cx="146" cy="86" r="2" fill="#fff6e8" /><circle cx="179" cy="86" r="2" fill="#fff6e8" />
        <path d="M130 81 L157 83 M164 83 L191 80" stroke="#242128" strokeWidth="4" strokeLinecap="round" />
        <path d="M160 94 L155 112 L164 114 M149 127 Q160 132 171 126" fill="none" stroke="#8c5c53" strokeWidth="3" strokeLinecap="round" />
        <path d="M138 148 L160 167 L182 148 M129 180 L146 193 M191 180 L174 193" fill="none" stroke="#9abbb3" strokeWidth="3" opacity=".8" />
        <path d="M146 117 L151 120 M170 120 L175 117" stroke="#d58d83" strokeWidth="2" opacity=".7" />
      </g>
    </svg>
  );
}

function AbbessPortrait({ className = "" }: { className?: string }) {
  return (
    <svg className={`abbess-art ${className}`} viewBox="0 0 320 500" role="img" aria-label="Sister Elowen, the Dawnblade abbess">
      <defs>
        <linearGradient id="abbess-veil" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff8db"/><stop offset=".48" stopColor="#d8cba7"/><stop offset="1" stopColor="#806f57"/></linearGradient>
        <linearGradient id="abbess-robe" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#fff5da"/><stop offset=".5" stopColor="#b9a887"/><stop offset="1" stopColor="#393b3b"/></linearGradient>
        <linearGradient id="abbess-gold" x1="0" y1="0" x2="1" y2=".6"><stop stopColor="#fff2a1"/><stop offset=".42" stopColor="#d5aa4f"/><stop offset="1" stopColor="#684e28"/></linearGradient>
        <linearGradient id="abbess-skin" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe4c5"/><stop offset="1" stopColor="#bc8e70"/></linearGradient>
        <filter id="abbess-glow"><feGaussianBlur stdDeviation="7" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <ellipse cx="160" cy="480" rx="76" ry="12" fill="#060a0e" opacity=".8"/>
      <circle cx="160" cy="116" r="79" fill="none" stroke="url(#abbess-gold)" strokeWidth="3" opacity=".7" filter="url(#abbess-glow)"/>
      <path d="M66 191 Q78 151 115 147 L205 147 Q244 159 257 203 L282 423 Q160 474 38 423Z" fill="url(#abbess-robe)" stroke="#4e493c" strokeWidth="7"/>
      <path d="M87 201 L125 168 L195 168 L233 201 L207 266 L160 297 L113 266Z" fill="#e1d5b5" stroke="url(#abbess-gold)" strokeWidth="5"/>
      <path d="M124 173 Q160 193 196 173 L186 236 Q160 259 134 236Z" fill="#c6a960" stroke="#58492d" strokeWidth="4"/>
      <path d="M67 213 L112 194 L126 411 L76 431 L49 393Z M253 213 L208 194 L194 411 L244 431 L271 393Z" fill="url(#abbess-veil)" stroke="#766343" strokeWidth="5"/>
      <path d="M103 255 L160 290 L217 255 L239 424 L160 447 L81 424Z" fill="url(#abbess-robe)" stroke="#8c7443" strokeWidth="5"/>
      <path d="M160 285 L125 328 L151 343 L134 428 L160 443 L186 428 L169 343 L195 328Z" fill="url(#abbess-gold)" stroke="#72572e" strokeWidth="4"/>
      <path d="M105 295 L215 295 L224 319 L96 319Z" fill="#423c32" stroke="url(#abbess-gold)" strokeWidth="4"/>
      <circle cx="160" cy="307" r="13" fill="#f3dc8e" stroke="#684e28" strokeWidth="4"/>
      <path d="M119 88 Q121 44 160 39 Q201 44 202 90 L195 162 Q160 187 125 162Z" fill="url(#abbess-skin)" stroke="#44392f" strokeWidth="5"/>
      <path d="M104 108 Q92 62 126 34 Q159 7 193 31 Q226 55 215 112 L201 86 Q162 102 121 81Z" fill="url(#abbess-veil)" stroke="#695a40" strokeWidth="6"/>
      <path d="M111 81 Q92 109 111 173 L91 204 Q68 130 87 76 M209 81 Q228 109 209 173 L229 204 Q252 130 233 76" fill="url(#abbess-veil)" stroke="#695a40" strokeWidth="5"/>
      <path d="M121 98 Q135 75 160 76 Q186 77 199 99 L190 123 Q160 111 130 124Z" fill="url(#abbess-skin)" stroke="#493a32" strokeWidth="4"/>
      <path d="M132 96 L148 99 M172 99 L188 96" stroke="#493a32" strokeWidth="5" strokeLinecap="round"/>
      <path d="M134 106 L147 108 M173 108 L186 106" stroke="#a88a47" strokeWidth="4" strokeLinecap="round"/>
      <path d="M159 107 L154 126 L165 128 M149 143 Q160 148 171 142" fill="none" stroke="#946c57" strokeWidth="3" strokeLinecap="round"/>
      <path d="M81 242 L54 345 M239 242 L266 345" stroke="url(#abbess-gold)" strokeWidth="8" strokeLinecap="round"/>
      <path d="M57 340 L47 379 M263 340 L273 379" stroke="#efe2c1" strokeWidth="5" strokeLinecap="round"/>
      <path d="M159 169 L159 246" stroke="url(#abbess-gold)" strokeWidth="4"/>
      <path d="M160 268 L150 280 L160 292 L170 280Z" fill="#f4dc8c" stroke="#554426" strokeWidth="3"/>
      <path d="M119 351 L145 367 M201 351 L175 367 M112 385 L140 399 M208 385 L180 399" stroke="#aa8d50" strokeWidth="3" opacity=".8"/>
      <path d="M45 198 L21 422" stroke="#171d20" strokeWidth="12" strokeLinecap="round"/>
      <path d="M44 195 L22 410 L35 389 L58 197Z" fill="url(#abbess-gold)" stroke="#fff1bc" strokeWidth="3" filter="url(#abbess-glow)"/>
      <path d="M30 204 L58 202 M27 210 L44 221" stroke="#fff3c8" strokeWidth="7" strokeLinecap="round"/>
      <path d="M45 184 L37 197 L45 209 L53 197Z" fill="#fff3bd" stroke="#986e2e" strokeWidth="3"/>
    </svg>
  );
}

export default function Home() {
  const [activeMenu, setActiveMenu] = useState("battle");
  const [choosingHero, setChoosingHero] = useState(false);
  const [choosingBattlefield, setChoosingBattlefield] = useState(false);
  const [showingPrologue, setShowingPrologue] = useState(false);
  const [playingAsWitch, setPlayingAsWitch] = useState(false);
  const [storyStep, setStoryStep] = useState(0);
  const [selectedHero, setSelectedHero] = useState(heroes[0]);
  const [selectedAssassin, setSelectedAssassin] = useState(assassins[0]);
  const [selectedMage, setSelectedMage] = useState(mages[0]);
  const [selectedTank, setSelectedTank] = useState(tanks[0]);
  const [choosingAssassin, setChoosingAssassin] = useState(false);
  const [choosingMage, setChoosingMage] = useState(false);
  const [choosingTank, setChoosingTank] = useState(false);
  const [outfit, setOutfit] = useState<Outfit>("field");
  const [heroName, setHeroName] = useState("");
  const [heroImages, setHeroImages] = useState<Record<string, HeroImage>>({});
  const [gameSave, setGameSave] = useState<GameSave>(() => createInitialSave());
  const [saveReady, setSaveReady] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [studioPanel, setStudioPanel] = useState<StudioPanel | null>(null);
  const [heroImageError, setHeroImageError] = useState("");
  useEffect(() => {
    let active = true;
    loadGameSave().then((stored) => {
      if (!active) return;
      if (stored?.version === 1) {
        setGameSave(normalizeGameSave(stored));
        setHeroImages(stored.heroImages ?? {});
        setHeroName(stored.profileName ?? "");
        setPlayingAsWitch(stored.playingAsWitch ?? false);
        const savedClass = heroes.find((item) => item.id === stored.selectedHeroId);
        const savedAssassin = assassins.find((item) => item.id === stored.selectedCharacterId);
        const savedMage = mages.find((item) => item.id === stored.selectedCharacterId);
        const savedTank = tanks.find((item) => item.id === stored.selectedCharacterId);
        if (savedClass) setSelectedHero(savedClass);
        if (savedAssassin) setSelectedAssassin(savedAssassin);
        if (savedMage) setSelectedMage(savedMage);
        if (savedTank) setSelectedTank(savedTank);
      }
      setSaveReady(true);
    }).catch((error: unknown) => {
      if (!active) return;
      setSaveError(error instanceof Error ? error.message : "Local game save could not be loaded.");
      setSaveReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!saveReady) return;
    const timer = window.setTimeout(() => {
      persistGameSave({ ...gameSave, profileName: heroName, heroImages }).then(() => setSaveError("")).catch((error: unknown) => {
        setSaveError(error instanceof Error ? error.message : "Local game save could not be written.");
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [gameSave, heroImages, heroName, saveReady]);
  const selectedDetails = selectedHero.id === "assassin" ? selectedAssassin : selectedHero.id === "mage" ? selectedMage : selectedHero.id === "tank" ? selectedTank : selectedHero;
  const activeProfileHero = gameSave.heroes[playingAsWitch ? "ashen-witch" : selectedDetails.id];
  const activeStoryScenes = playingAsWitch ? witchStoryScenes : storyScenes;
  const choosingRoster = choosingAssassin || choosingMage || choosingTank;
  const rosterTitle = choosingAssassin ? "ASSASSINS" : choosingMage ? "MAGES" : "TANKS";
  const customizedHeroImages: Record<string, HeroImage> = Object.fromEntries(
    Object.entries(heroImages).map(([heroId, image]) => {
      const customization = gameSave.heroCustomizations?.[heroId];
      return [heroId, {
        ...image,
        src: customization?.cutoutSrc ?? image.src,
        filter: customization
          ? `brightness(${customization.characterBrightness}%) hue-rotate(${customization.hue}deg) saturate(${customization.saturation}%)`
          : undefined,
      }];
    }),
  );
  const selectedHeroImage = customizedHeroImages[selectedDetails.id];

  function invalidateHeroCutout(heroId: string) {
    setGameSave((current) => {
      const customization = current.heroCustomizations[heroId];
      if (!customization?.cutoutSrc) return current;
      return {
        ...current,
        heroCustomizations: {
          ...current.heroCustomizations,
          [heroId]: { ...customization, cutoutSrc: null },
        },
      };
    });
  }

  function loadHeroImage(file: File, heroId: string) {
    setHeroImageError("");
    if (!file.type.startsWith("image/")) {
      setHeroImageError("Зөвхөн зургийн файл сонгоно уу.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setHeroImageError("Зургийн хэмжээ 10 MB-аас бага байх ёстой.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setHeroImageError("Зургийг уншиж чадсангүй. Өөр зураг сонгоно уу.");
        return;
      }
      const source = reader.result;
      invalidateHeroCutout(heroId);
      setHeroImages((images) => ({
        ...images,
        [heroId]: { src: source, name: file.name.replace(/\.[^.]+$/, "") || "Uploaded hero" },
      }));
    };
    reader.onerror = () => setHeroImageError("Зургийг уншиж чадсангүй. Өөр зураг сонгоно уу.");
    reader.readAsDataURL(file);
  }

  function setReferenceHeroImage(heroId: string) {
    invalidateHeroCutout(heroId);
    setHeroImages((images) => ({
      ...images,
      [heroId]: { src: "/hero-reference.png", name: "Original reference hero" },
    }));
    setHeroImageError("");
  }

  function clearHeroImage(heroId: string) {
    invalidateHeroCutout(heroId);
    setHeroImages((images) => {
      const remaining = { ...images };
      delete remaining[heroId];
      return remaining;
    });
    setHeroImageError("");
  }

  function handleMenu(action: string) {
    setActiveMenu(action);
    if (action === "learn") setStudioPanel("learn");
    if (action === "battle") {
      setChoosingHero(false);
      setChoosingBattlefield(true);
      setShowingPrologue(false);
      setPlayingAsWitch(false);
      setStoryStep(0);
    }
    if (action === "continue") setStudioPanel("quests");
    if (action === "hero" || action === "profile") setStudioPanel("hero");
    if (action === "code") setStudioPanel("code");
    if (action === "skills") setStudioPanel("skills");
    if (action === "arena") setStudioPanel("battle");
    if (action === "quests") setStudioPanel("quests");
  }

  function advanceStory() {
    if (storyStep < activeStoryScenes.length - 1) {
      setStoryStep((step) => step + 1);
      return;
    }
    setShowingPrologue(false);
    setChoosingBattlefield(false);
    setChoosingHero(true);
  }

  function startCampaign(asWitch: boolean) {
    setPlayingAsWitch(asWitch);
    setHeroName(asWitch ? "ASHEN WITCH" : "");
    setStoryStep(0);
    setShowingPrologue(true);
  }

  function confirmHero() {
    if (!heroName.trim()) return;
    setChoosingHero(false);
    setGameSave((current) => ({
      ...current,
      profileName: heroName.trim(),
      selectedHeroId: selectedHero.id,
      selectedCharacterId: selectedDetails.id,
      playingAsWitch,
    }));
    setStudioPanel("battle");
  }

  function chooseClass(hero: (typeof heroes)[number]) {
    setSelectedHero(hero);
    setChoosingAssassin(hero.id === "assassin");
    setChoosingMage(hero.id === "mage");
    setChoosingTank(hero.id === "tank");
    setOutfit("field");
  }

  return (
    <main className="fantasy-shell">
      <div className="magic-vignette" />

      <section className="left-crest">
        <div className="crest-symbol">✦</div>
        <h1><span>CODE</span>X</h1>
        <p>A PATH BEYOND THE WHISPERING WOODS</p>
        <div className="crest-rule"><i /></div>
      </section>

      <aside className="left-panel">
        <nav className="fantasy-menu" aria-label="Main menu">
          {menuItems.map((item) => (
            <button
              className={`fantasy-menu-item ${activeMenu === item.action ? "active" : ""}`}
              key={item.label}
              onClick={() => handleMenu(item.action)}
              type="button"
            >
              <span className="menu-glyph">{item.icon}</span>
              <span>{item.label}</span>
              {item.action === "battle" && <i className="new-badge">NEW</i>}
            </button>
          ))}
        </nav>

        <button className="save-slot" type="button" onClick={() => setStudioPanel("hero")}>
          <span className="save-glyph">♞</span>
          <span><small>HERO PROFILE</small><strong>{activeProfileHero?.name || gameSave.profileName || selectedDetails.name}</strong></span>
          <em>LV.{activeProfileHero?.level ?? 1}</em>
        </button>
      </aside>

      <aside className="wanderer-card">
        <div className="wanderer-icon">♧</div>
        <div><strong>{gameSave.profileName || "WANDERER"}</strong><small>LEVEL {Math.floor(gameSave.xp / 100) + 1} · BEGINNER&apos;S PATH</small><span><b style={{ width: `${gameSave.xp % 100}%` }} /> <i>{gameSave.xp % 100} / 100 XP</i></span></div>
      </aside>

      <section className="quest-panel">
        <h2><span>♢</span> CURRENT QUEST <span>♢</span></h2>
        <div className="quest-content">
          <span className="quest-rune">◇</span>
          <div><h3>Awakening</h3><p>Follow the forest path<br />deeper into CodeX</p></div>
        </div>
      </section>

      <section className="inventory-panel">
        <h2><span>♢</span> INVENTORY PREVIEW <span>♢</span></h2>
        <div className="inventory-row">
          {inventory.map((item) => (
            <div className="inventory-slot" title={item.name} aria-label={`${item.count} ${item.name}`} key={item.name}>
              <span>{item.icon}</span><b>{item.count}</b>
            </div>
          ))}
        </div>
        <button className="open-inventory" type="button" onClick={() => { setActiveMenu("skills"); setStudioPanel("skills"); }}>⚙ Open inventory</button>
      </section>

      <footer className="fantasy-footer"><span>Ver. 1.0.0</span><span>EN</span></footer>

      {studioPanel && <CodexStudio
        key={selectedDetails.id}
        initialPanel={studioPanel}
        save={gameSave}
        selectedHero={selectedDetails}
        playerIsWitch={playingAsWitch}
        heroImage={heroImages[playingAsWitch ? "ashen-witch" : selectedDetails.id]}
        opponentImage={playingAsWitch ? heroImages[selectedDetails.id] : undefined}
        fallbackArt={selectedHero.id === "assassin" ? <AssassinPortrait character={selectedAssassin} /> : selectedHero.id === "mage" ? <ClassPortrait character={selectedMage} outfit={outfit} /> : selectedHero.id === "tank" ? <ClassPortrait character={selectedTank} outfit={outfit} /> : <ThiefPortrait />}
        witchFallbackArt={<WitchPortrait />}
        heroImageError={heroImageError}
        onSaveChange={setGameSave}
        onHeroImageUpload={(file) => loadHeroImage(file, playingAsWitch ? "ashen-witch" : selectedDetails.id)}
        onUseReferenceImage={() => setReferenceHeroImage(playingAsWitch ? "ashen-witch" : selectedDetails.id)}
        onClearHeroImage={() => clearHeroImage(playingAsWitch ? "ashen-witch" : selectedDetails.id)}
        onClose={() => setStudioPanel(null)}
        saveError={saveError}
      />}

      {choosingBattlefield && (
        <div className="battlefield-overlay">
          <section className={`battlefield-screen ${showingPrologue ? `prologue-screen scene-${activeStoryScenes[storyStep].theme}` : ""}`} role="dialog" aria-modal="true" aria-label={showingPrologue ? `Chronicle of ${playingAsWitch ? "the Ashen Witch" : "the fallen empire"}` : "Choose a battlefield"}>
            {showingPrologue ? (() => {
              const scene = activeStoryScenes[storyStep];
              const caption = "caption" in scene && typeof scene.caption === "string" ? scene.caption : storyStep === 1 ? "HER NAME IS VHAROS. HE REMEMBERS HER VOICE." : storyStep === 2 ? "SISTER ELOWEN · ABBESS OF THE LAST SANCTUARY" : storyStep === 3 ? "THE ASHEN WITCH · THE CROWN'S USURPER" : "AURELION · THE EMPIRE THAT ONCE HELD THE NORTH";
              return <>
                <div className="prologue-backdrop" key={`backdrop-${scene.theme}`}><Image src={scene.image} alt="" fill preload sizes="100vw" /></div>
                <div className="prologue-shade" />
                <header className="battlefield-topbar">
                  <span><i>CODEX CHRONICLES</i><b>{playingAsWitch ? "THE ASHEN WITCH · THE LAST WISH" : "THE FALLEN EMPIRE"}</b></span>
                  <button type="button" onClick={() => setShowingPrologue(false)}>← BATTLEFIELDS</button>
                </header>
                <div className="prologue-progress" aria-label={`Chapter ${storyStep + 1} of ${activeStoryScenes.length}`} style={{ gridTemplateColumns: `repeat(${activeStoryScenes.length}, 1fr)` }}>
                  {activeStoryScenes.map((part, index) => <i className={index <= storyStep ? "active" : ""} key={part.eyebrow} />)}
                </div>
                {scene.theme === "dragon" && <Image className="prologue-dragon" src="/ashen-dragon.png" alt="Vharos, the empress's beloved dragon" width={768} height={1365} preload />}
                {scene.theme === "vow" && <Image className="prologue-sword" src="/abbess-sword.png" alt="The Dawnblade shining with sacred fire" width={1024} height={768} preload />}
                {scene.theme === "vow" && <AbbessPortrait className="prologue-abbess" />}
                {(scene.theme === "witch" || scene.theme === "awakening" || scene.theme === "last-wish") && <WitchPortrait className="prologue-witch" />}
                {playingAsWitch && (scene.theme === "poverty" || scene.theme === "family" || scene.theme === "loss") && <div className={`witch-memory-stage memory-${scene.theme}`}><WitchMemoryArtwork phase={scene.theme} /></div>}
                <article className="prologue-copy" key={`copy-${scene.theme}`}>
                  <span>{scene.eyebrow}</span>
                  <h1>{scene.title}</h1>
                  <p>{scene.text}</p>
                  <small>{caption}</small>
                </article>
                <footer className="prologue-controls">
                  <button type="button" className="chronicle-back" onClick={() => storyStep === 0 ? setShowingPrologue(false) : setStoryStep((step) => step - 1)}>{storyStep === 0 ? "← BACK TO MAP" : "← PREVIOUS"}</button>
                  <span>{String(storyStep + 1).padStart(2, "0")} <i>/</i> {String(activeStoryScenes.length).padStart(2, "0")}</span>
                  <button type="button" className="chronicle-next" onClick={advanceStory}>{storyStep === activeStoryScenes.length - 1 ? playingAsWitch ? "CHOOSE YOUR OPPONENT" : "CHOOSE YOUR CHAMPION" : "CONTINUE THE STORY"} <b>→</b></button>
                </footer>
              </>;
            })() : <>
              <div className="battlefield-backdrop" />
              <div className="battlefield-moon" />
              <header className="battlefield-topbar">
                <span><i>CODEX · WORLD CHRONICLES</i><b>SELECT YOUR DESTINY</b></span>
                <button type="button" onClick={() => setChoosingBattlefield(false)}>×</button>
              </header>
              <main className="battlefield-content">
                <section className="battlefield-copy">
                  <div className="battlefield-kicker"><i /> FIRST CHRONICLE <i /></div>
                  <span className="battlefield-chapter">THE LAST WAR · CHAPTER I</span>
                  <h1>THE FALLEN<br /><em>EMPIRE</em></h1>
                  <p className="battlefield-lede">A kingdom in ashes. A witch upon the throne. One final dawn still within reach.</p>
                  <p className="battlefield-description">The Ashen Witch has shattered Aurelion and turned the empress&apos;s beloved dragon against its people. Sister Elowen, the last abbess, carries the Dawnblade into the ruined capital. Stand with her: the fate of every soul now rests on this battle.</p>
                  <div className="battlefield-facts"><span><b>01</b> RUINED CAPITAL</span><span><b>02</b> THE ASHEN WITCH</span><span><b>03</b> VHAROS, THE FIRE DRAKE</span></div>
                  <p className="battlefield-choice-prompt">CHOOSE WHOSE STORY TO ENTER BELOW</p>
                </section>
                <div className="battlefield-art">
                  <div className="battlefield-castle"><Image src="/fallen-empire.png" alt="Aurelion's ruined imperial citadel" fill preload sizes="(max-width: 760px) 100vw, 65vw" /></div>
                  <div className="battlefield-dragon"><Image src="/ashen-dragon.png" alt="Vharos above the burning empire" fill preload sizes="(max-width: 760px) 45vw, 30vw" /></div>
                  <div className="battlefield-witch"><WitchPortrait className="battlefield-witch-art" /></div>
                  <div className="battlefield-abbess"><AbbessPortrait /></div>
                  <div className="battlefield-embers"><i /><i /><i /><i /><i /><i /><i /><i /></div>
                  <div className="battlefield-art-caption"><span>THE THRONE IS LOST</span><i /> <b>THE WAR IS NOT</b></div>
                </div>
              </main>
              <footer className="battlefield-bottom">
                <button type="button" className="hero-campaign-choice" onClick={() => startCampaign(false)}>
                  <span>⚔</span><div><b>PLAY AS THE HERO</b><i>DEFEND AURELION · FACE THE WITCH</i></div><strong>→</strong>
                </button>
                <button type="button" className="witch-campaign-choice" onClick={() => startCampaign(true)}>
                  <span>✦</span><div><b>PLAY AS THE ASHEN WITCH</b><i>HER ORIGIN · HER FINAL WISH</i></div><strong>→</strong>
                </button>
              </footer>
            </>}
          </section>
        </div>
      )}

      {choosingHero && (
        <div className="character-select-overlay">
          <section className="character-select" role="dialog" aria-modal="true" aria-label="Choose your hero">
            <header className="select-header">
              <button type="button" className="select-back" onClick={() => setChoosingHero(false)}>← MAIN MENU</button>
              <div><span className="select-chapter">I I</span><h2>{playingAsWitch ? "CHOOSE THE CHAMPION" : "CHARACTER SELECTION"}</h2><p>{playingAsWitch ? "PICK THE HERO WHO FACES THE WITCH" : "CHOOSE YOUR PATH"}</p></div>
              <button type="button" className="select-close" onClick={() => setChoosingHero(false)} aria-label="Close">×</button>
            </header>

            <div className={`select-stage ${selectedHero.colors}`}>
              <div className="stage-glow" />
              <div className="stage-rune">✦</div>
              <div className={`hero-portrait ${choosingRoster ? "roster-portrait" : ""} ${selectedHeroImage ? "uploaded-portrait" : ""}`}>
                {selectedHeroImage ? <UploadedHeroPortrait src={selectedHeroImage.src} name={selectedHeroImage.name} className="selection-image" /> : choosingAssassin ? <AssassinPortrait character={selectedAssassin} /> : choosingMage ? <ClassPortrait character={selectedMage} outfit={outfit} /> : choosingTank ? <ClassPortrait character={selectedTank} outfit={outfit} /> : selectedHero.id === "thief" ? <ThiefPortrait /> : <>
                  <div className="portrait-halo" />
                  <div className="portrait-cape" />
                  <div className="portrait-body"><i /><i /></div>
                  <div className="portrait-head"><i /><i /><b /></div>
                  <div className="portrait-weapon">{selectedHero.icon}</div>
                </>}
              </div>
              <div className="hero-image-tools">
                <label className="hero-image-upload">
                  <span>{selectedHeroImage ? `IMAGE: ${selectedHeroImage.name}` : `UPLOAD IMAGE FOR ${selectedDetails.name}`}</span>
                  <input type="file" accept="image/*" onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (file) loadHeroImage(file, selectedDetails.id);
                  }} />
                </label>
                <button type="button" onClick={() => setReferenceHeroImage(selectedDetails.id)}>USE PROVIDED PORTRAIT</button>
                {selectedHeroImage && <button type="button" onClick={() => clearHeroImage(selectedDetails.id)}>USE CLASS ART</button>}
                {heroImageError && <p role="alert">{heroImageError}</p>}
              </div>
              <span className="stage-label">{choosingRoster ? playingAsWitch ? `SELECT THE ${rosterTitle.slice(0, -1)}` : `CHOOSE YOUR ${rosterTitle.slice(0, -1)}` : playingAsWitch ? "CHOOSE YOUR OPPONENT'S CLASS" : "CHOOSE YOUR CLASS"}</span>
              <div className="select-details">
                <span className="detail-eyebrow">{selectedDetails.clan}</span>
                <h3>{selectedDetails.name}</h3>
                <p>{selectedDetails.title}</p>
                <div className="hero-stats">
                  <div><span>PHYSICAL</span><i><b style={{ width: `${selectedDetails.physical}%` }} /></i></div>
                  <div><span>STAMINA</span><i><b style={{ width: `${selectedDetails.stamina}%` }} /></i></div>
                  <div><span>MAGIC</span><i><b style={{ width: `${selectedDetails.magic}%` }} /></i></div>
                  <div><span>AGILITY</span><i><b style={{ width: `${selectedDetails.agility}%` }} /></i></div>
                </div>
                <div className="hero-ability"><span>{selectedHero.icon}</span><div><small>SIGNATURE ABILITY</small><strong>{selectedDetails.ability}</strong></div></div>
                {choosingRoster && <>
                  <div className="assassin-combat-stats"><span>SPEED <b>{selectedDetails.speed}</b></span><span>DAMAGE <b>{selectedDetails.damage}</b></span></div>
                  {(choosingMage || choosingTank) && <p className="character-ability-description">{selectedDetails.description}</p>}
                </>}
              </div>
              <div className={`hero-picker ${choosingRoster ? "assassin-picker roster-picker" : ""}`}>
                {choosingRoster ? <>
                  <div className="assassin-picker-heading">
                    <button type="button" onClick={() => { setChoosingAssassin(false); setChoosingMage(false); setChoosingTank(false); }}>← CLASSES</button>
                    <span>{playingAsWitch ? "SELECT THE CHAMPION" : choosingAssassin ? "SELECT YOUR SHADOW" : choosingMage ? "CHOOSE YOUR ARCANE PATH" : "CHOOSE YOUR GUARDIAN"}</span>
                    <i>6 UNIQUE {rosterTitle}</i>
                  </div>
                  <div className="assassin-options">
                    {choosingAssassin && assassins.map((character) => <button type="button" key={character.id} onClick={() => setSelectedAssassin(character)} className={`assassin-option ${selectedAssassin.id === character.id ? "chosen" : ""}`} aria-pressed={selectedAssassin.id === character.id}>
                      {customizedHeroImages[character.id] ? <UploadedHeroPortrait src={customizedHeroImages[character.id].src} name={customizedHeroImages[character.id].name} filter={customizedHeroImages[character.id].filter} /> : <AssassinPortrait character={character} />}<span className="assassin-option-copy"><small>{character.gender} · SPD {character.speed}</small><strong>{character.name}</strong><i>{character.ability}</i></span>
                    </button>)}
                    {choosingMage && mages.map((character) => <button type="button" key={character.id} onClick={() => setSelectedMage(character)} className={`assassin-option ${selectedMage.id === character.id ? "chosen" : ""}`} aria-pressed={selectedMage.id === character.id}>
                      {customizedHeroImages[character.id] ? <UploadedHeroPortrait src={customizedHeroImages[character.id].src} name={customizedHeroImages[character.id].name} filter={customizedHeroImages[character.id].filter} /> : <ClassPortrait character={character} outfit={outfit} />}<span className="assassin-option-copy"><small>{character.gender} · SPD {character.speed}</small><strong>{character.name}</strong><i>{character.ability}</i></span>
                    </button>)}
                    {choosingTank && tanks.map((character) => <button type="button" key={character.id} onClick={() => setSelectedTank(character)} className={`assassin-option ${selectedTank.id === character.id ? "chosen" : ""}`} aria-pressed={selectedTank.id === character.id}>
                      {customizedHeroImages[character.id] ? <UploadedHeroPortrait src={customizedHeroImages[character.id].src} name={customizedHeroImages[character.id].name} filter={customizedHeroImages[character.id].filter} /> : <ClassPortrait character={character} outfit={outfit} />}<span className="assassin-option-copy"><small>{character.gender} · SPD {character.speed}</small><strong>{character.name}</strong><i>{character.ability}</i></span>
                    </button>)}
                  </div>
                  {(choosingMage || choosingTank) && <div className="outfit-tools">
                    <span>WARDROBE</span>
                    {(["field", "battle", "ceremonial"] as const).map((style) => <button type="button" key={style} className={outfit === style ? "active" : ""} onClick={() => setOutfit(style)} aria-pressed={outfit === style}>
                      <i>{style === "field" ? "◇" : style === "battle" ? "⚒" : "✦"}</i>{style === "field" ? "FIELD" : style === "battle" ? "BATTLE" : "REGALIA"}
                    </button>)}
                    <small>{choosingMage ? "ROBES & MANTLES" : "ARMOR & CAPES"}</small>
                  </div>}
                </> : heroes.map((hero) => (
                  <button type="button" key={hero.id} onClick={() => chooseClass(hero)} className={`hero-option ${selectedHero.id === hero.id ? "chosen" : ""}`} aria-pressed={selectedHero.id === hero.id}>
                    <span className={`option-emblem ${hero.colors}`}>{hero.icon}</span><span><small>{hero.title}</small><strong>{hero.name}</strong></span>
                  </button>
                ))}
              </div>
            </div>

            <footer className="select-footer">
              <label className="hero-name-field"><span>{playingAsWitch ? "NAME YOUR WITCH" : "YOUR HERO NAME"}</span><input value={heroName} onChange={(event) => setHeroName(event.target.value)} maxLength={18} placeholder={playingAsWitch ? "Enter the Witch's name..." : "Enter your name..."} onKeyDown={(event) => { if (event.key === "Enter") confirmHero(); }} /></label>
              <span className="selection-hint">{heroName.trim() ? playingAsWitch ? "THE CHAMPION IS READY" : "READY TO ENTER THE ARENA" : playingAsWitch ? "NAME THE WITCH TO CONTINUE" : "NAME YOUR HERO TO CONTINUE"}</span>
              <button className="confirm-hero" type="button" onClick={confirmHero} disabled={!heroName.trim()}>{playingAsWitch ? "FACE THE CHAMPION" : "CONFIRM HERO"} <span>→</span></button>
            </footer>
          </section>
        </div>
      )}

    </main>
  );
}
