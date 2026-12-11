/**
 * The site's leaf, filled from className (fill-lime, fill-white…) with an ink
 * outline. Round joins and caps: with the default miter joins, the stem's cut
 * ends and the leaf's tip stick out as spikes that look jagged at large sizes.
 */
export function LeafMark({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`stroke-ink [stroke-width:1.2] [stroke-linecap:round] [stroke-linejoin:round] ${className}`}
    >
      <path d="M20.5 3.5C12 3.5 5 7.6 5 14.6c0 2 .7 3.6 1.7 4.8L4.3 21.8l1.4 1.4 2.4-2.4c1.2 1 2.8 1.7 4.8 1.7 7 0 11.1-7 11.1-15.5V3.5h-3.5zM12.9 20.5c-1.4 0-2.6-.4-3.4-1.1l7.2-7.2-1.4-1.4-7.2 7.2c-.7-.9-1.1-2-1.1-3.4 0-5.4 5.2-9 12.2-9.1-.1 7-3.7 15-6.3 15z" />
    </svg>
  );
}
