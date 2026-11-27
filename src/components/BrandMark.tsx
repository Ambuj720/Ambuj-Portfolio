interface BrandMarkProps {
  name?: string;
}

export function BrandMark({ name = 'Ambuj Srivastava' }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="8"
          fill="#13131A"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.2"
        />
        <path
          d="M11 25L15.6 11H18L22.6 25M13.2 20.5H20.4"
          stroke="#F8FAFC"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25.8 14.3C25.2 13.4 24.1 13 23 13.3C21.8 13.6 21.3 14.8 22 15.8C22.7 16.8 25.4 17.3 26.2 18.8C27 20.2 26.2 22.3 24.4 22.8C23.1 23.1 21.8 22.7 21.1 21.8"
          stroke="#8B5CF6"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-display text-[17px] font-semibold tracking-tight text-white">
        {name}
      </span>
    </span>
  );
}
