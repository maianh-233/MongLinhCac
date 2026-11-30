// Tranh SVG cho giao diện ngày lễ. Thuần SVG, không cần tải ảnh, dùng được ở server lẫn client.
import type { ArtKind, ParticleKind } from "@/lib/festivals";

/** Làm tròn tọa độ để server và trình duyệt ra cùng một số (tránh lỗi hydration) */
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Tọa độ ngôi sao 5 cánh tâm (0,0) */
function starPoints(r: number, inner = r * 0.4) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = ((-90 + i * 36) * Math.PI) / 180;
    const len = i % 2 === 0 ? r : inner;
    pts.push(`${(Math.cos(rad) * len).toFixed(2)},${(Math.sin(rad) * len).toFixed(2)}`);
  }
  return pts.join(" ");
}

// ───────────── Hoa mai vàng (miền Nam) ─────────────

function MaiFlower({ x, y, s = 1, rot = 0 }: { x: number; y: number; s?: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${rot})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-6.5" rx="4.6" ry="6.8" transform={`rotate(${a})`} fill="#f7c629" stroke="#d99a0f" strokeWidth="0.6" />
      ))}
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={`h${a}`} cx="0" cy="-7.5" rx="1.8" ry="3.4" transform={`rotate(${a})`} fill="#ffe27a" opacity="0.8" />
      ))}
      {[18, 54, 90, 126, 162, 198, 234, 270, 306, 342].map((a) => (
        <g key={`n${a}`} transform={`rotate(${a})`}>
          <line x1="0" y1="0" x2="0" y2="-4.6" stroke="#c76a0c" strokeWidth="0.5" />
          <circle cx="0" cy="-4.9" r="0.7" fill="#b3560a" />
        </g>
      ))}
      <circle r="2.1" fill="#e2861a" />
    </g>
  );
}

function MaiBud({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M0 0 q-2 -2 0 -6 q2 4 0 6z" fill="#6f8b3a" />
      <ellipse cx="0" cy="-6.5" rx="2.6" ry="3.4" fill="#f2b705" stroke="#c98f06" strokeWidth="0.5" />
    </g>
  );
}

function MaiArt() {
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <g fill="none" stroke="#4a2a18" strokeLinecap="round">
        <path d="M-4 106 C40 96 70 70 112 62 S180 40 236 18" strokeWidth="5" />
        <path d="M70 76 C78 92 96 100 118 104" strokeWidth="3" />
        <path d="M128 58 C134 40 150 30 164 26" strokeWidth="2.6" />
        <path d="M172 44 C186 56 200 62 222 64" strokeWidth="2.4" />
        <path d="M40 94 C44 80 54 72 62 66" strokeWidth="2.2" />
      </g>
      <MaiFlower x={30} y={96} s={1.1} rot={10} />
      <MaiFlower x={62} y={64} s={0.9} rot={30} />
      <MaiFlower x={96} y={72} s={1.25} />
      <MaiFlower x={118} y={102} s={0.95} rot={40} />
      <MaiFlower x={140} y={50} s={1.05} rot={20} />
      <MaiFlower x={166} y={24} s={0.85} rot={50} />
      <MaiFlower x={186} y={38} s={1.15} rot={12} />
      <MaiFlower x={222} y={64} s={0.9} rot={60} />
      <MaiFlower x={228} y={16} s={0.8} rot={5} />
      <MaiBud x={80} y={84} rot={-30} />
      <MaiBud x={152} y={30} rot={-20} />
      <MaiBud x={204} y={58} rot={35} />
      <MaiBud x={112} y={58} rot={-50} />
    </svg>
  );
}

// ───────────── Trăng vàng & mây (Trung Thu) ─────────────

