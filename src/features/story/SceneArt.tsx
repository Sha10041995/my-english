import type { Place, Who } from "@/content/story";

/* Original flat illustrations, drawn inline so they need no downloads and scale to any screen. */

function Person({ x, who }: { x: number; who: Who }) {
  const look = {
    aziz: { body: "#3f4ee0", hair: "#1b2236", skin: "#e9b58e" },
    woman: { body: "#c2410c", hair: "#3b1f12", skin: "#f0c3a0" },
    man: { body: "#1f8a5b", hair: "#d9d9d9", skin: "#d8a47f" },
    narrator: null,
    phone: null,
  }[who];
  if (!look) return null;
  return (
    <g transform={`translate(${x} 96)`}>
      <g className="pop-in">
      {who === "woman" && <ellipse cx="0" cy="8" rx="25" ry="30" fill={look.hair} />}
      <path d="M-30 104 Q-28 34 0 34 Q28 34 30 104 Z" fill={look.body} />
      <circle cx="0" cy="8" r="20" fill={look.skin} />
      <path d="M-20 6 Q-16 -18 0 -15 Q19 -17 20 6 Q8 -5 -20 6 Z" fill={look.hair} />
      <circle cx="-7" cy="9" r="2.4" fill="#1b2236" />
      <circle cx="7" cy="9" r="2.4" fill="#1b2236" />
      <path d="M-6 18 Q0 22 6 18" stroke="#1b2236" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      {who === "man" && <path d="M-11 20 Q0 40 11 20 Q0 26 -11 20 Z" fill={look.hair} />}
      </g>
    </g>
  );
}

const SKY: Record<Place, [string, string]> = {
  bus: ["#141b30", "#2d3a66"],
  room: ["#2a2140", "#4b3a6b"],
  door: ["#0d1226", "#27224a"],
  market: ["#7fc8f8", "#fde3a7"],
  station: ["#1f3350", "#54708f"],
  box: ["#3b2a14", "#a4702c"],
  train: ["#5b8bd0", "#f4c28a"],
  registan: ["#4a86c5", "#f6d9a0"],
  library: ["#2b1d14", "#5c4030"],
};

