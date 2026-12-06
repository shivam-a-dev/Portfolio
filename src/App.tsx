import React, { useCallback, useState } from 'react';
import { Compass } from 'lucide-react';
import { oceanAudio } from './audio/oceanAudio';
import { StoryDrawer } from './components/StoryDrawer';
import { TopBar } from './components/TopBar';
import { ISLANDS, IslandId } from './data/resumeData';
import { ArchipelagoCanvas } from './scene/ArchipelagoCanvas';

export default function App() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeIsland, setActiveIsland] = useState<IslandId | null>(null);
  const [sailingTo, setSailingTo] = useState<IslandId | null>(null);
  const [sailCommand, setSailCommand] = useState<{ id: IslandId; nonce: number } | null>(null);
  const [signalPulseNonce, setSignalPulseNonce] = useState(0);
  const [muted, setMuted] = useState(false);

  const handleSelectIsland = useCallback((id: IslandId) => {
    oceanAudio.init();
    setSailCommand((prev) => ({ id, nonce: (prev?.nonce ?? 0) + 1 }));
    setSailingTo(id);
  }, []);

  const handleDockEnter = useCallback((id: IslandId) => {
    setActiveIsland(id);
    setDrawerOpen(true);
    setSailingTo(null);
  }, []);

  const handleIslandClick = useCallback((id: IslandId) => {
    setSailingTo(id);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      oceanAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleSignalSubmit = useCallback(() => {
    oceanAudio.playSignalPulse();
    setSignalPulseNonce((n) => n + 1);
  }, []);

  const sailingMeta = sailingTo ? ISLANDS.find((i) => i.id === sailingTo) : null;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#050c1b] text-slate-100">
      {/* Full-viewport 3D Twilight Archipelago */}
      <ArchipelagoCanvas
        sailTarget={sailCommand}
        signalPulseNonce={signalPulseNonce}
        drawerOpen={drawerOpen}
        onDockEnter={handleDockEnter}
        onIslandClick={handleIslandClick}
        onSailStateChange={setSailingTo}
      />

      {/* Minimal Top HUD */}
      <TopBar
        activeIsland={activeIsland}
        sailingTo={sailingTo}
        muted={muted}
        onSelectIsland={handleSelectIsland}
        onToggleMute={handleToggleMute}
      />

      {/* Right-Side Chapter Story Drawer */}
      <StoryDrawer
        open={drawerOpen}
        islandId={activeIsland}
        onClose={() => setDrawerOpen(false)}
        onSailNext={(nextId) => handleSelectIsland(nextId)}
        onSignalSubmit={handleSignalSubmit}
      />

      {/* Subtle Bottom Navigation Hint */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-slate-700/45 bg-[#071126]/88 px-4 py-2 text-xs text-slate-300 shadow-lg">
          <Compass className="h-3.5 w-3.5 shrink-0 text-sky-300" aria-hidden="true" />
          {sailingMeta ? (
            <span>
              Autopilot charted to <strong className="font-semibold text-amber-300">{sailingMeta.name}</strong>
            </span>
          ) : (
            <span>
              Use <strong className="font-semibold text-slate-100">WASD / Arrow Keys</strong> to steer, or click any island to sail
            </span>
          )}
        </div>
      </div>
    </main>
  );
}