function Cloud({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path
        d="M-34 10 q-12 0 -12 -9 q0 -10 12 -10 q3 -11 16 -11 q11 0 15 9 q4 -5 11 -5 q11 0 12 10 q11 1 11 9 q0 7 -9 7 z"
        fill="#fbf1d6"
        stroke="#c9a14a"
        strokeWidth="1.4"
      />
      <path d="M-22 4 q0 -7 7 -7 q6 0 6 5 q0 4 -4 4 q-3 0 -3 -2" fill="none" stroke="#c9a14a" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M6 5 q0 -6 6 -6 q5 0 5 4 q0 3 -3 3" fill="none" stroke="#c9a14a" strokeWidth="1.3" strokeLinecap="round" />
    </g>
  );
}

function Lantern({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <line x1="0" y1="-40" x2="0" y2="-14" stroke="#e9d29a" strokeWidth="1" />
      <rect x="-5" y="-16" width="10" height="4" fill="#c9a14a" />
      <ellipse cx="0" cy="0" rx="13" ry="12" fill="#d8352a" stroke="#8d1a12" strokeWidth="1" />
      <path d="M-13 0 h26 M-11 -6 h22 M-11 6 h22" stroke="#f0c75a" strokeWidth="0.9" opacity="0.8" />
      <ellipse cx="-4" cy="-3" rx="3" ry="5" fill="#ffd27a" opacity="0.35" />
      <rect x="-5" y="11" width="10" height="4" fill="#c9a14a" />
      <path d="M-3 15 v9 M0 15 v11 M3 15 v9" stroke="#f0c75a" strokeWidth="0.9" />
    </g>
  );
}

function TrangArt({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <defs>
        <radialGradient id={`${uid}-moon`} cx="40%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#fff6d2" />
          <stop offset="55%" stopColor="#f4cf63" />
          <stop offset="100%" stopColor="#d79f2f" />
        </radialGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="55%" stopColor="#ffe9a8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="140" cy="54" r="58" fill={`url(#${uid}-glow)`} />
      <circle cx="140" cy="54" r="38" fill={`url(#${uid}-moon)`} />
      <g fill="#c48a26" opacity="0.18">
        <circle cx="128" cy="44" r="7" />
        <circle cx="152" cy="64" r="9" />
        <circle cx="150" cy="38" r="4" />
      </g>
      <Cloud x={112} y={88} s={1.05} />
      <Cloud x={182} y={72} s={0.8} flip />
      <Cloud x={212} y={30} s={0.55} />
      <Lantern x={44} y={66} s={1.15} />
      <Lantern x={76} y={84} s={0.8} />
    </svg>
  );
}

// ───────────── Hoa sen (Vu Lan) ─────────────

function LotusPetal({ rot, len, fill }: { rot: number; len: number; fill: string }) {
  return (
    <path
      d={`M0 0 C ${-len * 0.28} ${-len * 0.3} ${-len * 0.2} ${-len * 0.8} 0 ${-len} C ${len * 0.2} ${-len * 0.8} ${len * 0.28} ${-len * 0.3} 0 0 Z`}
      transform={`rotate(${rot})`}
      fill={fill}
      stroke="#b84d6d"
      strokeWidth="0.8"
    />
  );
}

function Lotus({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <LotusPetal rot={-70} len={30} fill="#f3b3c4" />
      <LotusPetal rot={70} len={30} fill="#f3b3c4" />
      <LotusPetal rot={-40} len={38} fill="#f09ab2" />
      <LotusPetal rot={40} len={38} fill="#f09ab2" />
      <LotusPetal rot={-14} len={44} fill="#ec88a3" />
      <LotusPetal rot={14} len={44} fill="#ec88a3" />
      <LotusPetal rot={0} len={48} fill="#f6c3d1" />
    </g>
  );
}

function SenArt() {
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <ellipse cx="80" cy="108" rx="46" ry="10" fill="#4e7a4a" stroke="#2f5230" strokeWidth="1" />
      <ellipse cx="170" cy="110" rx="38" ry="8" fill="#5b8a52" stroke="#2f5230" strokeWidth="1" />
      <path d="M80 108 v-10 M170 110 v-30" stroke="#3e6b3a" strokeWidth="2.4" />
      <Lotus x={80} y={98} s={1.25} />
      <Lotus x={170} y={82} s={0.85} />
      <g transform="translate(210 98)">
        <path d="M0 0 C -8 -4 -8 -18 0 -22 C 8 -18 8 -4 0 0 Z" fill="#f3b3c4" stroke="#b84d6d" strokeWidth="0.8" />
      </g>
    </svg>
  );
}

