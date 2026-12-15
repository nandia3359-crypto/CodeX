"use client";

import { useState } from "react";

const menuItems = [
  { label: "NEW BATTLE", icon: "♢", action: "battle" },
  { label: "CONTINUE", icon: "♧", action: "continue" },
  { label: "SERVERS", icon: "▥", action: "servers" },
  { label: "QUESTS", icon: "⚙", action: "quests" },
  { label: "LEADERBOARD", icon: "▦", action: "rank" },
  { label: "COLLECTION", icon: "▣", action: "collection" },
  { label: "EXIT", icon: "↥", action: "exit" },
];

const inventory = [
  { icon: "◆", count: 10, name: "Crystal" },
  { icon: "♜", count: 5, name: "Sword" },
  { icon: "✥", count: 3, name: "Relic" },
  { icon: "●", count: 2, name: "Orb" },
  { icon: "♢", count: 1, name: "Gem" },
];

const challenges = [
  { id: 1, title: "Хоёр тооны нийлбэр", tag: "Bronzewood Trial", xp: 120, lang: "JavaScript", text: "array дахь хоёр тооны нийлбэр target-тэй тэнцүү байвал index-ийг буцаа." },
  { id: 2, title: "Палиндром шалгах", tag: "Moonlit Trial", xp: 80, lang: "Python", text: "Өгөгдсөн string урдуур болон хойлууургаас уншиж адилхан эсэхийг шалга." },
  { id: 3, title: "Binary Search Tree", tag: "Ancient Trial", xp: 180, lang: "C++", text: "BST-д элемент нэмэх болон хайх функцээ бич." },
];

