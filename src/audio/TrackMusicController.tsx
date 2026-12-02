import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { isCityAudioMutedForVideo, useGameStore } from '../store/useGameStore';
import { audioEngine } from './AudioEngine';
import { registerActiveTrackPlayer, TrackPlayer } from './trackPlayer';
import { resolveTrackPlaylist, timeBucket, type TimeBucket } from './trackCatalog';

const CLUB_ROTATE_MS = 150_000;
export function TrackMusicController() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const inCar = useGameStore((s) => s.activeVehicleId !== null);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const bucket = useGameStore((s) => timeBucket(s.timeOfDay));
    const level = useGameStore((s) => s.trackMusicLevel);
    const muted = useGameStore((s) => s.muted);
    const masterVolume = useGameStore((s) => s.masterVolume);
    const musicVolume = useGameStore((s) => s.musicVolume);
    const musicStation = useGameStore((s) => s.musicStation);
    const videoSilenced = useGameStore((s) => isCityAudioMutedForVideo({ activeInteriorId: s.activeInteriorId, websiteOverlay: s.websiteOverlay }));
    const place = useMemo(() => (activeInteriorId ? ALL_CITY_PLACES.find((p) => p.id === activeInteriorId) ?? null : null), [activeInteriorId]);
    const playerRef = useRef<TrackPlayer | null>(null);
    const [rotation, setRotation] = useState(0);
    const [trackFailed, setTrackFailed] = useState(false);
    if (playerRef.current === null)
        playerRef.current = new TrackPlayer(() => setTrackFailed(true));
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
        setTrackFailed(false);
    }, [trackId, level]);
    useEffect(() => {
        if (playlist.length < 2)
            return;
        const timer = setInterval(() => setRotation((r) => r + 1), CLUB_ROTATE_MS);
        return () => clearInterval(timer);
    }, [playlist.length, place?.id]);
    const volumeMultiplier = Math.min(1, Math.max(0, masterVolume * musicVolume * 2.2));
    const effectiveLevel = muted || videoSilenced || volumeMultiplier <= 0.005 ? 'off' : level;
    const playTrackFile = effectiveLevel !== 'off' && !trackFailed;
    useEffect(() => {
        const player = playerRef.current ?? (playerRef.current = new TrackPlayer(() => setTrackFailed(true)));
        player.setOnPlaybackError(() => setTrackFailed(true));
        registerActiveTrackPlayer(player);
        if (!playTrackFile) {
            player.stop();
        }
        else {
            player.play(trackId, effectiveLevel, volumeMultiplier);
        }
    }, [trackId, effectiveLevel, volumeMultiplier, playTrackFile]);
    useEffect(() => {
        audioEngine.setMusicStation(musicStation);
        audioEngine.setProceduralMusicEnabled(!playTrackFile);
    }, [playTrackFile, musicStation]);
    useEffect(() => {
        const player = playerRef.current;
        if (player)
            registerActiveTrackPlayer(player);
        return () => playerRef.current?.dispose();
    }, []);
    return null;
}
