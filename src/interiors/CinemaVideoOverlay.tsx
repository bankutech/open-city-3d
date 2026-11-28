import { useEffect, useMemo, useRef } from 'react';
import { FEATURED_CINEMA_MOVIE } from '../config/destinations';
import { useGameStore } from '../store/useGameStore';

/**
 * Pure DOM overlay mounting the YouTube feature presentation iframe inside #cinema-video-layer
 * (strictly outside the R3F <Canvas> reconciler) while CinemaScreen drives its projected bounds.
 */
export function CinemaVideoOverlay() {
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const cinemaCurtainsOpen = useGameStore((s) => s.cinemaCurtainsOpen);
  const cinemaScreenMode = useGameStore((s) => s.cinemaScreenMode);
  const cinemaMuted = useGameStore((s) => s.cinemaMuted);
  const websiteOverlay = useGameStore((s) => s.websiteOverlay);
  const isPaused = useGameStore((s) => s.isPaused);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const activeExhibit = useGameStore((s) => s.activeExhibit);

  const iframeRef = useRef<HTMLIFrameElement>(null);

  const showLiveYoutube =
    activeInteriorId === 'grand-cinema' &&
    cinemaScreenMode === 'feature' &&
    cinemaCurtainsOpen &&
    !isPaused &&
    !isMapOpen &&
    !websiteOverlay &&
    !activeExhibit;

  // Pick initial embed URL per mount so live mute/unmute toggles use postMessage without reloading
  const initialSrc = useMemo(
    () =>
      useGameStore.getState().cinemaMuted
        ? FEATURED_CINEMA_MOVIE.embedMutedLoopUrl
        : FEATURED_CINEMA_MOVIE.embedLoopUrl,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showLiveYoutube],
  );

  const syncYoutubeAudio = (mutedNow: boolean) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({ event: 'command', func: mutedNow ? 'mute' : 'unMute', args: [] }),
        'https://www.youtube.com',
      );
      if (!mutedNow) {
        win.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          'https://www.youtube.com',
        );
      }
    } catch {
      // Ignore cross-origin postMessage errors if player is not initialized yet
    }
  };

  useEffect(() => {
    if (showLiveYoutube) {
      syncYoutubeAudio(cinemaMuted);
    }
  }, [cinemaMuted, showLiveYoutube]);

  if (!showLiveYoutube) return null;

  return (
    <div
      id="cinema-video-box"
      className="pointer-events-none fixed overflow-hidden bg-black"
      style={{ display: 'none' }}
    >
      <iframe
        ref={iframeRef}
        key={FEATURED_CINEMA_MOVIE.youtubeId}
        src={initialSrc}
        title="Grand Cinema Live 3D Theater Screen"
        onLoad={() => syncYoutubeAudio(cinemaMuted)}
        className="pointer-events-none h-full w-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