// ───────────── Trái tim (Valentine) ─────────────

const HEART = "M0 10 C -14 0 -14 -12 -6 -12 C -2 -12 0 -8 0 -8 C 0 -8 2 -12 6 -12 C 14 -12 14 0 0 10 Z";

function TimArt() {
  const hearts: [number, number, number, string][] = [
    [120, 56, 2.6, "#e2405f"],
    [84, 74, 1.5, "#f07b93"],
    [158, 72, 1.7, "#f07b93"],
    [46, 92, 1, "#f6b0bf"],
    [196, 90, 1.1, "#f6b0bf"],
    [200, 30, 0.8, "#f6b0bf"],
    [36, 34, 0.7, "#f07b93"],
  ];
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <path d="M40 92 C 80 40 160 40 200 92" fill="none" stroke="#e9d29a" strokeWidth="1.2" strokeDasharray="3 4" />
      {hearts.map(([x, y, s, c]) => (
        <path key={`${x}-${y}`} d={HEART} transform={`translate(${x} ${y}) scale(${s})`} fill={c} stroke="#8d1a2e" strokeWidth={0.8 / s} />
      ))}
      <path d="M112 50 q4 -6 10 -4" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
    </svg>
  );
}

// ───────────── Cầu Ô Thước (Thất Tịch) ─────────────

function Magpie({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M-9 0 q4 -9 9 -2 q5 -9 11 -3 q-6 1 -9 6 q-5 3 -11 -1z" fill="#1e1410" />
      <path d="M-2 1 q3 2 6 0" fill="none" stroke="#fbf1d6" strokeWidth="1.2" />
      <path d="M-9 0 l-6 3" stroke="#1e1410" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  );
}

function ThatTichArt() {
  const birds = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return { x: r2(44 + t * 152), y: r2(92 - Math.sin(t * Math.PI) * 52), flip: i >= 4 };
  });
  const stars = [
    [30, 90], [64, 70], [98, 58], [140, 44], [176, 30], [214, 16], [110, 76], [180, 54], [52, 100], [160, 20],
  ];
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <path d="M-10 116 C 60 70 170 50 250 4" fill="none" stroke="#fbf1d6" strokeOpacity="0.18" strokeWidth="26" strokeLinecap="round" />
      {stars.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="#fbf1d6" opacity="0.85" />
      ))}
      {birds.map((b, i) => (
        <Magpie key={i} x={b.x} y={b.y} s={0.9} flip={b.flip} />
      ))}
      <polygon points={starPoints(7)} transform="translate(28 104)" fill="#ffe9a8" />
      <polygon points={starPoints(7)} transform="translate(212 104)" fill="#ffe9a8" />
    </svg>
  );
}

// ───────────── Bóng bay (Quốc tế Thiếu nhi) ─────────────

function Balloon({ x, y, c, s = 1 }: { x: number; y: number; c: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 18 q-4 22 6 46" fill="none" stroke="#e9d29a" strokeWidth="0.9" />
      <ellipse cx="0" cy="0" rx="14" ry="17" fill={c} stroke="#00000033" strokeWidth="1" />
      <path d="M-3 17 l3 4 l3 -4z" fill={c} />
      <ellipse cx="-5" cy="-6" rx="3.5" ry="6" fill="#fff" opacity="0.35" />
    </g>
  );
}

function BongBayArt() {
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <Balloon x={70} y={40} c="#f2b705" />
      <Balloon x={104} y={30} c="#e2405f" s={1.15} />
      <Balloon x={140} y={44} c="#4fa3d9" />
      <Balloon x={172} y={32} c="#5bb36a" s={0.95} />
      <Balloon x={38} y={58} c="#b67be0" s={0.8} />
      <Balloon x={204} y={56} c="#f39bb0" s={0.8} />
    </svg>
  );
}