export default function Home() {
  const [activeMenu, setActiveMenu] = useState("battle");
  const [challenge, setChallenge] = useState<(typeof challenges)[number] | null>(null);
  const [code, setCode] = useState("function solution(nums, target) {\n  // Your spell begins here\n  return [];\n}");
  const [result, setResult] = useState("");
  const [progress, setProgress] = useState(42);
  const [enemyProgress, setEnemyProgress] = useState(68);
  const [critical, setCritical] = useState(false);

  function openChallenge(item = challenges[0]) {
    setChallenge(item);
    setResult("");
    setCritical(false);
    setProgress(42);
    setEnemyProgress(68);
  }

  function castSpell() {
    if (!code.trim()) {
      setResult("Spell is empty.");
      return;
    }
    setProgress(100);
    setEnemyProgress(8);
    setCritical(true);
    setResult("✅ 8 / 8 tests passed\nThe enemy was defeated.");
  }

  function handleMenu(action: string) {
    setActiveMenu(action);
    if (action === "battle" || action === "continue") openChallenge();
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
          {menuItems.map((item, index) => (
            <button
              className={`fantasy-menu-item ${activeMenu === item.action ? "active" : ""}`}
              key={item.label}
              onClick={() => handleMenu(item.action)}
              type="button"
            >
              <span className="menu-glyph">{item.icon}</span>
              <span>{item.label}</span>
              {index === 0 && <i className="new-badge">NEW</i>}
            </button>
          ))}
        </nav>

        <button className="save-slot" type="button">
          <span className="save-glyph">♞</span>
          <span><small>EMISSARY 01</small><strong>NANDIN</strong></span>
          <em>LV.12</em>
        </button>
      </aside>

      <aside className="wanderer-card">
        <div className="wanderer-icon">♧</div>
        <div><strong>WANDERER</strong><small>BEGINNER'S PATH</small><span><b /> <i>0 / 100</i></span></div>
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
            <button type="button" className="inventory-slot" title={item.name} key={item.name}>
              <span>{item.icon}</span><b>{item.count}</b>
            </button>
          ))}
        </div>
        <button className="open-inventory" type="button" onClick={() => setActiveMenu("collection")}>⚙ Open inventory</button>
      </section>

      <footer className="fantasy-footer"><span>Ver. 1.0.0</span><span>EN</span></footer>

      {challenge && (
        <div className="battle-overlay">
          <section className="battle-window" role="dialog" aria-modal="true" aria-label={challenge.title}>
            <header className="battle-header">
              <div><small>{challenge.lang} • {challenge.tag}</small><h2>{challenge.title}</h2></div>
              <button type="button" onClick={() => setChallenge(null)} aria-label="Close">×</button>
            </header>

            <div className={`fantasy-arena ${critical ? "critical" : ""}`}>
              <div className="arena-mist mist-one" /><div className="arena-mist mist-two" />
              <div className="arena-health left-health"><span>LABUBU-X</span><div><i style={{ width: `${progress}%` }} /></div></div>
              <div className="arena-health right-health"><span>TUNG TUNG SAHUR</span><div><i style={{ width: `${enemyProgress}%` }} /></div></div>
              <div className="arena-rune">✦</div>
              <div className="fantasy-fighter player-fighter" aria-label="Labubu-style moon guardian">
                <svg viewBox="0 0 260 290" role="img">
                  <defs>
                    <radialGradient id="labubuFur" cx="38%" cy="24%" r="78%"><stop offset="0" stopColor="#dec5ef"/><stop offset=".55" stopColor="#9d84cb"/><stop offset="1" stopColor="#594875"/></radialGradient>
                    <linearGradient id="labubuCape" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#77c4c5"/><stop offset="1" stopColor="#31596a"/></linearGradient>
                    <filter id="labubuShadow"><feDropShadow dx="0" dy="12" stdDeviation="8" floodColor="#091526" floodOpacity=".65"/></filter>
                  </defs>
                  <ellipse cx="128" cy="266" rx="74" ry="14" fill="#07131b" opacity=".72"/>
                  <g filter="url(#labubuShadow)">
                    <path d="M62 112 C48 78 43 38 57 22 C68 10 82 18 88 42 C94 63 91 91 104 112Z" fill="url(#labubuFur)" stroke="#403655" strokeWidth="6"/>
                    <path d="M192 112 C206 78 211 38 197 22 C186 10 172 18 166 42 C160 63 163 91 150 112Z" fill="url(#labubuFur)" stroke="#403655" strokeWidth="6"/>
                    <path d="M55 157 C55 118 82 94 127 94 C173 94 201 119 201 158 L193 224 C168 248 89 248 63 223Z" fill="url(#labubuCape)" stroke="#263a4d" strokeWidth="7"/>
                    <ellipse cx="127" cy="118" rx="72" ry="82" fill="url(#labubuFur)" stroke="#403655" strokeWidth="7"/>
                    <ellipse cx="100" cy="112" rx="10" ry="14" fill="#211a33"/><ellipse cx="154" cy="112" rx="10" ry="14" fill="#211a33"/>
                    <circle cx="96" cy="107" r="3" fill="#f4eaff"/><circle cx="150" cy="107" r="3" fill="#f4eaff"/>
                    <path d="M110 139 Q127 153 144 139" fill="none" stroke="#3e304d" strokeWidth="7" strokeLinecap="round"/>
                    <path d="M64 161 Q127 184 191 161 L178 216 Q127 239 77 216Z" fill="#92c1b7" opacity=".72"/>
                    <path d="M77 213 L58 251 Q82 269 112 241Z" fill="#7d699f" stroke="#403655" strokeWidth="7"/><path d="M178 213 L197 251 Q173 269 143 241Z" fill="#7d699f" stroke="#403655" strokeWidth="7"/>
                    <path d="M187 164 Q214 178 228 207" fill="none" stroke="#3a5d68" strokeWidth="16" strokeLinecap="round"/>
                    <circle cx="239" cy="220" r="24" fill="#91d4d3" stroke="#d8ffff" strokeWidth="5"/><path d="M239 205 L245 216 L257 220 L245 226 L239 238 L233 226 L221 220 L233 216Z" fill="#efffff" opacity=".9"/>
                  </g>
                </svg>
              </div>
              <div className="fantasy-fighter enemy-fighter" aria-label="Tung Tung Sahur guardian">
                <svg viewBox="0 0 260 290" role="img">
                  <defs>
                    <linearGradient id="woodMain" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#c48a50"/><stop offset=".5" stopColor="#8b5938"/><stop offset="1" stopColor="#4d3327"/></linearGradient>
                    <linearGradient id="woodLight" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#dcad70"/><stop offset="1" stopColor="#7d4d31"/></linearGradient>
                  </defs>
                  <ellipse cx="130" cy="266" rx="82" ry="14" fill="#07131b" opacity=".72"/>
                  <g>
                    <path d="M69 144 Q71 110 99 91 L155 91 Q185 112 188 145 L182 231 Q130 255 76 231Z" fill="url(#woodMain)" stroke="#3b291f" strokeWidth="8"/>
                    <path d="M96 93 L82 49 Q96 30 130 35 Q164 30 178 49 L164 93Z" fill="url(#woodLight)" stroke="#3b291f" strokeWidth="8"/>
                    <path d="M82 49 Q64 24 43 24" fill="none" stroke="#4b3527" strokeWidth="12" strokeLinecap="round"/><path d="M178 49 Q196 24 217 24" fill="none" stroke="#4b3527" strokeWidth="12" strokeLinecap="round"/>
                    <ellipse cx="130" cy="91" rx="69" ry="60" fill="url(#woodLight)" stroke="#3b291f" strokeWidth="8"/>
                    <path d="M79 77 Q130 52 181 77 L174 106 Q130 125 86 106Z" fill="#553925" opacity=".95"/>
                    <ellipse cx="106" cy="89" rx="10" ry="14" fill="#ffe49a"/><ellipse cx="154" cy="89" rx="10" ry="14" fill="#ffe49a"/>
                    <circle cx="106" cy="91" r="4" fill="#24170f"/><circle cx="154" cy="91" r="4" fill="#24170f"/>
                    <path d="M111 119 Q130 129 149 119" fill="none" stroke="#4a3022" strokeWidth="7" strokeLinecap="round"/>
                    <path d="M90 145 L170 145 L162 226 L98 226Z" fill="#6d4630" opacity=".52"/>
                    <path d="M83 220 L61 258 Q84 271 109 242Z" fill="#795137" stroke="#3b291f" strokeWidth="8"/><path d="M177 220 L199 258 Q176 271 151 242Z" fill="#795137" stroke="#3b291f" strokeWidth="8"/>
                    <g transform="rotate(-20 202 176)"><rect x="190" y="124" width="25" height="112" rx="9" fill="#c59a62" stroke="#4a3324" strokeWidth="7"/><ellipse cx="202" cy="124" rx="22" ry="15" fill="#e1b778" stroke="#4a3324" strokeWidth="7"/><path d="M194 144 L210 144 M192 164 L212 164 M194 184 L210 184" stroke="#70462d" strokeWidth="4"/></g>
                  </g>
                </svg>
              </div>
              {critical && <><div className="spell-wave" /><div className="spell-burst"><i /><i /><i /><i /><i /><i /></div><strong className="critical-label">QUEST COMPLETE</strong></>}
            </div>

            <div className="battle-body">
              <aside className="quest-scroll"><h3>Trial objective</h3><p>{challenge.text}</p><div>+{challenge.xp} XP</div></aside>
              <div className="spell-editor">
                <div className="editor-tab"><span>solution.js</span><i /></div>
                <textarea value={code} onChange={(event) => setCode(event.target.value)} spellCheck={false} aria-label="Code editor" />
                <footer><button type="button" onClick={() => setResult("Tests: syntax OK")}>TEST SPELL</button><button type="button" className="cast-button" onClick={castSpell}>CAST CODE</button></footer>
              </div>
            </div>
            {result && <pre className="battle-result">{result}</pre>}
          </section>
        </div>
      )}
    </main>
  );
}
