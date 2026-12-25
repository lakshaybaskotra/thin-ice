import type { Level } from '@/lib/verdict';

/** Justice Brrr, a penguin who has seen every scam and enjoyed none of them. */
export function Judge({ mood = 'caution' }: { mood?: Level }) {
  const brow = { danger: ['M92 98 L122 110', 'M178 98 L148 110'], caution: ['M92 104 L122 106', 'M178 88 L148 98'], clear: ['M94 98 Q108 90 122 97', 'M176 98 Q162 90 148 97'] }[mood];
  return (
    <svg className={`judge ${mood}`} viewBox="0 0 300 250" role="img" aria-label="Justice Brrr, a penguin judge in a white wig">
      <path d="M56 250 C50 150 74 62 135 62 C196 62 220 150 214 250Z" fill="#2f6473" />
      <path d="M88 118 C92 84 178 84 182 118 L182 140 L88 140Z" fill="#0b2a33" />
      <path d="M84 250 C80 176 96 116 135 116 C174 116 190 176 186 250Z" fill="#f6f9f9" />
      <path d="M94 116 C94 84 112 80 135 92 C158 80 176 84 176 116 C176 142 158 150 135 150 C112 150 94 142 94 116Z" fill="#f6f9f9" />
      {/* wig */}
      <path d="M70 118 C54 44 96 22 135 22 C174 22 216 44 200 118 C190 122 186 108 184 96 C180 70 158 62 135 62 C112 62 90 70 86 96 C84 108 80 122 70 118Z" fill="#dfe6e8" />
      <g fill="#c3d0d4"><rect x="58" y="96" width="30" height="20" rx="10" /><rect x="55" y="120" width="32" height="20" rx="10" /><rect x="58" y="144" width="30" height="20" rx="10" />
        <rect x="182" y="96" width="30" height="20" rx="10" /><rect x="183" y="120" width="32" height="20" rx="10" /><rect x="182" y="144" width="30" height="20" rx="10" /></g>
      <path d="M100 36 Q135 24 170 36 M88 56 Q135 38 182 56" stroke="#c3d0d4" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="113" cy="118" r="6.5" fill="#0b2a33" /><circle cx="157" cy="118" r="6.5" fill="#0b2a33" />
      {brow.map((d) => <path key={d} d={d} stroke="#0b2a33" strokeWidth="6" strokeLinecap="round" fill="none" />)}
      <path d="M118 128 Q135 120 152 128 L135 146Z" fill="#ffc425" />
      <path d={mood === 'clear' ? 'M122 130 Q135 140 148 130' : 'M121 133 Q135 127 149 133'} stroke="#0b2a33" strokeWidth="2.5" fill="none" />
      <path d="M112 158 L135 168 L158 158 L152 186 L135 176 L118 186Z" fill="#dfe6e8" />
      {/* the wing and gavel swing together */}
      <g className="gavel">
        <path d="M196 158 C222 150 236 168 246 190 C234 200 214 200 200 196Z" fill="#2f6473" />
        <path d="M236 192 L262 120" stroke="#8a5a34" strokeWidth="10" strokeLinecap="round" />
        <rect x="232" y="92" width="62" height="34" rx="6" transform="rotate(20 263 109)" fill="#a86f42" /><path d="M243 86 l-11 31 M294 104 l-11 31" stroke="#8a5a34" strokeWidth="7" />
      </g>
    </svg>
  );
}
