import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { isCityAudioMutedForVideo, useGameStore } from '../store/useGameStore';
import { audioEngine } from './AudioEngine';
import { TrackPlayer } from './trackPlayer';
import { resolveTrackPlaylist, timeBucket, type TimeBucket } from './trackCatalog';

const CLUB_ROTATE_MS = 150_000;
export function TrackMusicController() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const inCar = useGameStore((s) => s.activeVehicleId !== null);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const bucket = useGameStore((s) => timeBucket(s.timeOfDay));
    const level = useGameStore((s) => s.trackMusicLevel);
    const muted = useGameStore((s) => s.muted);
    const musicStation = useGameStore((s) => s.musicStation);
    const videoSilenced = useGameStore((s) => isCityAudioMutedForVideo({ activeInteriorId: s.activeInteriorId, websiteOverlay: s.websiteOverlay }));
    const place = useMemo(() => (activeInteriorId ? ALL_CITY_PLACES.find((p) => p.id === activeInteriorId) ?? null : null), [activeInteriorId]);
    const playerRef = useRef<TrackPlayer | null>(null);
    const [rotation, setRotation] = useState(0);
    if (playerRef.current === null)
        playerRef.current = new TrackPlayer();
    const playlist = resolveTrackPlaylist({
        introPlaying,
        inCar,
        inInterior: place !== null,
        placeCategory: place?.categoryLabel ?? null,
        placeSubType: place?.subType ?? null,
        bucket: bucket as TimeBucket,
    });
    const trackId = playlist[rotation % playlist.length];
    useEffect(() => {
        setRotation(0);
    }, [place?.id]);
    useEffect(() => {
        if (playlist.length < 2)
            return;
        const timer = setInterval(() => setRotation((r) => r + 1), CLUB_ROTATE_MS);
        return () => clearInterval(timer);
    }, [playlist.length, place?.id]);
    const effectiveLevel = muted || videoSilenced ? 'off' : level;
    useEffect(() => {
        const player = playerRef.current ?? (playerRef.current = new TrackPlayer());
        if (effectiveLevel === 'off') {
            player.stop();
        }
        else {
            player.play(trackId, effectiveLevel);
        }
    }, [trackId, effectiveLevel]);
    useEffect(() => {
        audioEngine.setMusicStation(musicStation);
        audioEngine.setProceduralMusicEnabled(effectiveLevel === 'off');
    }, [effectiveLevel, musicStation]);
    useEffect(() => {
        return () => playerRef.current?.dispose();
    }, []);
    return null;
}