// ───────────── Bí ngô & dơi (Halloween) ─────────────

function Bat({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      d="M0 0 q-4 -6 -8 -2 q-4 -5 -10 -1 q4 0 5 5 q3 -2 6 1 q2 -3 7 -3 q5 0 7 3 q3 -3 6 -1 q1 -5 5 -5 q-6 -4 -10 1 q-4 -4 -8 2z"
      transform={`translate(${x} ${y}) scale(${s})`}
      fill="#1e1410"
    />
  );
}

function Pumpkin({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-2 -22 q2 -8 8 -10" fill="none" stroke="#3e6b3a" strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="-14" cy="0" rx="14" ry="20" fill="#e07a1f" stroke="#a54d0c" strokeWidth="1" />
      <ellipse cx="14" cy="0" rx="14" ry="20" fill="#e07a1f" stroke="#a54d0c" strokeWidth="1" />
      <ellipse cx="0" cy="0" rx="15" ry="21" fill="#ee8a2a" stroke="#a54d0c" strokeWidth="1" />
      <path d="M-14 -6 l6 -5 l2 7z M14 -6 l-6 -5 l-2 7z" fill="#3a1d08" />
      <path d="M-14 6 q14 12 28 0 l-4 1 l-3 4 l-4 -3 l-4 3 l-4 -3 l-3 3z" fill="#3a1d08" />
    </g>
  );
}

function BiNgoArt() {
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <path d="M190 14 a22 22 0 1 0 18 34 a18 18 0 1 1 -18 -34z" fill="#f4cf63" />
      <Pumpkin x={92} y={92} s={1.1} />
      <Pumpkin x={146} y={100} s={0.75} />
      <Bat x={60} y={30} s={1.1} />
      <Bat x={132} y={22} s={0.8} />
      <Bat x={164} y={52} s={0.7} />
      <Bat x={36} y={70} s={0.6} />
    </svg>
  );
}

// ───────────── Hộp quà & thẻ sale (ngày đôi Shopee) ─────────────

function SaleArt() {
  const sparks = [
    [40, 30], [200, 96], [36, 98], [130, 18],
  ];
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <g transform="translate(70 40)">
        <rect x="0" y="22" width="64" height="52" fill="#f2b705" stroke="#8d6a22" strokeWidth="1.2" />
        <rect x="-4" y="10" width="72" height="14" fill="#f7c629" stroke="#8d6a22" strokeWidth="1.2" />
        <rect x="26" y="10" width="12" height="64" fill="#d8352a" />
        <path d="M32 10 q-22 -20 -24 -4 q0 8 24 4 q22 4 24 -4 q-2 -16 -24 4z" fill="#d8352a" stroke="#8d1a12" strokeWidth="1" />
      </g>
      <g transform="translate(150 30) rotate(12)">
        <path d="M0 0 h50 l12 16 l-12 16 h-50 z" fill="#fbf1d6" stroke="#c9a14a" strokeWidth="1.4" />
        <circle cx="52" cy="16" r="3" fill="#6b0f13" />
        <text x="24" y="22" textAnchor="middle" fontFamily="serif" fontWeight="700" fontSize="15" fill="#9b1c1c">
          SALE
        </text>
      </g>
      {sparks.map(([x, y]) => (
        <path key={`${x}-${y}`} d="M0 -7 Q1 -1 7 0 Q1 1 0 7 Q-1 1 -7 0 Q-1 -1 0 -7Z" transform={`translate(${x} ${y})`} fill="#f5c451" />
      ))}
    </svg>
  );
}

// ───────────── Hoa hồng (8/3, 20/10) ─────────────

function Rose({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="15" fill="#d9415f" stroke="#a3233f" strokeWidth="1" />
      <path d="M-10 4 q0 -14 12 -12 q10 2 8 11 q-2 8 -10 6 q-7 -2 -5 -8 q2 -5 6 -3" fill="none" stroke="#a3233f" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M-13 -6 q6 -9 16 -8" fill="none" stroke="#f08ca0" strokeWidth="1.2" opacity="0.8" />
    </g>
  );
}

