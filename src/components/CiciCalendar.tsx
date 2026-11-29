/**
 * Cici, the HamApps mascot (the box-cat from the HamApps logo), happy and holding a calendar page. Drawn in the
 * logo's style and pose (see cici-art-guide.txt in the HamApps folder): solid cream body, thick navy outline,
 * gold lid, mirrored to face right toward the calendar, on a soft green disc (the Scheduler's green). Used in
 * the "Add to Google Calendar" popup. The disc stays light in dark mode so the navy lines stay visible.
 */
export default function CiciCalendar({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-70 -150 1300 1300" aria-hidden className={className}>
      <defs>
        <radialGradient id="cici-cal-bg" cx="50%" cy="40%" r="75%">
          <stop offset="0" stopColor="#eef8e6" />
          <stop offset="1" stopColor="#b4dba3" />
        </radialGradient>
      </defs>
      <circle cx="580" cy="500" r="650" fill="url(#cici-cal-bg)" />
      {/* The calendar page, behind Cici's paw: two class blocks and a check mark. */}
      <g transform="translate(35 10) rotate(9 975 560)" stroke="#0f366f" strokeWidth={30} strokeLinejoin="round" strokeLinecap="round">
        <rect x="790" y="350" width="380" height="420" rx="44" fill="#ffffff" />
        <path d="M790 470 V394 A44 44 0 0 1 834 350 H1126 A44 44 0 0 1 1170 394 V470 Z" fill="#7fc46e" />
        <path d="M880 310 V395 M1080 310 V395" strokeWidth={34} />
        <rect x="975" y="500" width="150" height="64" rx="16" fill="#9ccbf0" strokeWidth={22} />
        <rect x="975" y="592" width="150" height="64" rx="16" fill="#f7c4a5" strokeWidth={22} />
        <path d="M1000 708 L1036 738 L1098 680" fill="none" />
      </g>
      {/* Cici, mirrored to face right. */}
      <g transform="translate(997 0) scale(-1 1)">
        <g transform="rotate(-6 500 420)">
          <path fill="#f8f4ee" d="M285 32 L432 102 L675 15 L972 165 L972 580 L605 715 L333 557 L334 178 Z" />
          <path fill="#e3c06f" d="M432 102 L675 15 L972 165 L818 226 Z" />
          <g fill="none" stroke="#0f366f" strokeWidth={38} strokeLinecap="round" strokeLinejoin="round">
            <path d="M334 178 L285 32 Q392 28 432 102" />
            <path d="M334 178 L331 552 L125 625" />
            <path d="M432 102 L675 15 L972 165 L972 580 L385 822" />
            <path d="M334 552 L608 700" />
            <path d="M820 248 L958 200" />
            <path d="M125 625 C125 560 105 500 70 497 C35 495 22 545 25 575 C28 605 40 630 58 645" />
            <path d="M385 822 C385 760 365 702 330 700 C290 700 275 745 278 770 C282 800 300 820 318 832" />
            <path d="M578 263 C650 195 740 150 808 138" />
            {/* Happy closed eyes. */}
            <path d="M388 438 Q412 392 438 442" />
            <path d="M515 498 Q566 410 620 502" />
          </g>
          <path fill="#0f366f" d="M786 140 L827 136 L816 232 L838 268 L840 365 L778 383 L773 285 Z" />
          <path fill="#0f366f" d="M786 507 L838 492 L845 610 L800 628 L790 620 Z" />
          <ellipse cx="402" cy="495" rx="30" ry="16" fill="#f29bb0" transform="rotate(14 402 495)" />
          <ellipse cx="600" cy="565" rx="38" ry="19" fill="#f29bb0" transform="rotate(14 600 565)" />
        </g>
      </g>
    </svg>
  )
}