function Backdrop({ place }: { place: Place }) {
  switch (place) {
    case "bus":
      return (
        <g>
          {[24, 118, 212, 306].map((x) => (
            <g key={x}>
              <rect x={x} y="26" width="76" height="66" rx="10" fill="#0b1024" stroke="#8d97c9" strokeWidth="4" />
              <circle cx={x + 22} cy="50" r="3" fill="#ffd86b" />
              <circle cx={x + 55} cy="72" r="2" fill="#ffd86b" />
            </g>
          ))}
          <rect y="150" width="400" height="70" fill="#1c2340" />
          <rect x="150" y="142" width="100" height="44" rx="10" fill="#6a4fb0" />
          <g className="motion-safe:animate-pulse">
            <rect x="185" y="132" width="30" height="16" rx="4" fill="#111" />
            <rect x="189" y="135" width="22" height="10" rx="2" fill="#7ef0c9" />
          </g>
        </g>
      );
    case "market":
      return (
        <g>
          <circle cx="345" cy="38" r="22" fill="#ffd23f" />
          {[30, 160, 290].map((x, i) => (
            <g key={x}>
              <rect x={x} y="86" width="86" height="80" fill="#8b5a2b" />
              <path d={`M${x - 10} 88 L${x + 43} 50 L${x + 96} 88 Z`} fill={["#e4572e", "#2e86ab", "#f18f01"][i]} />
              {[14, 34, 54, 72].map((d) => (
                <circle key={d} cx={x + d} cy="124" r="9" fill={i === 1 ? "#ffd23f" : "#d7263d"} />
              ))}
            </g>
          ))}
          <rect y="164" width="400" height="56" fill="#d9b48f" />
        </g>
      );
    case "station":
      return (
        <g>
          <rect x="40" y="40" width="320" height="130" rx="8" fill="#33415f" />
          <circle cx="200" cy="66" r="18" fill="#fff" />
          <path d="M200 55 V66 L209 71" stroke="#1b2236" strokeWidth="3" fill="none" />
          {[70, 130, 250, 310].map((x) => (
            <rect key={x} x={x - 20} y="96" width="40" height="74" rx="20" fill="#121a30" />
          ))}
          <rect y="170" width="400" height="50" fill="#263048" />
        </g>
      );
    case "box":
      return (
        <g>
          <circle cx="200" cy="96" r="90" fill="#ffd86b" opacity="0.25" className="motion-safe:animate-pulse" />
          <rect x="140" y="130" width="120" height="60" rx="6" fill="#6b3f17" />
          <path d="M140 130 L158 100 H242 L260 130 Z" fill="#8a5420" />
          <rect x="175" y="86" width="50" height="38" rx="3" fill="#fff8e7" transform="rotate(-8 200 105)" />
        </g>
      );
    case "door":
      return (
        <g>
          <circle cx="330" cy="40" r="18" fill="#e8ecff" />
          <rect x="70" y="40" width="260" height="140" fill="#2f2a55" />
          <rect x="165" y="70" width="70" height="110" rx="4" fill="#5a3b2a" />
          <circle cx="222" cy="128" r="5" fill="#ffd86b" />
          <rect x="95" y="80" width="42" height="36" fill="#ffd86b" opacity="0.8" />
          <rect y="180" width="400" height="40" fill="#15132b" />
        </g>
      );
    case "train":
      return (
        <g>
          <path d="M0 150 Q100 105 200 145 T400 130 V220 H0 Z" fill="#b98a55" />
          <rect x="30" y="40" width="340" height="120" rx="26" fill="#2f4a6d" />
          {[56, 134, 212, 290].map((x) => (
            <rect key={x} x={x} y="62" width="56" height="48" rx="8" fill="#cfeaff" />
          ))}
          <rect x="30" y="128" width="340" height="10" fill="#f2a93b" />
          {[90, 310].map((x) => (
            <circle key={x} cx={x} cy="166" r="14" fill="#141b30" />
          ))}
          <rect y="180" width="400" height="40" fill="#5a4630" />
        </g>
      );
    case "registan":
      return (
        <g>
          <circle cx="345" cy="34" r="20" fill="#ffe08a" />
          <rect x="100" y="80" width="200" height="100" fill="#d9a96a" />
          <path d="M165 180 V122 Q200 88 235 122 V180 Z" fill="#1f5f99" />
          <path d="M150 80 Q200 18 250 80 Z" fill="#1fa3a8" />
          {[70, 310].map((x) => (
            <g key={x}>
              <rect x={x} y="56" width="20" height="124" fill="#c9965a" />
              <path d={`M${x - 3} 56 Q${x + 10} 30 ${x + 23} 56 Z`} fill="#1fa3a8" />
            </g>
          ))}
          <rect x="100" y="92" width="200" height="8" fill="#1f5f99" />
          <rect y="180" width="400" height="40" fill="#e6c695" />
        </g>
      );
    case "library":
      return (
        <g>
          {[40, 90, 140].map((y) => (
            <g key={y}>
              {Array.from({ length: 20 }, (_, i) => (
                <rect key={i} x={24 + i * 18} y={y - 30 + (i % 3) * 3} width="13" height={34 - (i % 3) * 3} fill={["#a63d40", "#3f7d5a", "#c7903b", "#3f5f8a"][(i + y) % 4]} />
              ))}
              <rect x="16" y={y + 4} width="368" height="7" fill="#8a5a33" />
            </g>
          ))}
          <rect y="170" width="400" height="50" fill="#2a1c12" />
        </g>
      );
    default:
      return (
        <g>
          <rect x="250" y="34" width="100" height="72" rx="8" fill="#101733" stroke="#b7a8e0" strokeWidth="4" />
          <circle cx="322" cy="56" r="10" fill="#e8ecff" />
          <path d="M60 60 L96 40 L132 60 Z" fill="#ffd86b" />
          <rect x="94" y="60" width="4" height="100" fill="#ffd86b" />
          <rect y="160" width="400" height="60" fill="#241b36" />
        </g>
      );
  }
}

export function SceneArt({ place, speaker, label }: { place: Place; speaker: Who; label: string }) {
  const [top, bottom] = SKY[place];
  const other = speaker === "woman" || speaker === "man" ? speaker : null;
  return (
    <svg viewBox="0 0 400 220" role="img" aria-label={label} className="block w-full">
      <defs>
        <linearGradient id={`sky-${place}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill={`url(#sky-${place})`} />
      <Backdrop place={place} />
      <Person x={70} who="aziz" />
      {other && <Person key={other} x={330} who={other} />}
      {speaker === "phone" && (
        <g transform="translate(300 70)">
          <g className="pop-in">
          <rect x="-28" y="-40" width="56" height="96" rx="10" fill="#0b0f1e" stroke="#7ef0c9" strokeWidth="3" />
          <rect x="-19" y="-24" width="38" height="12" rx="6" fill="#7ef0c9" />
          <rect x="-19" y="-6" width="28" height="12" rx="6" fill="#3a4470" />
          </g>
        </g>
      )}
    </svg>
  );
}
