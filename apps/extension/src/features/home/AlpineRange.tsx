/** The far side of the valley behind the trail. The summit faces catch the light from the left. */
export const AlpineRange = () => (
  <div aria-hidden className="absolute inset-0">
    <div className="absolute top-[20%] left-[36%] aspect-square w-[9%] rounded-full bg-(--sun)" />
    <svg
      viewBox="0 0 720 180"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full"
      aria-hidden="true"
    >
      <path
        fill="var(--summits)"
        d="M0 56 56 27 82 44 100 41 146 65 189 58 211 67 237 52 256 53 297 74 342 49 356 52 395 32 420 43 463 27 476 29 507 7 543 29 554 29 584 45 603 40 640 63 686 24 720 41V180H0Z"
      />
      <path
        fill="var(--snow)"
        d="m0 56 56-29-9 12 8-4-2 8 13 1-3-6 19 6-26-17Zm145 10 44-8-16 8 6-5Zm155 8 42-25-4 8 18-5 39-20-16 14 15-5-8 10 22-12 12 4-25-11Zm98-15 65-32-11 11 16-6-14 14 53-39-20 26 16-12-4 10 14-12 15 11-5-9 31 8h-11L507 7l-31 22-13-2Zm248 0 40-35-10 17 9-6 5 6 4-7 26 7-34-17Z"
      />
      <path
        fill="var(--hill-far)"
        d="M0 32 29 43 39 41 67 55 76 54 106 67 148 72 184 85 234 76 269 87 327 68 351 71 395 56 420 61 461 48 494 54 562 31 582 42 615 47 648 72 720 30V180H0Z"
      />
      <path
        fill="var(--pines)"
        d="M0 63Q35 58 72 74T205 100L372 81Q430 54 486 62T575 65L671 71 720 54V180H0Z"
      />
      <g fill="var(--pines)">
        {[
          0, 12, 18, 27, 38, 43, 51, 65, 70, 79, 98, 388, 402, 414, 421, 432, 444, 451, 460, 469, 712, 720,
        ].map((x, index) => (
          <path
            key={x}
            transform={`translate(${x} ${x < 100 ? 68 + x / 6 : 68}) scale(${0.35 + ((index * 7) % 11) / 12})`}
            d="M0-28 4-16 2-17 6-8 3-9 8 1H-8L-3-9-6-8-2-17-4-16Z"
          />
        ))}
      </g>
    </svg>
  </div>
);
