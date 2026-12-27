import { Crescent, FourStar } from "@/app/_components/CelestialFrame";

/**
 * The back of a card from the "Хөзөр татах" deck: the site's crescent and
 * stars in gold line on plum. Fills whatever 3:4 box it is put in.
 */
export function CardBack({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 180 240"
      preserveAspectRatio="none"
      width="100%"
      height="100%"
      fill="none"
      stroke="currentColor"
      style={{ display: "block", color: "#e3bd72", background: "#3a1530" }}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="8" y="8" width="164" height="224" rx="10" strokeWidth="1.4" />
      <rect x="13" y="13" width="154" height="214" rx="7" strokeWidth="0.6" opacity="0.6" />

      {Array.from({ length: 24 }, (_, index) => {
        const long = index % 2 === 0;
        return (
          <line
            key={index}
            x1="90"
            y1={120 - 47}
            x2="90"
            y2={120 - (long ? 68 : 58)}
            strokeWidth={long ? 1.4 : 0.8}
            strokeLinecap="round"
            transform={`rotate(${index * 15} 90 120)`}
            opacity={long ? 0.95 : 0.6}
          />
        );
      })}
      <circle cx="90" cy="120" r="42" strokeWidth="1.2" />
      <circle cx="90" cy="120" r="38" strokeWidth="0.5" opacity="0.6" />
      <Crescent cx={86} cy={120} r={24} rotate={-20} opacity={1} />
      <FourStar cx={101} cy={118} r={9} opacity={1} />

      {[
        [34, 36, 9],
        [146, 36, 9],
        [34, 204, 9],
        [146, 204, 9],
      ].map(([x, y, r]) => (
        <FourStar key={`${x}-${y}`} cx={x} cy={y} r={r} opacity={0.9} />
      ))}
      {[60, 90, 120].map((x) => (
        <g key={x} fill="currentColor" stroke="none" opacity="0.8">
          <circle cx={x} cy={26} r={x === 90 ? 2.4 : 1.4} />
          <circle cx={x} cy={214} r={x === 90 ? 2.4 : 1.4} />
        </g>
      ))}
    </svg>
  );
}