function Leaf({ x, y, rot }: { x: number; y: number; rot: number }) {
  return (
    <path d="M0 0 C 6 -6 16 -6 22 0 C 16 6 6 6 0 0 Z" transform={`translate(${x} ${y}) rotate(${rot})`} fill="#5a8a4e" stroke="#2f5230" strokeWidth="0.8" />
  );
}

function HongArt() {
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <g stroke="#3e6b3a" strokeWidth="2.2" fill="none" strokeLinecap="round">
        <path d="M120 118 C 112 90 96 70 84 52" />
        <path d="M120 118 C 122 86 126 64 128 40" />
        <path d="M120 118 C 132 92 150 74 168 60" />
      </g>
      <Leaf x={100} y={84} rot={200} />
      <Leaf x={124} y={74} rot={-30} />
      <Leaf x={144} y={88} rot={-10} />
      <Rose x={84} y={48} s={1.05} />
      <Rose x={128} y={34} s={1.2} />
      <Rose x={170} y={56} s={0.95} />
      <path d="M104 104 q16 -8 32 0 l-6 10 h-20 z" fill="#f4ead6" stroke="#c9a14a" strokeWidth="1.2" />
    </svg>
  );
}

// ───────────── Cây thông (Giáng sinh) ─────────────

function ThongArt() {
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <rect x="114" y="98" width="12" height="16" fill="#6b3f24" />
      <polygon points="120,22 88,62 152,62" fill="#2f6b45" stroke="#1d4a2e" strokeWidth="1" />
      <polygon points="120,40 80,82 160,82" fill="#2f6b45" stroke="#1d4a2e" strokeWidth="1" />
      <polygon points="120,58 72,102 168,102" fill="#2f6b45" stroke="#1d4a2e" strokeWidth="1" />
      <path d="M96 60 q24 10 48 -2 M88 80 q32 12 64 -2 M80 100 q40 10 80 -2" fill="none" stroke="#e9d29a" strokeWidth="1.4" />
      {[
        [108, 52, "#d8352a"],
        [134, 72, "#f0c75a"],
        [100, 76, "#f0c75a"],
        [146, 94, "#d8352a"],
        [96, 96, "#d8352a"],
        [122, 90, "#f0c75a"],
      ].map(([x, y, c]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" fill={c as string} />
      ))}
      <polygon points={starPoints(9)} transform="translate(120 20)" fill="#ffd84d" stroke="#c9a14a" strokeWidth="0.8" />
      <g fill="#ffffff" opacity="0.9">
        <circle cx="40" cy="30" r="2.5" />
        <circle cx="200" cy="44" r="3" />
        <circle cx="60" cy="84" r="2" />
        <circle cx="190" cy="96" r="2.4" />
      </g>
    </svg>
  );
}

// ───────────── Pháo hoa (Tết Dương lịch) ─────────────

function Burst({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth="1.6" strokeLinecap="round">
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return (
          <g key={i}>
            <line x1={r2(Math.cos(a) * r * 0.35)} y1={r2(Math.sin(a) * r * 0.35)} x2={r2(Math.cos(a) * r)} y2={r2(Math.sin(a) * r)} />
            <circle cx={r2(Math.cos(a) * r * 1.12)} cy={r2(Math.sin(a) * r * 1.12)} r="1.4" fill={color} stroke="none" />
          </g>
        );
      })}
    </g>
  );
}

function PhaoHoaArt() {
  return (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden>
      <Burst x={70} y={50} r={30} color="#f5c451" />
      <Burst x={150} y={36} r={24} color="#f39bb0" />
      <Burst x={196} y={74} r={20} color="#fbf1d6" />
      <Burst x={112} y={88} r={16} color="#f5c451" />
      <path d="M70 118 q2 -30 0 -60 M150 118 q-3 -40 0 -76" fill="none" stroke="#e9d29a" strokeWidth="1" strokeDasharray="2 4" opacity="0.6" />
    </svg>
  );
}

