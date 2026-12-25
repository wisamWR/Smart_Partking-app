type Facing = 'right' | 'left' | 'down' | 'up';

const TURN: Record<Facing, string | undefined> = {
  right: undefined,
  left: 'translate(66 0) scale(-1 1)',
  down: 'translate(30 0) rotate(90)',
  up: 'translate(0 66) rotate(-90)',
};

/** A car from above. Its body takes the text colour, its windows the colour of the ground. */
export default function CarTop({
  facing, ground, className,
}: { facing: Facing; ground: string; className: string }) {
  const lying = facing === 'right' || facing === 'left';
  return (
    <svg viewBox={lying ? '0 0 66 30' : '0 0 30 66'} aria-hidden="true" className={`block shrink-0 ${className}`}>
      <g transform={TURN[facing]}>
        <g fill="currentColor">
          <path d="M20 1.2h7l1 2.3h-9zM20 28.8h7l1-2.3h-9z" />
          <path d="M10 3.2h40c8.5 0 14 3.6 14 11.8s-5.5 11.8-14 11.8H10C4.8 26.8 2 23.6 2 15S4.8 3.2 10 3.2Z" />
        </g>
        <g fill={ground}>
          <path d="M43.5 6.4c3.7 2.3 5.3 5 5.3 8.6s-1.6 6.3-5.3 8.6l-6-2.3V8.7z" />
          <path d="M14.2 7.2l4.3 1.7v12.2l-4.3 1.7c-1.7-2.1-2.5-4.6-2.5-7.8s.8-5.7 2.5-7.8z" />
          <path d="M20.8 6h13.7l1.3 1.5H21.6zM20.8 24h13.7l1.3-1.5H21.6z" />
        </g>
      </g>
    </svg>
  );
}
