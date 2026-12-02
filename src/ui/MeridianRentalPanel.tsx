import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useMeridianRental } from '../rental/useMeridianRental';
import { ModalDialog } from './shared/ModalDialog';
import {
    MERIDIAN_FLEET,
    RENTAL_CATEGORIES,
    RENTAL_DURATIONS,
    RENTAL_SERVICES,
    formatMoney,
    rentalDurationById,
} from '../rental/meridianFleet';

const GOLD = '#d4af37';

function Chip({ active, onClick, children, disabled }: {
    active?: boolean;
    onClick: () => void;
    children: ReactNode;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`border px-3 py-1.5 text-[10px] tracking-[0.18em] uppercase transition-colors ${
                active
                    ? 'border-[#d4af37] bg-[#d4af37]/15 text-[#f5e6c8]'
                    : 'border-white/15 bg-black/40 text-white/60 hover:border-[#d4af37]/60 hover:text-white'
            } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
        >
            {children}
        </button>
    );
}

function Stat({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="border border-white/10 bg-black/30 px-3 py-2">
            <div className="text-[9px] tracking-[0.2em] text-white/40 uppercase">{label}</div>
            <div className="mt-1 font-mono-hud text-[13px] text-white/90">{value}</div>
        </div>
    );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
    return (
        <div className={`flex items-baseline justify-between gap-3 border-b border-white/8 py-2 ${strong ? 'text-white' : 'text-white/70'}`}>
            <span className={`text-[11px] ${strong ? 'tracking-[0.16em] uppercase' : ''}`}>{label}</span>
            <span className={`font-mono-hud text-[13px] ${strong ? 'text-[#f5e6c8]' : ''}`}>{value}</span>
        </div>
    );
}

function CatalogView() {
    const selectedId = useMeridianRental((s) => s.selectedId);
    const durationId = useMeridianRental((s) => s.durationId);
    const serviceIds = useMeridianRental((s) => s.serviceIds);
    const categoryFilter = useMeridianRental((s) => s.categoryFilter);
    const filter = useMeridianRental((s) => s.setCategoryFilter);
    const selectVehicle = useMeridianRental((s) => s.selectVehicle);
    const setDuration = useMeridianRental((s) => s.setDuration);
    const toggleService = useMeridianRental((s) => s.toggleService);
    const confirmBooking = useMeridianRental((s) => s.confirmBooking);
    const booking = useMeridianRental((s) => s.booking);
    const notice = useMeridianRental((s) => s.notice);
    const clearNotice = useMeridianRental((s) => s.clearNotice);
    const cash = useGameStore((s) => s.playerCash);
    const quote = useMeridianRental((s) => s.quote);
    const [compareIds, setCompareIds] = useState<string[]>([]);
    const [result, setResult] = useState<string | null>(null);

    const fleet = useMemo(
        () => MERIDIAN_FLEET.filter((v) => categoryFilter === 'all' || v.category === categoryFilter),
        [categoryFilter],
    );
    const compared = MERIDIAN_FLEET.filter((v) => compareIds.includes(v.id));

    const selected = MERIDIAN_FLEET.find((v) => v.id === selectedId) ?? MERIDIAN_FLEET[0];
    const activeQuote = quote && quote.vehicle.id === selectedId && quote.duration.id === durationId ? quote : null;
    const dueNow = activeQuote?.dueNow ?? selected.pricePerHour * rentalDurationById(durationId).hours;
    const deposit = selected.deposit;
    const canPay = cash >= dueNow && !booking;

    const toggleCompare = (id: string) => {
        setCompareIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-3)));
    };

    const submit = () => {
        const outcome = confirmBooking();
        setResult(outcome.message);
        if (outcome.ok) clearNotice();
    };

    if (booking) {
        return (
            <div className="space-y-4">
                <div className="border border-[#d4af37]/40 bg-[#d4af37]/5 p-5">
                    <div className="text-[10px] tracking-[0.28em] text-[#d4af37] uppercase">Booking confirmed</div>
                    <div className="mt-2 font-display text-3xl tracking-[0.08em] text-white">{booking.reference}</div>
                    <div className="mt-1 text-[12px] text-white/60">
                        {booking.vehicleName} · {rentalDurationById(booking.durationId).label} · {formatMoney(booking.total)} paid
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Stat label="Vehicle" value={booking.vehicleName} />
                    <Stat label="Duration" value={rentalDurationById(booking.durationId).label} />
                    <Stat label="Rate" value={`${formatMoney(booking.pricePerHour)}/hr`} />
                    <Stat label="Security hold" value={`${formatMoney(booking.depositHeld)} not charged`} />
                </div>
                <div className="border border-white/12 bg-black/30 p-4 text-[12px] leading-relaxed text-white/70">
                    {booking.handedOver
                        ? 'The car is in the delivery bay outside the south doors. Walk to it and press E to drive. To end the rental, drive to the Meridian return lane or use the return desk in the showroom.'
                        : 'The valet is preparing the car. Use the delivery bay station beside the south doors to take the keys.'}
                </div>
                <div className="flex flex-wrap gap-2">
                    <Chip onClick={() => useMeridianRental.getState().closePanel()}>Close booking</Chip>
                    <Chip onClick={() => useMeridianRental.getState().openPanel('return')}>Open return desk</Chip>
                </div>
                {notice && <div className="text-[11px] tracking-[0.14em] text-[#22d3ee] uppercase">{notice}</div>}
            </div>
        );
    }

    return (
        <div className="grid gap-5 lg:grid-cols-[1.12fr_1fr]">
            <div>
                <div className="mb-3 flex flex-wrap gap-1.5">
                    <Chip active={categoryFilter === 'all'} onClick={() => filter('all')}>All vehicles</Chip>
                    {RENTAL_CATEGORIES.map((c) => (
                        <Chip key={c.id} active={categoryFilter === c.id} onClick={() => filter(c.id)}>
                            {c.label}
                        </Chip>
                    ))}
                </div>

                <div className="max-h-[46vh] space-y-1.5 overflow-y-auto pr-1">
                    {fleet.map((v) => {
                        const active = v.id === selectedId;
                        const picked = compareIds.includes(v.id);
                        return (
                            <div
                                key={v.id}
                                className={`flex items-stretch border transition-colors ${
                                    active ? 'border-[#d4af37]/70 bg-[#d4af37]/10' : 'border-white/10 bg-black/30 hover:border-white/25'
                                }`}
                            >
                                <button type="button" onClick={() => selectVehicle(v.id)} className="flex-1 px-3 py-2.5 text-left">
                                    <div className="flex items-center gap-2">
                                        <span className="inline-block h-1.5 w-1.5" style={{ backgroundColor: v.accent }} />
                                        <span className="text-[12px] tracking-[0.08em] text-white uppercase">{v.name}</span>
                                    </div>
                                    <div className="mt-1 text-[10px] tracking-[0.16em] text-white/40 uppercase">
                                        {RENTAL_CATEGORIES.find((c) => c.id === v.category)?.label} · {v.seats} seats · {v.topSpeedKmh} km/h
                                    </div>
                                </button>
                                <div className="flex flex-col items-end justify-center gap-1 border-l border-white/10 px-3 py-2">
                                    <span className="font-mono-hud text-[12px] text-[#f5e6c8]">{formatMoney(v.pricePerHour)}/hr</span>
                                    <button
                                        type="button"
                                        onClick={() => toggleCompare(v.id)}
                                        className={`text-[9px] tracking-[0.18em] uppercase ${picked ? 'text-[#22d3ee]' : 'text-white/35 hover:text-white/70'}`}
                                    >
                                        {picked ? 'Comparing' : 'Compare'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {compared.length >= 2 && (
                    <div className="mt-4 border border-white/12 bg-black/40 p-3">
                        <div className="mb-2 text-[10px] tracking-[0.24em] text-white/45 uppercase">Comparison</div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="text-[9px] tracking-[0.18em] text-white/40 uppercase">
                                        <th className="pb-2 pr-3 font-normal">Model</th>
                                        <th className="pb-2 pr-3 font-normal">Rate</th>
                                        <th className="pb-2 pr-3 font-normal">Seats</th>
                                        <th className="pb-2 pr-3 font-normal">Top speed</th>
                                        <th className="pb-2 pr-3 font-normal">Range</th>
                                        <th className="pb-2 font-normal">Condition</th>
                                    </tr>
                                </thead>
                                <tbody className="font-mono-hud text-[11px] text-white/80">
                                    {compared.map((v) => (
                                        <tr key={v.id} className="border-t border-white/8">
                                            <td className="py-1.5 pr-3">{v.name}</td>
                                            <td className="py-1.5 pr-3">{formatMoney(v.pricePerHour)}</td>
                                            <td className="py-1.5 pr-3">{v.seats}</td>
                                            <td className="py-1.5 pr-3">{v.topSpeedKmh}</td>
                                            <td className="py-1.5 pr-3">{v.rangeKm} km</td>
                                            <td className="py-1.5">{v.condition}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            <div className="space-y-3">
                <div>
                    <div className="text-[10px] tracking-[0.24em] uppercase" style={{ color: selected.accent }}>
                        {RENTAL_CATEGORIES.find((c) => c.id === selected.category)?.label}
                    </div>
                    <div className="mt-1 font-display text-2xl tracking-[0.05em] text-white">{selected.name}</div>
                    <div className="mt-1 text-[12px] leading-relaxed text-white/55">{selected.tagline}</div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <Stat label="Rate" value={`${formatMoney(selected.pricePerHour)}/hr`} />
                    <Stat label="Seats" value={selected.seats} />
                    <Stat label="Top speed" value={`${selected.topSpeedKmh} km/h`} />
                    <Stat label="Drivetrain" value={selected.drivetrain} />
                    <Stat label="Range" value={`${selected.rangeKm} km`} />
                    <Stat label="Condition" value={`${selected.condition}%`} />
                </div>

                <div>
                    <div className="mb-1.5 text-[10px] tracking-[0.22em] text-white/40 uppercase">Rental duration</div>
                    <div className="flex flex-wrap gap-1.5">
                        {RENTAL_DURATIONS.map((d) => (
                            <Chip key={d.id} active={durationId === d.id} onClick={() => setDuration(d.id)}>
                                {d.label}
                            </Chip>
                        ))}
                    </div>
                </div>

                <div>
                    <div className="mb-1.5 text-[10px] tracking-[0.22em] text-white/40 uppercase">Additional services</div>
                    <div className="space-y-1">
                        {RENTAL_SERVICES.map((s) => {
                            const on = serviceIds.includes(s.id);
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => toggleService(s.id)}
                                    className={`flex w-full items-start justify-between gap-3 border px-3 py-2 text-left ${
                                        on ? 'border-[#d4af37]/60 bg-[#d4af37]/10' : 'border-white/10 bg-black/30 hover:border-white/25'
                                    }`}
                                >
                                    <span>
                                        <span className="block text-[11px] tracking-[0.06em] text-white/85">{s.label}</span>
                                        <span className="mt-0.5 block text-[10px] text-white/40">{s.description}</span>
                                    </span>
                                    <span className="font-mono-hud text-[11px] text-[#f5e6c8]">{formatMoney(s.price)}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="border border-white/12 bg-black/40 p-3">
                    <Row label={`${rentalDurationById(durationId).label} rental`} value={formatMoney(selected.pricePerHour * rentalDurationById(durationId).hours)} />
                    {RENTAL_SERVICES.filter((s) => serviceIds.includes(s.id)).map((s) => (
                        <Row key={s.id} label={s.label} value={formatMoney(s.price)} />
                    ))}
                    <Row label="Due now" value={formatMoney(dueNow)} strong />
                    <div className="mt-2 text-[10px] leading-relaxed text-white/40">
                        Security hold {formatMoney(deposit)} is registered against the booking and released on return. It is not deducted from the wallet.
                    </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                    <span className={`font-mono-hud text-[11px] ${canPay ? 'text-white/60' : 'text-[#f87171]'}`}>
                        Wallet {formatMoney(cash)}
                    </span>
                    <button
                        type="button"
                        onClick={submit}
                        disabled={!canPay}
                        className={`border px-4 py-2 text-[11px] tracking-[0.2em] uppercase ${
                            canPay
                                ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#f5e6c8] hover:bg-[#d4af37]/30'
                                : 'cursor-not-allowed border-white/15 text-white/30'
                        }`}
                    >
                        Confirm booking
                    </button>
                </div>
                {!canPay && (
                    <div className="text-[11px] text-[#f87171]">
                        {cash < dueNow ? `Short by ${formatMoney(dueNow - cash)} for this booking.` : 'Return the current rental before booking another car.'}
                    </div>
                )}
                {result && <div className="text-[11px] tracking-[0.1em] text-white/70">{result}</div>}
            </div>
        </div>
    );
}

function ReturnView() {
    const summary = useMeridianRental((s) => s.returnSummary);
    const booking = useMeridianRental((s) => s.booking);
    const inspectReturn = useMeridianRental((s) => s.inspectReturn);
    const completeReturn = useMeridianRental((s) => s.completeReturn);
    const cash = useGameStore((s) => s.playerCash);
    const [result, setResult] = useState<string | null>(null);

    useEffect(() => {
        if (booking) inspectReturn();
    }, [booking, inspectReturn]);

    if (!booking) {
        return (
            <div className="space-y-3">
                <div className="border border-white/12 bg-black/30 p-5 text-[12px] leading-relaxed text-white/65">
                    No rental is open on this account. Booked cars are collected from the delivery bay outside the south doors.
                </div>
                <Chip onClick={() => useMeridianRental.getState().openPanel('catalog')}>Browse the collection</Chip>
            </div>
        );
    }

    const due = summary?.totalDue ?? 0;
    const short = cash < due;

    return (
        <div className="max-w-2xl space-y-3">
            <div>
                <div className="text-[10px] tracking-[0.24em] text-[#d4af37] uppercase">Return settlement</div>
                <div className="mt-1 font-display text-2xl tracking-[0.05em] text-white">{booking.reference}</div>
                <div className="text-[12px] text-white/55">{booking.vehicleName}</div>
            </div>
            <div className="border border-white/12 bg-black/40 p-3">
                <Row label="Booked duration" value={rentalDurationById(booking.durationId).label} />
                <Row label="Elapsed" value={summary ? `${summary.elapsedHours} h` : 'Reading meter'} />
                <Row label="Overtime" value={summary ? `${summary.overtimeHours} h` : 'Reading meter'} />
                <Row label="Late charge" value={formatMoney(summary?.lateFee ?? 0)} />
                <Row label="Damage charge" value={formatMoney(summary?.damageFee ?? 0)} />
                <Row label="Balance due" value={formatMoney(due)} strong />
                <Row label="Security hold released" value={formatMoney(summary?.refund ?? booking.depositHeld)} />
            </div>
            <div className="text-[10px] leading-relaxed text-white/40">
                Early returns are not refunded. Overtime is billed by the started hour at {formatMoney(booking.pricePerHour)} per hour. Damage is only charged when an inspection records it.
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={() => {
                        const outcome = completeReturn();
                        setResult(outcome.message);
                    }}
                    disabled={short}
                    className={`border px-4 py-2 text-[11px] tracking-[0.2em] uppercase ${
                        short ? 'cursor-not-allowed border-white/15 text-white/30' : 'border-[#d4af37] bg-[#d4af37]/20 text-[#f5e6c8] hover:bg-[#d4af37]/30'
                    }`}
                >
                    Confirm return
                </button>
                <Chip onClick={() => useMeridianRental.getState().closePanel()}>Keep the car</Chip>
                <span className="font-mono-hud text-[11px] text-white/50">Wallet {formatMoney(cash)}</span>
            </div>
            {short && <div className="text-[11px] text-[#f87171]">The wallet cannot cover the balance, so nothing has been charged.</div>}
            {result && <div className="text-[11px] tracking-[0.1em] text-white/70">{result}</div>}
        </div>
    );
}

export function MeridianRentalPanel() {
    const open = useMeridianRental((s) => s.panelOpen);
    const mode = useMeridianRental((s) => s.mode);
    const openPanel = useMeridianRental((s) => s.openPanel);
    const closePanel = useMeridianRental((s) => s.closePanel);

    if (!open) return null;

    return (
        <ModalDialog
            open={open}
            onClose={closePanel}
            label={mode === 'return' ? 'Meridian Luxury Car Rental — Return desk' : 'Meridian Luxury Car Rental — Vehicle collection'}
            zIndexClass="z-[85]"
            backdropClass="bg-black/75"
            containerClass="w-full max-w-5xl"
        >
            <div className="hud-arch relative flex max-h-[94dvh] w-full flex-col border border-white/15 bg-[#080b10]/96 shadow-[0_30px_90px_rgba(0,0,0,0.65)] max-sm:h-full max-sm:max-h-full">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
                    <div className="min-w-0">
                        <div className="text-[11px] tracking-[0.26em] whitespace-nowrap uppercase sm:tracking-[0.34em]" style={{ color: GOLD }}>Meridian Luxury Car Rental</div>
                        <div className="mt-1 font-display text-[13px] tracking-[0.16em] text-white uppercase sm:text-[15px] sm:tracking-[0.22em]">
                            {mode === 'return' ? 'Return desk' : 'Vehicle collection'}
                        </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <div className="flex gap-1">
                            <Chip active={mode === 'catalog'} onClick={() => openPanel('catalog')}>Collection</Chip>
                            <Chip active={mode === 'return'} onClick={() => openPanel('return')}>Return</Chip>
                        </div>
                        <button
                            type="button"
                            onClick={closePanel}
                            className="min-h-[44px] border border-white/20 px-3 py-1.5 text-xs tracking-[0.18em] text-white/75 uppercase hover:border-white/50 hover:text-white"
                        >
                            Close
                        </button>
                    </div>
                </div>
                <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-4 sm:px-5">
                    {mode === 'return' ? <ReturnView /> : <CatalogView />}
                </div>
                <div className="shrink-0 border-t border-white/10 px-4 py-2 text-[11px] tracking-[0.14em] text-white/45 uppercase sm:px-5">
                    Payment settles against the FreeCity wallet · prices in city dollars · catalogue classes share the street vehicle physics
                </div>
            </div>
        </ModalDialog>
    );
}