const ARTS: Record<ArtKind, (p: { uid: string }) => React.ReactElement> = {
  mai: MaiArt,
  trang: TrangArt,
  sen: SenArt,
  hong: HongArt,
  tim: TimArt,
  thattich: ThatTichArt,
  bongbay: BongBayArt,
  bingo: BiNgoArt,
  sale: SaleArt,
  thong: ThongArt,
  phaohoa: PhaoHoaArt,
};

/** `uid`: tiền tố id riêng cho gradient, mỗi chỗ đặt tranh trên cùng một trang dùng một giá trị khác nhau */
export function FestivalArt({ kind, uid, className = "" }: { kind: ArtKind; uid: string; className?: string }) {
  const Art = ARTS[kind];
  return (
    <div className={className} aria-hidden>
      <Art uid={uid} />
    </div>
  );
}

// ───────────── Hình rơi ─────────────

const CONFETTI = ["#e2405f", "#f2b705", "#4fa3d9", "#5bb36a", "#b67be0", "#ef8a2a"];

/** `i`: thứ tự hạt, dùng để đổi màu (giấy màu, trái tim) */
export function ParticleShape({ kind, i = 0 }: { kind: ParticleKind; i?: number }) {
  switch (kind) {
    case "mai":
      return (
        <svg viewBox="-12 -12 24 24" className="h-full w-full">
          <MaiFlower x={0} y={0} s={0.95} />
        </svg>
      );
    case "sen":
      return (
        <svg viewBox="-10 -24 20 26" className="h-full w-full">
          <path d="M0 0 C -8 -6 -7 -18 0 -22 C 7 -18 8 -6 0 0 Z" fill="#f4b6c6" stroke="#c45c7b" strokeWidth="0.8" />
        </svg>
      );
    case "canhhong":
      return (
        <svg viewBox="-10 -10 20 20" className="h-full w-full">
          <path d="M-6 6 C -9 -2 -3 -9 6 -7 C 8 0 3 8 -6 6 Z" fill="#e2526e" stroke="#a3233f" strokeWidth="0.8" />
        </svg>
      );
    case "tim":
      return (
        <svg viewBox="-15 -14 30 26" className="h-full w-full">
          <path d={HEART} fill={i % 3 === 0 ? "#f07b93" : "#e2405f"} stroke="#8d1a2e" strokeWidth="1" />
        </svg>
      );
    case "sao":
      return (
        <svg viewBox="-11 -11 22 22" className="h-full w-full">
          <polygon points={starPoints(10)} fill="#f5c451" stroke="#b07d12" strokeWidth="0.8" />
        </svg>
      );
    case "tuyet":
      return (
        <svg viewBox="-10 -10 20 20" className="h-full w-full">
          <g stroke="#9fb3c8" strokeWidth="1.6" strokeLinecap="round">
            {[0, 60, 120].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <line x1="0" y1="-8" x2="0" y2="8" />
                <path d="M-2.5 -5.5 L0 -3.5 L2.5 -5.5 M-2.5 5.5 L0 3.5 L2.5 5.5" fill="none" />
              </g>
            ))}
          </g>
          <circle r="1.6" fill="#ffffff" />
        </svg>
      );
    case "kimtuyen":
      return (
        <svg viewBox="-10 -10 20 20" className="h-full w-full">
          <path d="M0 -9 Q1.2 -1.2 9 0 Q1.2 1.2 0 9 Q-1.2 1.2 -9 0 Q-1.2 -1.2 0 -9 Z" fill="#f0c040" stroke="#b07d12" strokeWidth="0.6" />
        </svg>
      );
    case "confetti":
      return (
        <svg viewBox="-6 -10 12 20" className="h-full w-full">
          <rect x="-4" y="-8" width="8" height="16" rx="1" fill={CONFETTI[i % CONFETTI.length]} />
        </svg>
      );
    case "doi":
      return (
        <svg viewBox="-20 -8 40 14" className="h-full w-full">
          <Bat x={0} y={0} s={1} />
        </svg>
      );
  }
}
