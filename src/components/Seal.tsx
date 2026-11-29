/** Con dấu triện đỏ dùng làm logo */
export function Seal({ size = 44, char = "夢" }: { size?: number; char?: string }) {
  return (
    <span
      aria-hidden
      className="inline-grid shrink-0 -rotate-3 place-items-center rounded-[3px] border-2 border-gold-light/80 bg-son-light font-serif font-bold text-paper-3 shadow-[inset_0_0_0_2px_rgba(107,15,19,0.6)]"
      style={{ width: size, height: size, fontSize: size * 0.58, lineHeight: 1 }}
    >
      {char}
    </span>
  );
}
