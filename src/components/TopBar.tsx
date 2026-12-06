import React from 'react';
import { Download, Mail, Volume2, VolumeX } from 'lucide-react';
import { ISLANDS, IslandId, PROFILE } from '../data/resumeData';

interface TopBarProps {
  activeIsland: IslandId | null;
  sailingTo: IslandId | null;
  muted: boolean;
  onSelectIsland: (id: IslandId) => void;
  onToggleMute: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeIsland,
  sailingTo,
  muted,
  onSelectIsland,
  onToggleMute,
}) => {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 sm:py-4">
      {/* Top-Left Minimal Identity */}
      <div className="pointer-events-auto flex min-w-0 items-baseline gap-2.5 rounded-xl border border-slate-700/45 bg-[#071126]/90 px-4 py-2 shadow-lg">
        <span className="font-display text-base font-semibold tracking-tight text-slate-50 whitespace-nowrap shrink-0 sm:text-lg">
          {PROFILE.name}
        </span>
        <span className="hidden text-slate-500 md:inline" aria-hidden="true">
          —
        </span>
        <span className="hidden truncate text-xs font-medium text-slate-300 md:inline">
          {PROFILE.role}
        </span>
      </div>

      {/* Top-Right Action Bar */}
      <nav
        aria-label="Archipelago navigation"
        className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-700/45 bg-[#071126]/90 p-1.5 shadow-lg sm:gap-2"
      >
        <div className="hidden items-center gap-1 lg:flex">
          {ISLANDS.map((island) => {
            const isCurrent = activeIsland === island.id;
            const isSailing = sailingTo === island.id;
            return (
              <button
                key={island.id}
                type="button"
                onClick={() => onSelectIsland(island.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isCurrent
                    ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                    : isSailing
                      ? 'bg-sky-400/15 text-sky-200 border border-sky-400/35'
                      : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                {island.name.replace(' Island', '').replace(' Atoll', '')}
              </button>
            );
          })}
        </div>

        {/* Mobile / Tablet compact island selector */}
        <div className="flex items-center lg:hidden">
          <label htmlFor="island-jump" className="sr-only">
            Sail to island
          </label>
          <select
            id="island-jump"
            value={sailingTo ?? activeIsland ?? ''}
            onChange={(e) => {
              if (e.target.value) {
                onSelectIsland(e.target.value as IslandId);
              }
            }}
            className="rounded-lg border border-slate-700/60 bg-[#0b1834] px-2.5 py-1.5 text-xs font-medium text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <option value="" disabled>
              Islands
            </option>
            {ISLANDS.map((island) => (
              <option key={island.id} value={island.id}>
                {island.name}
              </option>
            ))}
          </select>
        </div>

        <div className="h-4 w-px bg-slate-700/60" aria-hidden="true" />

        <a
          href={PROFILE.resumeUrl}
          download="Shivam_Singh_Resume.pdf"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-700/70 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
          <span>Resume</span>
        </a>

        <button
          type="button"
          onClick={() => onSelectIsland('signal')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
        >
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Contact</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute ambient ocean audio' : 'Mute ambient ocean audio'}
          title={muted ? 'Unmute audio' : 'Mute audio'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/50 text-slate-300 transition-colors hover:bg-white/5 hover:text-white shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-sky-300" />}
        </button>
      </nav>
    </header>
  );
};
