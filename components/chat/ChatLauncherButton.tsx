"use client";

const LAUNCHER_BG = "#005c42";
const LAUNCHER_ACCENT = "#3dfc8a";

export function ChatLauncherButton({
  isOpen,
  openLabel,
  closeLabel,
  onClick,
}: {
  isOpen: boolean;
  openLabel: string;
  closeLabel: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex h-[3.75rem] w-[3.75rem] shrink-0 items-center justify-center border-0 bg-transparent p-0 shadow-none transition hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3dfc8a] focus-visible:ring-offset-0 active:scale-100"
      aria-label={isOpen ? closeLabel : openLabel}
      aria-expanded={isOpen}
    >
      {isOpen ? (
        <span
          className="flex h-full w-full items-center justify-center rounded-full shadow-lg"
          style={{ backgroundColor: LAUNCHER_BG, color: LAUNCHER_ACCENT }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-6 w-6"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/chat-launcher.png"
          alt=""
          width={60}
          height={61}
          className="h-[3.75rem] w-auto drop-shadow-lg"
          draggable={false}
        />
      )}
    </button>
  );
}
