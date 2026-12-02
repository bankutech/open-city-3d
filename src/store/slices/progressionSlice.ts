import { creditAccount, debitUpTo, toCents, transferCash } from '../../economy/wallet';
import type { GameSliceCreator, GameState } from './types';

export function createProgressionSlice(): GameSliceCreator<
    Pick<
        GameState,
        | 'visitedLandmarks'
        | 'collectedTokens'
        | 'rewardToast'
        | 'airportAnnouncement'
        | 'playerCash'
        | 'bankBalance'
        | 'bankLog'
        | 'wantedLevel'
        | 'unpaidFines'
        | 'policePursuitActive'
        | 'stolenLoot'
        | 'evadeSecondsRemaining'
        | 'pursuitAlert'
        | 'collectToken'
        | 'setVisitedLandmarks'
        | 'setRewardToast'
        | 'setAirportAnnouncement'
        | 'spendCash'
        | 'depositCash'
        | 'withdrawCash'
        | 'robBank'
        | 'reportCrime'
        | 'escalateWanted'
        | 'tickWantedEvade'
        | 'setPursuitAlert'
        | 'clearWanted'
        | 'arrestPlayer'
        | 'resetProgress'
    >
> {
    return (set, get) => ({
        visitedLandmarks: [],
        collectedTokens: [],
        rewardToast: null,
        airportAnnouncement: null,
        playerCash: 1500,
        bankBalance: 12500,
        bankLog: ['ATM ONLINE · CARD READY'],
        wantedLevel: 0,
        unpaidFines: 0,
        policePursuitActive: false,
        stolenLoot: 0,
        evadeSecondsRemaining: 0,
        pursuitAlert: null,
        collectToken: (tokenId, label) =>
            set((s) => {
                if (s.collectedTokens.includes(tokenId)) return s;
                const next = [...s.collectedTokens, tokenId];
                const rewardToast =
                    next.length >= 8
                        ? 'ALL 8 DEV TOKENS COLLECTED · EXECUTIVE TURBO UNLOCKED!'
                        : `DEV TOKEN ${next.length}/8 · ${label ?? 'COLLECTED'}`;
                return { collectedTokens: next, rewardToast };
            }),
        setVisitedLandmarks: (ids) =>
            set((s) => ({
                visitedLandmarks: Array.from(new Set([...s.visitedLandmarks, ...ids])),
            })),
        setRewardToast: (rewardToast) => set({ rewardToast }),
        setAirportAnnouncement: (airportAnnouncement) => set({ airportAnnouncement }),
        spendCash: (amount, label) => {
            const cost = Math.round(amount * 100) / 100;
            if (!(cost > 0)) return false;
            if (get().playerCash < cost) {
                set({ rewardToast: `INSUFFICIENT FUNDS · NEED $${Math.ceil(cost).toLocaleString()}` });
                return false;
            }
            set((s) => ({
                playerCash: Math.round((s.playerCash - cost) * 100) / 100,
                bankLog: label
                    ? [`${label.toUpperCase()} -$${Math.round(cost).toLocaleString()}`, ...s.bankLog].slice(0, 4)
                    : s.bankLog,
                rewardToast: label ? `${label.toUpperCase()} · PAID $${Math.round(cost).toLocaleString()}` : s.rewardToast,
            }));
            return true;
        },
        depositCash: (amount) => {
            if (!(amount > 0) || get().playerCash < amount) {
                set({ rewardToast: 'INSUFFICIENT POCKET CASH' });
                return;
            }
            const r = transferCash(
                { kind: 'player' },
                { kind: 'bank' },
                {
                    businessId: 'bank:atm',
                    businessName: 'ATM',
                    description: 'Cash deposit',
                    amountCents: toCents(amount),
                    idempotencyKey: `atm-deposit:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`,
                },
            );
            if (!r.ok) {
                set({ rewardToast: 'INSUFFICIENT POCKET CASH' });
                return;
            }
            set((s) => ({
                bankLog: [`DEPOSIT +$${amount.toLocaleString()} · OK`, ...s.bankLog].slice(0, 4),
                rewardToast: `ATM DEPOSIT +$${amount.toLocaleString()}`,
            }));
        },
        withdrawCash: (amount) => {
            if (!(amount > 0) || get().bankBalance < amount) {
                set({ rewardToast: 'INSUFFICIENT BANK FUNDS' });
                return;
            }
            const r = transferCash(
                { kind: 'bank' },
                { kind: 'player' },
                {
                    businessId: 'bank:atm',
                    businessName: 'ATM',
                    description: 'Cash withdrawal',
                    amountCents: toCents(amount),
                    idempotencyKey: `atm-withdraw:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`,
                },
            );
            if (!r.ok) {
                set({ rewardToast: 'INSUFFICIENT BANK FUNDS' });
                return;
            }
            set((s) => ({
                bankLog: [`WITHDRAW -$${amount.toLocaleString()} · OK`, ...s.bankLog].slice(0, 4),
                rewardToast: `ATM CASH DISPENSED +$${amount.toLocaleString()}`,
            }));
        },
        robBank: (bankName) => {
            const loot = 2500;
            creditAccount(
                { kind: 'player' },
                {
                    businessId: 'crime:bank-robbery',
                    businessName: bankName,
                    description: `Vault breach · ${bankName}`,
                    amountCents: loot * 100,
                    idempotencyKey: `robbery:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`,
                },
            );
            set((s) => {
                const nextWanted = Math.min(3, Math.max(2, s.wantedLevel + 1));
                return {
                    stolenLoot: s.stolenLoot + loot,
                    wantedLevel: nextWanted,
                    policePursuitActive: true,
                    evadeSecondsRemaining: 18,
                    pursuitAlert: `${bankName.toUpperCase()} HEIST · POLICE DISPATCHED!`,
                    bankLog: [`ALARM TRIGGERED AT ${bankName.toUpperCase()}`, ...s.bankLog].slice(0, 4),
                    rewardToast: `VAULT BREACHED +$${loot.toLocaleString()} · EVADE POLICE!`,
                    selectedPlaceId: null,
                };
            });
        },
        reportCrime: (reason, minWanted = 1) =>
            set((s) => {
                const nextWanted = Math.min(3, Math.max(minWanted, s.wantedLevel));
                return {
                    wantedLevel: nextWanted,
                    policePursuitActive: true,
                    evadeSecondsRemaining: 18,
                    pursuitAlert: `${reason.toUpperCase()} · UNITS RESPONDING`,
                };
            }),
        escalateWanted: () =>
            set((s) => ({
                wantedLevel: Math.min(3, Math.max(s.wantedLevel, 2) + (s.wantedLevel < 3 ? 1 : 0)),
                evadeSecondsRemaining: 18,
                pursuitAlert: 'SUSPECT RESISTING · LEVEL 3 INTERCEPTOR PURSUIT!',
            })),
        tickWantedEvade: (dt) => {
            const s = get();
            if (!s.policePursuitActive) return;
            const rem = Math.max(0, s.evadeSecondsRemaining - dt);
            if (rem <= 0) {
                get().clearWanted(true);
                return;
            }
            set({
                evadeSecondsRemaining: rem,
                pursuitAlert: `EVADING PURSUIT · CLEAR IN ${Math.ceil(rem)}S`,
            });
        },
        setPursuitAlert: (pursuitAlert) => set({ pursuitAlert }),
        clearWanted: (escaped) =>
            set((s) => ({
                wantedLevel: 0,
                policePursuitActive: false,
                evadeSecondsRemaining: 0,
                pursuitAlert: null,
                stolenLoot: 0,
                rewardToast: escaped
                    ? `ESCAPED FREECITY PD · KEPT $${s.stolenLoot.toLocaleString()}`
                    : 'WANTED CLEARED · BAIL PAID',
            })),
        arrestPlayer: () => {
            const seized = get().stolenLoot;
            if (seized > 0) {
                debitUpTo(
                    { kind: 'player' },
                    {
                        businessId: 'police:seizure',
                        businessName: 'FreeCity PD',
                        description: 'Loot seized',
                        amountCents: seized * 100,
                        idempotencyKey: `seizure:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`,
                    },
                );
            }
            set((s) => {
                const nextVehicles = { ...s.vehicles };
                if (s.activeVehicleId && nextVehicles[s.activeVehicleId]) {
                    nextVehicles[s.activeVehicleId] = {
                        ...nextVehicles[s.activeVehicleId],
                        occupied: false,
                        speed: 0,
                    };
                }
                const lootPenalty = s.stolenLoot;
                const fine = 250;
                return {
                    wantedLevel: 0,
                    policePursuitActive: false,
                    evadeSecondsRemaining: 0,
                    pursuitAlert: null,
                    stolenLoot: 0,
                    unpaidFines: s.unpaidFines + fine,
                    activeVehicleId: null,
                    activeInteriorId: null,
                    selectedPlaceId: null,
                    vehicles: nextVehicles,
                    teleportTarget: { pos: [99, 0.2, 41], playerYaw: 0 },
                    rewardToast: `BUSTED BY FREECITY PD · LOOT SEIZED (-$${lootPenalty.toLocaleString()}) · FINE $${fine} UNPAID`,
                };
            });
        },
        resetProgress: () =>
            set({
                visitedLandmarks: [],
                collectedTokens: [],
                favorites: [],
                recentPlaces: [],
                wantedLevel: 0,
                unpaidFines: 0,
                policePursuitActive: false,
                stolenLoot: 0,
                evadeSecondsRemaining: 0,
                pursuitAlert: null,
                workoutSetsCompleted: 0,
                skillLevelOverrides: {},
                rewardToast: 'CITY EXPLORATION PROGRESS RESET',
            }),
    });
}
