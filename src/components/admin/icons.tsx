/** One set of line icons, drawn on a 24 grid. */

const PATHS = {
  today: "M4 11.5 12 5l8 6.5M6 10v9h12v-9M10 19v-5h4v5",
  sell: "M5 4h14v16l-3.5-2-3.5 2-3.5-2L5 20V4ZM8.5 9h7M8.5 13h7",
  stock: "M4 8l8-4 8 4-8 4-8-4ZM4 8v8l8 4 8-4V8M12 12v8",
  orders: "M7 4h10v16H7zM10 4V3h4v1M10 10h4M10 14h4",
  customers: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c.4-3.6 2.7-5.5 6-5.5s5.600 1.900 6 5.500M16 5a3 3 0 0 1 0 6M17.500 14.800c2 .7 3.200 2.400 3.500 5.200",
  warranties: "M12 3l7 3v5.500c0 4.300-2.800 7.500-7 9.500-4.200-2-7-5.200-7-9.500V6l7-3ZM9 12l2.200 2.200L15.200 10",
  money: "M4 7h16v11H4zM4 7l2-3h12l2 3M12 15.200a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400ZM9 19.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400",
  history: "M4.5 12a7.5 7.500 0 1 1 2.300 5.400M4.500 12l-2-2M4.500 12l2.200-2M12 8v4.500l3 1.800",
  more: "M5 7h14M5 12h14M5 17h14",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16.200 16.200 20 20",
  scan: "M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3M8 8.500v7M11 8.500v7M13.500 8.500v7M16 8.500v7",
  close: "M6 6l12 12M18 6 6 18",
  back: "M14.500 5.500 8 12l6.500 6.500",
  next: "M9.500 5.500 16 12l-6.500 6.500",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  check: "M5 12.500 10 17.500 19.500 7",
  camera: "M4 8h3l1.500-2.500h7L17 8h3v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7",
  whatsapp: "M4 20l1.200-3.800A8 8 0 1 1 8 19l-4 1ZM9 8.500c.2 3.300 2.800 6 6.200 6.400l1-1.700-2-1.200-1 .8c-1-.4-1.800-1.200-2.200-2.200l.9-.9-1-2L9 8.500Z",
  print: "M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z",
  warn: "M12 4 2.800 20h18.400L12 4ZM12 10v4.500M12 17.200v.1",
  bin: "M5 7h14M9 7V4.500h6V7M7 7l1 13h8l1-13",
  edit: "M5 19l1-4L16.500 4.500l3 3L9 18l-4 1ZM14 7l3 3",
  truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  down: "M12 4v11M7 10.500l5 5 5-5M5 20h14",
  car: "M4 15v-3l2-5h12l2 5v5h-3v-2H7v2H4v-2ZM4 12h16",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d={PATHS[name]} />
    </svg>
  );
}
