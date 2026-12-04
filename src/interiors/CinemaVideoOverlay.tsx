import { useEffect, useMemo, useRef } from 'react';
import { FEATURED_CINEMA_MOVIE } from '../config/destinations';
import { useGameStore } from '../store/useGameStore';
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
    const iframeLoadedRef = useRef(false);
    const showLiveYoutube = activeInteriorId === 'grand-cinema' &&
        cinemaScreenMode === 'feature' &&
        cinemaCurtainsOpen &&
        !isPaused &&
        !isMapOpen &&
        !websiteOverlay &&
        !activeExhibit;
    const initialSrc = useMemo(() => useGameStore.getState().cinemaMuted
        ? FEATURED_CINEMA_MOVIE.embedMutedLoopUrl
        : FEATURED_CINEMA_MOVIE.embedLoopUrl, [showLiveYoutube]);
    const syncYoutubeAudio = (mutedNow: boolean) => {
        if (!iframeLoadedRef.current)
            return;
        const win = iframeRef.current?.contentWindow;
        if (!win)
            return;
        try {
            win.postMessage(JSON.stringify({ event: 'command', func: mutedNow ? 'mute' : 'unMute', args: [] }), 'https://www.youtube.com');
            if (!mutedNow) {
                win.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), 'https://www.youtube.com');
            }
        }
        catch {
        }
    };
    useEffect(() => {
        if (!showLiveYoutube) {
            iframeLoadedRef.current = false;
            return;
        }
        syncYoutubeAudio(cinemaMuted);
    }, [cinemaMuted, showLiveYoutube]);
    if (!showLiveYoutube)
        return null;
    return (<div id="cinema-video-box" className="pointer-events-none fixed overflow-hidden bg-black" style={{ display: 'none' }}>
      <iframe ref={iframeRef} key={FEATURED_CINEMA_MOVIE.youtubeId} src={initialSrc} title="Grand Cinema Live 3D Theater Screen" onLoad={() => { iframeLoadedRef.current = true; syncYoutubeAudio(cinemaMuted); }} className="pointer-events-none h-full w-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>
    </div>);
}
