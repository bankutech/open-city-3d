export type ServiceKind = 'ticket' | 'booking' | 'fuel' | 'wash' | 'repair' | 'document' | 'clear-wanted' | 'fine' | 'sleep';
export interface ServiceDef {
    id: string;
    label: string;
    kind: ServiceKind;
    priceDollars: number;
    detail: string;
}
const SERVICES: Record<string, ServiceDef[]> = {
    spa: [
        { id: 'spa-aromatherapy', label: 'Aromatherapy massage · 60 min', kind: 'booking', priceDollars: 85, detail: 'Warm cedar suite with one therapist' },
        { id: 'spa-hot-stone', label: 'Hot-stone therapy · 75 min', kind: 'booking', priceDollars: 110, detail: 'Heated basalt stones and warm oil' },
        { id: 'spa-facial', label: 'Herbal facial · 45 min', kind: 'booking', priceDollars: 65, detail: 'Cleanse, herbal steam and mask' },
        { id: 'spa-steam', label: 'Eucalyptus steam · 30 min', kind: 'booking', priceDollars: 25, detail: 'Steam room session with towel' },
        { id: 'spa-sauna', label: 'Sauna session · 30 min', kind: 'booking', priceDollars: 20, detail: 'Cedar sauna with towel and water' },
        { id: 'spa-ayurveda', label: 'Ayurvedic consultation', kind: 'booking', priceDollars: 40, detail: 'Constitution assessment with a therapist' },
    ],
    multiplex: [{ id: 'movie-ticket', label: 'Movie ticket', kind: 'ticket', priceDollars: 14, detail: 'One seat, next screening' }],
    theatre: [{ id: 'theatre-ticket', label: 'Theatre ticket', kind: 'ticket', priceDollars: 35, detail: 'One seat, tonight' }],
    'railway-station': [{ id: 'rail-ticket', label: 'Rail ticket', kind: 'ticket', priceDollars: 12, detail: 'Intercity seat' }],
    'bus-terminal': [{ id: 'bus-ticket', label: 'Intercity bus ticket', kind: 'ticket', priceDollars: 9, detail: 'Coach seat' }],
    airport: [{ id: 'flight-booking', label: 'Flight booking', kind: 'booking', priceDollars: 180, detail: 'Domestic one-way flight' }],
    hotel: [
        { id: 'room-1n', label: 'Room · 1 night', kind: 'booking', priceDollars: 120, detail: 'Standard room' },
        { id: 'room-3n', label: 'Room · 3 nights', kind: 'booking', priceDollars: 330, detail: 'Standard room, three nights' },
    ],
    resort: [{ id: 'room-1n', label: 'Resort room · 1 night', kind: 'booking', priceDollars: 260, detail: 'Sea-view room' }],
    lodge: [{ id: 'room-1n', label: 'Lodge bed · 1 night', kind: 'booking', priceDollars: 45, detail: 'Shared lodge bed' }],
    'guest-house': [{ id: 'room-1n', label: 'Guest room · 1 night', kind: 'booking', priceDollars: 70, detail: 'Private guest room' }],
    hostel: [{ id: 'bed-1n', label: 'Dorm bed · 1 night', kind: 'booking', priceDollars: 25, detail: 'Shared dormitory bed' }],
    'amusement-park': [{ id: 'park-entry', label: 'Day entry', kind: 'ticket', priceDollars: 35, detail: 'Full-day park access' }],
    'petrol-pump': [{ id: 'fill-up', label: 'Fill up', kind: 'fuel', priceDollars: 0, detail: 'Refuel a vehicle parked close by' }],
    'petrol-station': [{ id: 'fill-up', label: 'Fill up', kind: 'fuel', priceDollars: 0, detail: 'Refuel a vehicle parked close by' }],
    'ev-charging': [{ id: 'charge', label: 'Charge', kind: 'fuel', priceDollars: 0, detail: 'Top up a vehicle parked close by' }],
    'car-wash': [{ id: 'wash', label: 'Car wash', kind: 'wash', priceDollars: 12, detail: 'Wash the nearest vehicle' }],
    'car-service': [{ id: 'repair', label: 'Service and repair', kind: 'repair', priceDollars: 0, detail: 'Restore the nearest vehicle to full condition' }],
    garage: [{ id: 'repair', label: 'Service and repair', kind: 'repair', priceDollars: 0, detail: 'Restore the nearest vehicle to full condition' }],
    'police-station': [
        { id: 'clearance', label: 'Police clearance certificate', kind: 'document', priceDollars: 15, detail: 'Official record of no pending matters' },
        { id: 'clear-wanted', label: 'Clear wanted level', kind: 'clear-wanted', priceDollars: 100, detail: 'Settle a wanted level with the station' },
        { id: 'pay-fine', label: 'Pay outstanding fines', kind: 'fine', priceDollars: 0, detail: 'Clear unpaid police fines' },
    ],
    'police-hq': [
        { id: 'clearance', label: 'Police clearance certificate', kind: 'document', priceDollars: 15, detail: 'Official record of no pending matters' },
        { id: 'clear-wanted', label: 'Clear wanted level', kind: 'clear-wanted', priceDollars: 100, detail: 'Settle a wanted level with headquarters' },
        { id: 'pay-fine', label: 'Pay outstanding fines', kind: 'fine', priceDollars: 0, detail: 'Clear unpaid police fines' },
    ],
    'government-office': [{ id: 'driving-licence', label: 'Driving licence', kind: 'document', priceDollars: 25, detail: 'Learner and full licence' }],
    'govt-service-centre': [{ id: 'driving-licence', label: 'Driving licence', kind: 'document', priceDollars: 25, detail: 'Learner and full licence' }],
    'rto-office': [{ id: 'driving-licence', label: 'Driving licence', kind: 'document', priceDollars: 25, detail: 'Learner and full licence' }],
    'passport-office': [{ id: 'passport', label: 'Passport application', kind: 'document', priceDollars: 60, detail: 'Standard passport, 10-year validity' }],
    court: [
        { id: 'case-record', label: 'Case record copy', kind: 'document', priceDollars: 5, detail: 'Certified copy of a public court record' },
        { id: 'pay-fine', label: 'Pay outstanding fines', kind: 'fine', priceDollars: 0, detail: 'Clear unpaid police fines at court' },
    ],
};
const EXTRA_SERVICES: Record<string, ServiceDef[]> = {
    'air-cargo-terminal': [
        { id: 'air-cargo-terminal-1', label: 'Cargo booking', kind: 'booking', priceDollars: 220, detail: 'Space on the next flight' },
        { id: 'air-cargo-terminal-2', label: 'Customs clearance', kind: 'document', priceDollars: 40, detail: 'Clearance paperwork' },
    ],
    'air-traffic-control': [
        { id: 'air-traffic-control-1', label: 'Observation gallery', kind: 'ticket', priceDollars: 12, detail: 'Visitor gallery over the apron' },
        { id: 'air-traffic-control-2', label: 'Briefing tour', kind: 'booking', priceDollars: 25, detail: 'Talk with a controller' },
    ],
    'aircraft-hangar': [
        { id: 'aircraft-hangar-1', label: 'Aircraft inspection', kind: 'booking', priceDollars: 400, detail: 'Scheduled check slot' },
        { id: 'aircraft-hangar-2', label: 'Hangar tour', kind: 'ticket', priceDollars: 20, detail: 'Guided walk through the hangar' },
    ],
    'airport-ground-ops': [
        { id: 'airport-ground-ops-1', label: 'Ground operations tour', kind: 'ticket', priceDollars: 15, detail: 'Apron viewing from the control room' },
        { id: 'airport-ground-ops-2', label: 'Charter coordination', kind: 'booking', priceDollars: 200, detail: 'Ground handling for a charter flight' },
    ],
    'ambulance-station': [
        { id: 'ambulance-station-1', label: 'Ambulance callout', kind: 'ticket', priceDollars: 80, detail: 'Dispatch to an address' },
        { id: 'ambulance-station-2', label: 'Standby cover', kind: 'booking', priceDollars: 500, detail: 'Event medical cover for a day' },
    ],
    'animal-hospital': [
        { id: 'animal-hospital-1', label: 'Emergency animal care', kind: 'booking', priceDollars: 90, detail: 'Urgent treatment slot' },
        { id: 'animal-hospital-2', label: 'Surgery booking', kind: 'booking', priceDollars: 200, detail: 'Operating theatre slot' },
    ],
    'apartment': [
        { id: 'apartment-1', label: 'Apartment viewing', kind: 'booking', priceDollars: 5, detail: 'Guided viewing of a unit' },
        { id: 'apartment-2', label: 'Pay monthly rent', kind: 'document', priceDollars: 850, detail: 'Rent receipt for the flat' },
    ],
    'art-gallery': [
        { id: 'art-gallery-1', label: 'Gallery entry', kind: 'ticket', priceDollars: 12, detail: 'All galleries, one visit' },
        { id: 'art-gallery-2', label: 'Private viewing', kind: 'booking', priceDollars: 60, detail: 'Viewing for a small group' },
    ],
    'arts-science-college': [
        { id: 'arts-science-college-1', label: 'Lab access', kind: 'booking', priceDollars: 12, detail: 'Supervised lab session' },
        { id: 'arts-science-college-2', label: 'Art class', kind: 'booking', priceDollars: 25, detail: 'Studio class with a tutor' },
    ],
    'atm': [
        { id: 'atm-1', label: 'Cash withdrawal', kind: 'ticket', priceDollars: 2, detail: 'Withdrawal fee per transaction' },
        { id: 'atm-2', label: 'Balance check', kind: 'document', priceDollars: 1, detail: 'Printed balance slip' },
    ],
    'auto-stand': [
        { id: 'auto-stand-1', label: 'Auto-rickshaw fare', kind: 'ticket', priceDollars: 8, detail: 'Short local trip' },
    ],
    'bank': [
        { id: 'bank-1', label: 'Open an account', kind: 'document', priceDollars: 25, detail: 'Current account, card issued today' },
        { id: 'bank-2', label: 'Loan application', kind: 'document', priceDollars: 50, detail: 'Application fee, decision in a week' },
        { id: 'bank-3', label: 'Currency exchange', kind: 'ticket', priceDollars: 3, detail: 'Exchange fee per transaction' },
    ],
    'bike-showroom': [
        { id: 'bike-showroom-1', label: 'Test ride', kind: 'booking', priceDollars: 10, detail: 'Twenty-minute ride' },
        { id: 'bike-showroom-2', label: 'Bike service', kind: 'booking', priceDollars: 60, detail: 'Full service and check' },
    ],
    'blood-bank': [
        { id: 'blood-bank-1', label: 'Blood test registration', kind: 'booking', priceDollars: 5, detail: 'Donor screening appointment' },
        { id: 'blood-bank-2', label: 'Blood request', kind: 'document', priceDollars: 20, detail: 'Request for blood for a patient' },
    ],
    'botanical-garden': [
        { id: 'botanical-garden-1', label: 'Garden entry', kind: 'ticket', priceDollars: 9, detail: 'All glasshouses and gardens' },
        { id: 'botanical-garden-2', label: 'Guided botany tour', kind: 'booking', priceDollars: 18, detail: 'Hour with a botanist' },
    ],
    'bus-depot': [
        { id: 'bus-depot-1', label: 'Fleet tour', kind: 'ticket', priceDollars: 6, detail: 'Walk round the bus bays' },
        { id: 'bus-depot-2', label: 'Bus charter', kind: 'booking', priceDollars: 240, detail: 'Coach and driver for a day' },
    ],
    'bus-stop': [
        { id: 'bus-stop-1', label: 'Bus fare', kind: 'ticket', priceDollars: 2, detail: 'Single journey' },
        { id: 'bus-stop-2', label: 'Day pass', kind: 'ticket', priceDollars: 6, detail: 'Unlimited rides for the day' },
    ],
    'car-rental': [
        { id: 'car-rental-1', label: 'Car hire by the day', kind: 'booking', priceDollars: 70, detail: 'Mid-size car, one day' },
        { id: 'car-rental-2', label: 'Chauffeur hire', kind: 'booking', priceDollars: 150, detail: 'Driver for half a day' },
    ],
    'car-showroom': [
        { id: 'car-showroom-1', label: 'Test drive', kind: 'booking', priceDollars: 10, detail: 'Twenty-minute drive' },
        { id: 'car-showroom-2', label: 'Finance consultation', kind: 'booking', priceDollars: 20, detail: 'Advice on car finance' },
    ],
    'cemetery': [
        { id: 'cemetery-1', label: 'Plot booking', kind: 'document', priceDollars: 300, detail: 'Reserved plot for a family' },
        { id: 'cemetery-2', label: 'Memorial flowers', kind: 'ticket', priceDollars: 15, detail: 'Flowers placed at a grave' },
    ],
    'cinema': [
        { id: 'cinema-1', label: 'Movie ticket', kind: 'ticket', priceDollars: 14, detail: 'One seat, next screening' },
        { id: 'cinema-2', label: 'Private screening', kind: 'booking', priceDollars: 150, detail: 'Whole auditorium for a film' },
    ],
    'clinic': [
        { id: 'clinic-1', label: 'GP appointment', kind: 'booking', priceDollars: 40, detail: 'Consultation with a doctor' },
        { id: 'clinic-2', label: 'Vaccination', kind: 'booking', priceDollars: 25, detail: 'Walk-in vaccination' },
    ],
    'clothing-store': [
        { id: 'clothing-store-1', label: 'Personal styling', kind: 'booking', priceDollars: 40, detail: 'Styling session in a fitting room' },
        { id: 'clothing-store-2', label: 'Alteration service', kind: 'ticket', priceDollars: 15, detail: 'Hemming and fitting changes' },
    ],
    'club': [
        { id: 'club-1', label: 'Cover charge', kind: 'ticket', priceDollars: 15, detail: 'Entry for the night' },
        { id: 'club-2', label: 'VIP table', kind: 'booking', priceDollars: 120, detail: 'Table with bottle service' },
    ],
    'coaching-centre': [
        { id: 'coaching-centre-1', label: 'Mock test', kind: 'ticket', priceDollars: 10, detail: 'Timed practice paper' },
        { id: 'coaching-centre-2', label: 'Coaching seat', kind: 'booking', priceDollars: 90, detail: 'One month of classes' },
    ],
    'community-centre': [
        { id: 'community-centre-1', label: 'Class enrolment', kind: 'booking', priceDollars: 15, detail: 'Enrol in a weekly class' },
        { id: 'community-centre-2', label: 'Room hire', kind: 'booking', priceDollars: 35, detail: 'Hall for a private event' },
    ],
    'convention-centre': [
        { id: 'convention-centre-1', label: 'Exhibition entry', kind: 'ticket', priceDollars: 25, detail: 'Day pass to all halls' },
        { id: 'convention-centre-2', label: 'Exhibition stand booking', kind: 'booking', priceDollars: 300, detail: 'Three-day stand in the main hall' },
    ],
    'corporate-office': [
        { id: 'corporate-office-1', label: 'Meeting room hire', kind: 'booking', priceDollars: 60, detail: 'Boardroom for two hours' },
        { id: 'corporate-office-2', label: 'Visitor pass', kind: 'ticket', priceDollars: 5, detail: 'Access for one day' },
    ],
    'courier-office': [
        { id: 'courier-office-1', label: 'Parcel dispatch', kind: 'ticket', priceDollars: 12, detail: 'Standard courier, city' },
        { id: 'courier-office-2', label: 'Express delivery', kind: 'ticket', priceDollars: 35, detail: 'Same-day delivery' },
    ],
    'coworking-space': [
        { id: 'coworking-space-1', label: 'Day desk pass', kind: 'booking', priceDollars: 20, detail: 'Desk, Wi-Fi and coffee for a day' },
        { id: 'coworking-space-2', label: 'Meeting room hire', kind: 'booking', priceDollars: 45, detail: 'Room for one hour' },
    ],
    'data-center': [
        { id: 'data-center-1', label: 'Visitor tour', kind: 'ticket', priceDollars: 10, detail: 'Guided tour of the data halls' },
        { id: 'data-center-2', label: 'Network access request', kind: 'document', priceDollars: 35, detail: 'Approved access for a business' },
    ],
    'dental-hospital': [
        { id: 'dental-hospital-1', label: 'Dental check-up', kind: 'booking', priceDollars: 35, detail: 'Examination and clean' },
        { id: 'dental-hospital-2', label: 'Implant consultation', kind: 'booking', priceDollars: 200, detail: 'Assessment for an implant' },
    ],
    'desalination-plant': [
        { id: 'desalination-plant-1', label: 'Plant tour', kind: 'ticket', priceDollars: 8, detail: 'Membrane hall and intake' },
        { id: 'desalination-plant-2', label: 'Bulk water order', kind: 'booking', priceDollars: 40, detail: 'Tanker delivery' },
    ],
    'diagnostic-lab': [
        { id: 'diagnostic-lab-1', label: 'Blood test', kind: 'booking', priceDollars: 25, detail: 'Sample taken on site' },
        { id: 'diagnostic-lab-2', label: 'Scan booking', kind: 'booking', priceDollars: 120, detail: 'Imaging appointment' },
    ],
    'disaster-management': [
        { id: 'disaster-management-1', label: 'Drill registration', kind: 'booking', priceDollars: 15, detail: 'Place on a community drill' },
        { id: 'disaster-management-2', label: 'Emergency briefing', kind: 'document', priceDollars: 5, detail: 'Printed safety guide for the household' },
    ],
    'driving-test-centre': [
        { id: 'driving-test-centre-1', label: 'Driving test', kind: 'booking', priceDollars: 35, detail: 'Practical test slot' },
        { id: 'driving-test-centre-2', label: 'Learner lesson', kind: 'booking', priceDollars: 25, detail: 'Forty-five-minute lesson' },
    ],
    'electricity-substation': [
        { id: 'electricity-substation-1', label: 'Substation tour', kind: 'ticket', priceDollars: 2, detail: 'Transformer hall, viewing gallery' },
        { id: 'electricity-substation-2', label: 'Outage report', kind: 'document', priceDollars: 2, detail: 'Log a power cut in your street' },
    ],
    'electronics-shop': [
        { id: 'electronics-shop-1', label: 'Device set-up', kind: 'booking', priceDollars: 25, detail: 'Set-up and data transfer' },
        { id: 'electronics-shop-2', label: 'Extended warranty', kind: 'document', priceDollars: 40, detail: 'Two-year cover on any device' },
    ],
    'emergency-care': [
        { id: 'emergency-care-1', label: 'Emergency treatment', kind: 'ticket', priceDollars: 60, detail: 'Assessment and first treatment' },
        { id: 'emergency-care-2', label: 'Emergency visit registration', kind: 'booking', priceDollars: 5, detail: 'Triage registration' },
    ],
    'engineering-college': [
        { id: 'engineering-college-1', label: 'Lab session', kind: 'booking', priceDollars: 10, detail: 'Supervised lab time' },
        { id: 'engineering-college-2', label: 'Campus tour', kind: 'ticket', priceDollars: 3, detail: 'Guided walk round the campus' },
    ],
    'entertainment-complex': [
        { id: 'entertainment-complex-1', label: 'Arcade pass', kind: 'ticket', priceDollars: 12, detail: 'Unlimited play for the afternoon' },
        { id: 'entertainment-complex-2', label: 'Party room', kind: 'booking', priceDollars: 80, detail: 'Private room for two hours' },
    ],
    'event-venue': [
        { id: 'event-venue-1', label: 'Event hire', kind: 'booking', priceDollars: 500, detail: 'Hall for an evening event' },
        { id: 'event-venue-2', label: 'Event ticket', kind: 'ticket', priceDollars: 35, detail: 'Entry to a booked event' },
    ],
    'factory': [
        { id: 'factory-1', label: 'Factory tour', kind: 'ticket', priceDollars: 10, detail: 'Production floor, guided' },
        { id: 'factory-2', label: 'Bulk order enquiry', kind: 'booking', priceDollars: 500, detail: 'Quote for a production run' },
    ],
    'ferry-terminal': [
        { id: 'ferry-terminal-1', label: 'Ferry fare', kind: 'ticket', priceDollars: 12, detail: 'Passenger crossing' },
        { id: 'ferry-terminal-2', label: 'Vehicle ferry', kind: 'ticket', priceDollars: 45, detail: 'Car and driver crossing' },
    ],
    'festival-grounds': [
        { id: 'festival-grounds-1', label: 'Festival pass', kind: 'ticket', priceDollars: 30, detail: 'Entry for one day' },
        { id: 'festival-grounds-2', label: 'Stall booking', kind: 'booking', priceDollars: 150, detail: 'Pitch for a vendor for the event' },
    ],
    'financial-institution': [
        { id: 'financial-institution-1', label: 'Investment consultation', kind: 'booking', priceDollars: 75, detail: 'One-to-one with an adviser' },
        { id: 'financial-institution-2', label: 'Account opening', kind: 'document', priceDollars: 25, detail: 'Business account application' },
    ],
    'fire-station': [
        { id: 'fire-station-1', label: 'Fire safety inspection', kind: 'booking', priceDollars: 30, detail: 'Inspection for a shop or home' },
        { id: 'fire-station-2', label: 'Fire safety course', kind: 'booking', priceDollars: 45, detail: 'Half-day course for staff' },
    ],
    'furniture-store': [
        { id: 'furniture-store-1', label: 'Design visit', kind: 'booking', priceDollars: 30, detail: 'In-home design consultation' },
        { id: 'furniture-store-2', label: 'Delivery and assembly', kind: 'booking', priceDollars: 60, detail: 'Delivered and built on site' },
    ],
    'gaming-centre': [
        { id: 'gaming-centre-1', label: 'Arcade credits', kind: 'ticket', priceDollars: 10, detail: 'Credits for the machines' },
        { id: 'gaming-centre-2', label: 'Tournament entry', kind: 'booking', priceDollars: 25, detail: 'Entry to the weekend tournament' },
    ],
    'garden': [
        { id: 'garden-1', label: 'Guided garden tour', kind: 'ticket', priceDollars: 8, detail: 'Walk with a horticulturist' },
        { id: 'garden-2', label: 'Photography permit', kind: 'document', priceDollars: 15, detail: 'Commercial shoot permit for the day' },
    ],
    'gas-depot': [
        { id: 'gas-depot-1', label: 'Safety inspection', kind: 'booking', priceDollars: 50, detail: 'Inspection of a gas installation' },
        { id: 'gas-depot-2', label: 'Connection request', kind: 'document', priceDollars: 30, detail: 'Request for a new supply' },
    ],
    'gated-community': [
        { id: 'gated-community-1', label: 'Visitor pass', kind: 'ticket', priceDollars: 3, detail: 'Access for one day' },
        { id: 'gated-community-2', label: 'Clubhouse hire', kind: 'booking', priceDollars: 60, detail: 'Clubhouse for an evening' },
    ],
    'government-hospital': [
        { id: 'government-hospital-1', label: 'Outpatient registration', kind: 'booking', priceDollars: 5, detail: 'Register for a clinic slot' },
        { id: 'government-hospital-2', label: 'Emergency consultation', kind: 'booking', priceDollars: 30, detail: 'Same-day specialist review' },
    ],
    'gym': [
        { id: 'gym-1', label: 'Day pass', kind: 'ticket', priceDollars: 12, detail: 'Gym floor and pool, one day' },
        { id: 'gym-2', label: 'Personal training session', kind: 'booking', priceDollars: 40, detail: 'One-hour session with a trainer' },
    ],
    'heritage-quarter': [
        { id: 'heritage-quarter-1', label: 'Walking tour', kind: 'ticket', priceDollars: 10, detail: 'Two-hour tour of the quarter' },
        { id: 'heritage-quarter-2', label: 'Craft workshop', kind: 'booking', priceDollars: 30, detail: 'Traditional craft session' },
    ],
    'heritage-site': [
        { id: 'heritage-site-1', label: 'Guided heritage tour', kind: 'ticket', priceDollars: 12, detail: 'Hour-long walk with a guide' },
        { id: 'heritage-site-2', label: 'Archive visit', kind: 'ticket', priceDollars: 6, detail: 'Historic documents room' },
    ],
    'housing-society': [
        { id: 'housing-society-1', label: 'Community hall booking', kind: 'booking', priceDollars: 30, detail: 'Hall for a family event' },
        { id: 'housing-society-2', label: 'Guest pass', kind: 'ticket', priceDollars: 3, detail: 'Visitor access for one day' },
    ],
    'individual-house': [
        { id: 'individual-house-1', label: 'Tea with the family', kind: 'booking', priceDollars: 10, detail: 'Sit down with the residents' },
        { id: 'individual-house-2', label: 'Home grocery delivery', kind: 'booking', priceDollars: 15, detail: 'Resident restocks the kitchen' },
    ],
    'industrial-estate': [
        { id: 'industrial-estate-1', label: 'Unit viewing', kind: 'booking', priceDollars: 10, detail: 'Guided look at a vacant unit' },
        { id: 'industrial-estate-2', label: 'Factory visit', kind: 'ticket', priceDollars: 15, detail: 'Walkthrough of working units' },
    ],
    'international-school': [
        { id: 'international-school-1', label: 'Admission enquiry', kind: 'document', priceDollars: 40, detail: 'Application pack and interview' },
        { id: 'international-school-2', label: 'Campus visit', kind: 'ticket', priceDollars: 5, detail: 'Guided tour for families' },
    ],
    'interstate-bus-terminal': [
        { id: 'interstate-bus-terminal-1', label: 'Intercity ticket', kind: 'ticket', priceDollars: 22, detail: 'Coach seat to the next city' },
        { id: 'interstate-bus-terminal-2', label: 'Luggage storage', kind: 'ticket', priceDollars: 5, detail: 'Locker for one day' },
    ],
    'it-park': [
        { id: 'it-park-1', label: 'Office day pass', kind: 'booking', priceDollars: 25, detail: 'Desk and meeting access for a day' },
        { id: 'it-park-2', label: 'Server room tour', kind: 'ticket', priceDollars: 10, detail: 'Guided tour of the machine room' },
    ],
    'laundry': [
        { id: 'laundry-1', label: 'Dry clean', kind: 'ticket', priceDollars: 12, detail: 'Per garment' },
        { id: 'laundry-2', label: 'Wash and fold', kind: 'ticket', priceDollars: 8, detail: 'Per load, next-day' },
    ],
    'library': [
        { id: 'library-1', label: 'Library card', kind: 'document', priceDollars: 10, detail: 'Membership for one year' },
        { id: 'library-2', label: 'Study room booking', kind: 'booking', priceDollars: 6, detail: 'Quiet room for two hours' },
        { id: 'library-3', label: 'Archive access', kind: 'ticket', priceDollars: 3, detail: 'Reference collection, reading room' },
    ],
    'lighthouse': [
        { id: 'lighthouse-1', label: 'Lighthouse climb', kind: 'ticket', priceDollars: 8, detail: 'Climb to the lantern room' },
        { id: 'lighthouse-2', label: 'Sunset booking', kind: 'booking', priceDollars: 22, detail: 'Reserved gallery space at sunset' },
    ],
    'maintenance-depot': [
        { id: 'maintenance-depot-1', label: 'Municipal work request', kind: 'document', priceDollars: 15, detail: 'Request for road or park repair' },
        { id: 'maintenance-depot-2', label: 'Equipment hire', kind: 'booking', priceDollars: 40, detail: 'Hire of a municipal machine for a day' },
    ],
    'marina': [
        { id: 'marina-1', label: 'Berth rental', kind: 'booking', priceDollars: 90, detail: 'Mooring for one week' },
        { id: 'marina-2', label: 'Boat rental', kind: 'booking', priceDollars: 120, detail: 'Half-day boat hire' },
    ],
    'monument': [
        { id: 'monument-1', label: 'Guided monument tour', kind: 'ticket', priceDollars: 5, detail: 'Walk with a historian' },
        { id: 'monument-2', label: 'Memorial plaque', kind: 'document', priceDollars: 20, detail: 'Engraved plaque for a donor' },
    ],
    'motorcycle-rental': [
        { id: 'motorcycle-rental-1', label: 'Scooter hire', kind: 'booking', priceDollars: 18, detail: 'Half-day scooter hire' },
        { id: 'motorcycle-rental-2', label: 'Helmet hire', kind: 'ticket', priceDollars: 2, detail: 'Helmet for the ride' },
    ],
    'multispeciality-hospital': [
        { id: 'multispeciality-hospital-1', label: 'Specialist consultation', kind: 'booking', priceDollars: 90, detail: 'Review by a specialist' },
        { id: 'multispeciality-hospital-2', label: 'Surgery consultation', kind: 'booking', priceDollars: 150, detail: 'Pre-operative assessment' },
    ],
    'municipal-corporation': [
        { id: 'municipal-corporation-1', label: 'Civic permit', kind: 'document', priceDollars: 15, detail: 'Permit for building works' },
        { id: 'municipal-corporation-2', label: 'Property tax payment', kind: 'document', priceDollars: 200, detail: 'Annual property tax receipt' },
    ],
    'museum': [
        { id: 'museum-1', label: 'Museum admission', kind: 'ticket', priceDollars: 15, detail: 'Full galleries, one visit' },
        { id: 'museum-2', label: 'Guided tour', kind: 'booking', priceDollars: 25, detail: 'Forty-minute curator tour' },
        { id: 'museum-3', label: 'Hands-on workshop', kind: 'booking', priceDollars: 30, detail: 'Build a model of the city' },
    ],
    'ngo': [
        { id: 'ngo-1', label: 'Donation receipt', kind: 'document', priceDollars: 5, detail: 'Receipt for any donation' },
        { id: 'ngo-2', label: 'Volunteer registration', kind: 'document', priceDollars: 1, detail: 'Registration as a volunteer' },
    ],
    'park': [
        { id: 'park-1', label: 'Pedal-boat hire', kind: 'booking', priceDollars: 12, detail: 'Hourly hire on the lake' },
        { id: 'park-2', label: 'Outdoor fitness class', kind: 'booking', priceDollars: 8, detail: 'Morning group session' },
        { id: 'park-3', label: 'Guided nature walk', kind: 'ticket', priceDollars: 5, detail: 'Walk with a park ranger' },
    ],
    'parking-building': [
        { id: 'parking-building-1', label: 'Hourly parking', kind: 'ticket', priceDollars: 4, detail: 'Pay on exit' },
        { id: 'parking-building-2', label: 'Monthly parking pass', kind: 'document', priceDollars: 60, detail: 'Reserved bay, one month' },
    ],
    'pet-shop': [
        { id: 'pet-shop-1', label: 'Pet grooming', kind: 'booking', priceDollars: 25, detail: 'Bath, brush and nails' },
        { id: 'pet-shop-2', label: 'Adoption fee', kind: 'document', priceDollars: 40, detail: 'Adoption paperwork and vaccination card' },
    ],
    'pg-accommodation': [
        { id: 'pg-accommodation-1', label: 'Bed for one night', kind: 'booking', priceDollars: 35, detail: 'Shared room, bed and breakfast' },
        { id: 'pg-accommodation-2', label: 'Weekly bed', kind: 'booking', priceDollars: 200, detail: 'Seven nights in a shared room' },
    ],
    'pharmacy': [
        { id: 'pharmacy-1', label: 'Prescription dispensing', kind: 'ticket', priceDollars: 12, detail: 'Collect a prescription' },
        { id: 'pharmacy-2', label: 'Health check', kind: 'booking', priceDollars: 15, detail: 'Blood pressure and advice' },
    ],
    'playground': [
        { id: 'playground-1', label: 'Playground entry', kind: 'ticket', priceDollars: 2, detail: 'Play area for children' },
        { id: 'playground-2', label: 'Party booking', kind: 'booking', priceDollars: 40, detail: 'Table and play area for an hour' },
    ],
    'post-office': [
        { id: 'post-office-1', label: 'Parcel sending', kind: 'ticket', priceDollars: 9, detail: 'Post a parcel within the city' },
        { id: 'post-office-2', label: 'Stamps', kind: 'ticket', priceDollars: 1, detail: 'Postage stamp' },
    ],
    'power-station': [
        { id: 'power-station-1', label: 'Plant tour', kind: 'ticket', priceDollars: 12, detail: 'Turbine hall and control room' },
        { id: 'power-station-2', label: 'Energy contract enquiry', kind: 'document', priceDollars: 50, detail: 'Quote for a commercial supply' },
    ],
    'preschool': [
        { id: 'preschool-1', label: 'Enrolment', kind: 'document', priceDollars: 150, detail: 'Registration and first term fee' },
        { id: 'preschool-2', label: 'Trial day', kind: 'booking', priceDollars: 10, detail: 'One morning with the children' },
    ],
    'private-hospital': [
        { id: 'private-hospital-1', label: 'Private ward', kind: 'booking', priceDollars: 200, detail: 'Single room per night' },
        { id: 'private-hospital-2', label: 'Private consultation', kind: 'booking', priceDollars: 60, detail: 'Consultation with a specialist' },
    ],
    'promenade': [
        { id: 'promenade-1', label: 'Promenade walking tour', kind: 'ticket', priceDollars: 5, detail: 'Guided walk along the waterfront' },
        { id: 'promenade-2', label: 'Bike hire', kind: 'booking', priceDollars: 12, detail: 'Hire for an hour' },
    ],
    'public-toilet': [
        { id: 'public-toilet-1', label: 'Restroom access', kind: 'ticket', priceDollars: 1, detail: 'Clean facilities, one visit' },
        { id: 'public-toilet-2', label: 'Shower', kind: 'ticket', priceDollars: 3, detail: 'Hot shower and towel' },
    ],
    'race-track': [
        { id: 'race-track-1', label: 'Track day entry', kind: 'booking', priceDollars: 60, detail: 'Drive the circuit for an hour' },
        { id: 'race-track-2', label: 'Spectator ticket', kind: 'ticket', priceDollars: 15, detail: 'Grandstand seat for the day' },
    ],
    'research-institution': [
        { id: 'research-institution-1', label: 'Research visit', kind: 'booking', priceDollars: 20, detail: 'Lab visit with a researcher' },
        { id: 'research-institution-2', label: 'Data report', kind: 'document', priceDollars: 75, detail: 'Summary report on request' },
    ],
    'reservoir-dam': [
        { id: 'reservoir-dam-1', label: 'Dam viewing walk', kind: 'ticket', priceDollars: 5, detail: 'Viewing path on the crest' },
        { id: 'reservoir-dam-2', label: 'Water permit', kind: 'document', priceDollars: 25, detail: 'Permit for a construction site' },
    ],
    'residential-street': [
        { id: 'residential-street-1', label: 'Neighbourhood walking tour', kind: 'ticket', priceDollars: 6, detail: 'Guided walk past the homes' },
    ],
    'residential-tower': [
        { id: 'residential-tower-1', label: 'Amenity booking', kind: 'booking', priceDollars: 25, detail: 'Gym or lounge slot for residents' },
        { id: 'residential-tower-2', label: 'Parcel pickup', kind: 'document', priceDollars: 2, detail: 'Collection from concierge' },
    ],
    'rest-plaza': [
        { id: 'rest-plaza-1', label: 'Truck parking', kind: 'booking', priceDollars: 8, detail: 'Overnight bay' },
        { id: 'rest-plaza-2', label: 'Shower', kind: 'ticket', priceDollars: 4, detail: 'Hot shower and towel' },
    ],
    'salon': [
        { id: 'salon-1', label: 'Haircut', kind: 'booking', priceDollars: 30, detail: 'Cut and style' },
        { id: 'salon-2', label: 'Colour treatment', kind: 'booking', priceDollars: 90, detail: 'Full colour service' },
    ],
    'school': [
        { id: 'school-1', label: 'Enrolment', kind: 'document', priceDollars: 120, detail: 'Application fee and admission forms' },
        { id: 'school-2', label: 'Sports day ticket', kind: 'ticket', priceDollars: 3, detail: 'Entry to the sports day' },
    ],
    'sewage-plant': [
        { id: 'sewage-plant-1', label: 'Plant tour', kind: 'ticket', priceDollars: 8, detail: 'Treatment stages' },
        { id: 'sewage-plant-2', label: 'Lab test request', kind: 'booking', priceDollars: 15, detail: 'Sample analysis for a business' },
    ],
    'shopping-complex': [
        { id: 'shopping-complex-1', label: 'Personal shopper', kind: 'booking', priceDollars: 30, detail: 'Hour with a shopping assistant' },
        { id: 'shopping-complex-2', label: 'Gift wrapping', kind: 'ticket', priceDollars: 4, detail: 'Wrapping at the customer desk' },
    ],
    'shopping-mall': [
        { id: 'shopping-mall-1', label: 'Gift wrapping', kind: 'ticket', priceDollars: 4, detail: 'Wrapping at the customer desk' },
        { id: 'shopping-mall-2', label: 'Personal shopper', kind: 'booking', priceDollars: 30, detail: 'Hour with a shopping assistant' },
    ],
    'showroom': [
        { id: 'showroom-1', label: 'Design consultation', kind: 'booking', priceDollars: 30, detail: 'One-to-one with a designer' },
        { id: 'showroom-2', label: 'Guided design walkthrough', kind: 'booking', priceDollars: 20, detail: 'Tour of the display rooms' },
    ],
    'software-company': [
        { id: 'software-company-1', label: 'Software demo', kind: 'booking', priceDollars: 15, detail: 'Product walkthrough with an engineer' },
        { id: 'software-company-2', label: 'Project consultation', kind: 'booking', priceDollars: 150, detail: 'Scoping session for a new build' },
    ],
    'solar-farm': [
        { id: 'solar-farm-1', label: 'Solar farm tour', kind: 'ticket', priceDollars: 6, detail: 'Walk the panel rows' },
        { id: 'solar-farm-2', label: 'Rooftop solar quote', kind: 'document', priceDollars: 20, detail: 'Survey and quote for a home' },
    ],
    'sports-complex': [
        { id: 'sports-complex-1', label: 'Court hire', kind: 'booking', priceDollars: 20, detail: 'Court for one hour' },
        { id: 'sports-complex-2', label: 'Team training slot', kind: 'booking', priceDollars: 35, detail: 'Two-hour block for a team' },
    ],
    'stadium': [
        { id: 'stadium-1', label: 'Match ticket', kind: 'ticket', priceDollars: 25, detail: 'Seat at the next match' },
        { id: 'stadium-2', label: 'Stadium tour', kind: 'ticket', priceDollars: 12, detail: 'Changing rooms and pitch side' },
    ],
    'swimming-pool': [
        { id: 'swimming-pool-1', label: 'Pool entry', kind: 'ticket', priceDollars: 6, detail: 'Lanes for one session' },
        { id: 'swimming-pool-2', label: 'Swim lesson', kind: 'booking', priceDollars: 25, detail: 'Half-hour lesson' },
    ],
    'taxi-stand': [
        { id: 'taxi-stand-1', label: 'District taxi fare', kind: 'ticket', priceDollars: 12, detail: 'Fixed fare across the district' },
        { id: 'taxi-stand-2', label: 'Airport transfer', kind: 'ticket', priceDollars: 45, detail: 'Pre-booked airport run' },
    ],
    'toll-plaza': [
        { id: 'toll-plaza-1', label: 'Toll payment', kind: 'ticket', priceDollars: 4, detail: 'Single crossing' },
        { id: 'toll-plaza-2', label: 'Toll pass', kind: 'document', priceDollars: 30, detail: 'Monthly pass for regular drivers' },
    ],
    'tourist-attraction': [
        { id: 'tourist-attraction-1', label: 'Aquarium entry', kind: 'ticket', priceDollars: 20, detail: 'Full aquarium, one visit' },
        { id: 'tourist-attraction-2', label: 'Tower climb', kind: 'ticket', priceDollars: 14, detail: 'Observation tower ascent' },
    ],
    'training-centre': [
        { id: 'training-centre-1', label: 'Coding course seat', kind: 'booking', priceDollars: 60, detail: 'One week, supervised labs' },
        { id: 'training-centre-2', label: 'Workshop ticket', kind: 'ticket', priceDollars: 20, detail: 'Single-day workshop' },
    ],
    'truck-terminal': [
        { id: 'truck-terminal-1', label: 'Freight load', kind: 'booking', priceDollars: 180, detail: 'Full truck load slot' },
        { id: 'truck-terminal-2', label: 'Driver rest room', kind: 'ticket', priceDollars: 5, detail: 'Bed and shower for one night' },
    ],
    'university': [
        { id: 'university-1', label: 'Course enrolment', kind: 'document', priceDollars: 80, detail: 'Enrolment for one semester' },
        { id: 'university-2', label: 'Lecture pass', kind: 'ticket', priceDollars: 5, detail: 'Attend an open lecture' },
        { id: 'university-3', label: 'University library card', kind: 'document', priceDollars: 10, detail: 'Borrowing rights for a year' },
    ],
    'vehicle-inspection': [
        { id: 'vehicle-inspection-1', label: 'Roadworthy inspection', kind: 'booking', priceDollars: 30, detail: 'Full vehicle check' },
        { id: 'vehicle-inspection-2', label: 'Emissions test', kind: 'booking', priceDollars: 20, detail: 'Emissions certificate' },
    ],
    'vehicle-rental': [
        { id: 'vehicle-rental-1', label: 'Car hire by the day', kind: 'booking', priceDollars: 55, detail: 'Standard car, one day' },
        { id: 'vehicle-rental-2', label: 'Insurance add-on', kind: 'document', priceDollars: 12, detail: 'Full-cover insurance for the hire' },
    ],
    'vehicle-showroom': [
        { id: 'vehicle-showroom-1', label: 'Test drive', kind: 'booking', priceDollars: 5, detail: 'Thirty-minute drive' },
        { id: 'vehicle-showroom-2', label: 'Vehicle consultation', kind: 'booking', priceDollars: 20, detail: 'Advice on models and finance' },
    ],
    'veterinary-clinic': [
        { id: 'veterinary-clinic-1', label: 'Vet check-up', kind: 'booking', priceDollars: 30, detail: 'Examination for one animal' },
        { id: 'veterinary-clinic-2', label: 'Vaccination', kind: 'booking', priceDollars: 25, detail: 'Vaccination appointment' },
    ],
    'viewpoint': [
        { id: 'viewpoint-1', label: 'Observation deck', kind: 'ticket', priceDollars: 6, detail: 'Panorama platform entry' },
        { id: 'viewpoint-2', label: 'Sunset booking', kind: 'booking', priceDollars: 18, detail: 'Reserved bench for sunset' },
    ],
    'villa': [
        { id: 'villa-1', label: 'Private villa tour', kind: 'booking', priceDollars: 40, detail: 'Guided walk through the villa' },
        { id: 'villa-2', label: 'Private dinner for two', kind: 'booking', priceDollars: 90, detail: 'Chef-prepared meal in the garden' },
    ],
    'warehouse': [
        { id: 'warehouse-1', label: 'Freight booking', kind: 'booking', priceDollars: 150, detail: 'Pallet space for one week' },
        { id: 'warehouse-2', label: 'Storage rental', kind: 'booking', priceDollars: 60, detail: 'Bay rental, monthly' },
    ],
    'waste-management': [
        { id: 'waste-management-1', label: 'Recycling tour', kind: 'ticket', priceDollars: 4, detail: 'Sorting line and compaction hall' },
        { id: 'waste-management-2', label: 'Bulk waste collection', kind: 'booking', priceDollars: 25, detail: 'Collection of large household items' },
    ],
    'waste-to-energy': [
        { id: 'waste-to-energy-1', label: 'Plant tour', kind: 'ticket', priceDollars: 8, detail: 'Incineration and energy hall' },
        { id: 'waste-to-energy-2', label: 'Waste drop-off', kind: 'booking', priceDollars: 12, detail: 'Scheduled drop-off slot' },
    ],
    'water-tank': [
        { id: 'water-tank-1', label: 'Water inspection request', kind: 'document', priceDollars: 10, detail: 'Inspection of your supply' },
    ],
    'water-taxi': [
        { id: 'water-taxi-1', label: 'Water taxi fare', kind: 'ticket', priceDollars: 9, detail: 'Single crossing' },
        { id: 'water-taxi-2', label: 'Private charter', kind: 'booking', priceDollars: 150, detail: 'Boat for one hour' },
    ],
    'water-treatment': [
        { id: 'water-treatment-1', label: 'Plant tour', kind: 'ticket', priceDollars: 8, detail: 'Filtration hall and control room' },
        { id: 'water-treatment-2', label: 'Water quality report', kind: 'document', priceDollars: 5, detail: 'Printed lab results for the district' },
    ],
};
export function servicesForSubType(subType: string): ServiceDef[] {
    return SERVICES[subType] ?? EXTRA_SERVICES[subType] ?? [];
}
export const METRES_PER_DIRT_POINT = 2000;
export const WAKE_HOUR = 7;
export function repairCostDollars(condition: number): number {
    return Math.ceil(Math.max(0, 100 - condition) * 0.5);
}
export function fuelCostDollars(level: number): number {
    return Math.ceil(Math.max(0, 100 - level) * 0.8);
}
export const METRES_PER_FUEL_PERCENT = 6000;
export const METRES_PER_CONDITION_POINT = 10000;
export function conditionSpeedFactor(condition: number): number {
    return 0.7 + 0.3 * (Math.max(0, Math.min(100, condition)) / 100);
}
export interface TicketRule {
    network: 'rail' | 'bus' | 'air' | 'venue';
    uses: number | null;
}
export const TICKET_RULES: Record<string, TicketRule> = {
    'rail-ticket': { network: 'rail', uses: 1 },
    'bus-ticket': { network: 'bus', uses: 1 },
    'flight-booking': { network: 'air', uses: 1 },
    'movie-ticket': { network: 'venue', uses: 1 },
    'theatre-ticket': { network: 'venue', uses: 1 },
    'park-entry': { network: 'venue', uses: null },
};
export const NETWORK_SUBTYPES: Record<'rail' | 'bus' | 'air', readonly string[]> = {
    rail: ['railway-station'],
    bus: ['bus-terminal'],
    air: ['airport'],
};
export const ADMISSION_WELLBEING_GAIN = 2;
