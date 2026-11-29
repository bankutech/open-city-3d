
export type PlaceCategoryId =
  | 'healthcare'
  | 'education'
  | 'commercial'
  | 'food-hospitality'
  | 'transportation'
  | 'government'
  | 'emergency'
  | 'entertainment'
  | 'recreation'
  | 'accommodation'
  | 'business-industry'
  | 'residential'
  | 'automotive'
  | 'public-utilities'
  | 'tourism'
  | 'other-services';

export type PlaceSubType =
  | 'government-hospital'
  | 'private-hospital'
  | 'multispeciality-hospital'
  | 'clinic'
  | 'dental-hospital'
  | 'pharmacy'
  | 'diagnostic-lab'
  | 'blood-bank'
  | 'university'
  | 'engineering-college'
  | 'arts-science-college'
  | 'school'
  | 'international-school'
  | 'preschool'
  | 'coaching-centre'
  | 'library'
  | 'research-institution'
  | 'training-centre'
  | 'shopping-mall'
  | 'supermarket'
  | 'departmental-store'
  | 'grocery-shop'
  | 'shopping-complex'
  | 'local-market'
  | 'clothing-store'
  | 'electronics-shop'
  | 'furniture-store'
  | 'showroom'
  | 'street-shop'
  | 'restaurant'
  | 'cafe'
  | 'bakery'
  | 'fast-food'
  | 'food-court'
  | 'street-food'
  | 'juice-shop'
  | 'tea-stall'
  | 'airport'
  | 'railway-station'
  | 'metro-station'
  | 'bus-terminal'
  | 'bus-stop'
  | 'auto-stand'
  | 'taxi-stand'
  | 'petrol-pump'
  | 'parking-building'
  | 'ferry-terminal'
  | 'vehicle-rental'
  | 'car-rental'
  | 'motorcycle-rental'
  | 'air-traffic-control'
  | 'aircraft-hangar'
  | 'air-cargo-terminal'
  | 'airport-ground-ops'
  | 'interstate-bus-terminal'
  | 'rest-plaza'
  | 'truck-terminal'
  | 'driving-test-centre'
  | 'vehicle-inspection'
  | 'marina'
  | 'water-taxi'
  | 'metro-depot'
  | 'bus-depot'
  | 'toll-plaza'
  | 'power-station'
  | 'solar-farm'
  | 'reservoir-dam'
  | 'sewage-plant'
  | 'waste-to-energy'
  | 'data-center'
  | 'desalination-plant'
  | 'gas-depot'
  | 'maintenance-depot'
  | 'heritage-quarter'
  | 'botanical-garden'
  | 'promenade'
  | 'lighthouse'
  | 'art-gallery'
  | 'festival-grounds'
  | 'government-office'
  | 'municipal-corporation'
  | 'post-office'
  | 'police-station'
  | 'police-hq'
  | 'court'
  | 'govt-service-centre'
  | 'passport-office'
  | 'rto-office'
  | 'fire-station'
  | 'ambulance-station'
  | 'emergency-care'
  | 'disaster-management'
  | 'cinema'
  | 'multiplex'
  | 'theatre'
  | 'gaming-centre'
  | 'entertainment-complex'
  | 'amusement-park'
  | 'club'
  | 'event-venue'
  | 'convention-centre'
  | 'park'
  | 'garden'
  | 'playground'
  | 'stadium'
  | 'sports-complex'
  | 'gym'
  | 'swimming-pool'
  | 'race-track'
  | 'hotel'
  | 'resort'
  | 'hostel'
  | 'pg-accommodation'
  | 'lodge'
  | 'guest-house'
  | 'it-park'
  | 'corporate-office'
  | 'software-company'
  | 'factory'
  | 'industrial-estate'
  | 'warehouse'
  | 'bank'
  | 'atm'
  | 'financial-institution'
  | 'coworking-space'
  | 'individual-house'
  | 'apartment'
  | 'gated-community'
  | 'villa'
  | 'residential-tower'
  | 'housing-society'
  | 'residential-street'
  | 'car-showroom'
  | 'bike-showroom'
  | 'vehicle-showroom'
  | 'garage'
  | 'car-service'
  | 'car-wash'
  | 'ev-charging'
  | 'water-treatment'
  | 'electricity-substation'
  | 'waste-management'
  | 'public-toilet'
  | 'water-tank'
  | 'cemetery'
  | 'tourist-attraction'
  | 'monument'
  | 'museum'
  | 'heritage-site'
  | 'viewpoint'
  | 'salon'
  | 'spa'
  | 'laundry'
  | 'animal-hospital'
  | 'veterinary-clinic'
  | 'pet-shop'
  | 'ngo'
  | 'courier-office'
  | 'community-centre';

export type FacilityArchKind =
  | 'hospital-tower'
  | 'clinic-pavilion'
  | 'academic-hall'
  | 'library-rotunda'
  | 'mall-atrium'
  | 'retail-shop'
  | 'local-market'
  | 'street-kiosk'
  | 'dining-bistro'
  | 'hotel-tower'
  | 'coastal-resort'
  | 'civic-colonnade'
  | 'police-fort'
  | 'fire-hall'
  | 'airport-hub'
  | 'rail-station'
  | 'metro-station'
  | 'transit-bay'
  | 'fuel-ev-canopy'
  | 'parking-deck'
  | 'auto-service'
  | 'car-wash-bay'
  | 'cinema-marquee'
  | 'theatre-hall'
  | 'club-lounge'
  | 'amusement-ride'
  | 'park-plaza'
  | 'playground-park'
  | 'stadium-arena'
  | 'aquatic-pool'
  | 'convention-hall'
  | 'suburban-villa'
  | 'apartment-midrise'
  | 'gated-enclave'
  | 'highrise-tower'
  | 'it-campus'
  | 'corporate-glass'
  | 'industrial-factory'
  | 'bank-classical'
  | 'water-tower'
  | 'substation-yard'
  | 'water-plant'
  | 'waste-depot'
  | 'memorial-cemetery'
  | 'monument-obelisk'
  | 'museum-heritage'
  | 'viewpoint-deck';

export interface PlaceCategoryMeta {
  id: PlaceCategoryId;
  label: string;
  shortLabel: string;
  color: string;
  badgeCode: string;
}

export const PLACE_CATEGORIES: readonly PlaceCategoryMeta[] = [
  { id: 'healthcare', label: 'Healthcare', shortLabel: 'Health', color: '#ef4444', badgeCode: 'H' },
  { id: 'education', label: 'Education', shortLabel: 'Edu', color: '#f59e0b', badgeCode: 'E' },
  { id: 'commercial', label: 'Shopping & Commercial', shortLabel: 'Shop', color: '#ec4899', badgeCode: 'S' },
  { id: 'food-hospitality', label: 'Food & Dining', shortLabel: 'Food', color: '#fb923c', badgeCode: 'F' },
  { id: 'transportation', label: 'Transportation', shortLabel: 'Transit', color: '#22d3ee', badgeCode: 'T' },
  { id: 'government', label: 'Government', shortLabel: 'Govt', color: '#60a5fa', badgeCode: 'G' },
  { id: 'emergency', label: 'Emergency Services', shortLabel: 'Emerg', color: '#f87171', badgeCode: '!' },
  { id: 'entertainment', label: 'Entertainment', shortLabel: 'Ent', color: '#a855f7', badgeCode: 'N' },
  { id: 'recreation', label: 'Recreation & Parks', shortLabel: 'Rec', color: '#10b981', badgeCode: 'P' },
  { id: 'accommodation', label: 'Accommodation', shortLabel: 'Stay', color: '#818cf8', badgeCode: 'A' },
  { id: 'business-industry', label: 'Business & Industry', shortLabel: 'Biz', color: '#38bdf8', badgeCode: 'B' },
  { id: 'residential', label: 'Residential Areas', shortLabel: 'Homes', color: '#4ade80', badgeCode: 'D' },
  { id: 'automotive', label: 'Automotive', shortLabel: 'Auto', color: '#f97316', badgeCode: 'C' },
  { id: 'public-utilities', label: 'Public Utilities', shortLabel: 'Util', color: '#94a3b8', badgeCode: 'U' },
  { id: 'tourism', label: 'Tourism & Heritage', shortLabel: 'Tour', color: '#fcd34d', badgeCode: 'M' },
  { id: 'other-services', label: 'Other Services', shortLabel: 'Svc', color: '#2dd4bf', badgeCode: 'V' },
] as const;

export const CATEGORY_MAP: Record<PlaceCategoryId, PlaceCategoryMeta> = Object.fromEntries(
  PLACE_CATEGORIES.map((c) => [c.id, c]),
) as Record<PlaceCategoryId, PlaceCategoryMeta>;

export interface SubTypeMeta {
  category: PlaceCategoryId;
  label: string;
  archKind: FacilityArchKind;
  defaultHours: string;
  defaultServices: readonly string[];
}

export const SUBTYPE_META: Record<PlaceSubType, SubTypeMeta> = {
  'government-hospital': {
    category: 'healthcare',
    label: 'Government Hospital',
    archKind: 'hospital-tower',
    defaultHours: '24 hours',
    defaultServices: ['General medicine', 'Emergency ward', 'Public OPD', 'Subsidized pharmacy'],
  },
  'private-hospital': {
    category: 'healthcare',
    label: 'Private Hospital',
    archKind: 'hospital-tower',
    defaultHours: '24 hours',
    defaultServices: ['Specialist consultation', 'Inpatient suites', 'Surgical theatres', 'Diagnostics'],
  },
  'multispeciality-hospital': {
    category: 'healthcare',
    label: 'Multi-Speciality Hospital',
    archKind: 'hospital-tower',
    defaultHours: '24 hours',
    defaultServices: ['Cardiology & Neurology', 'ICU & Trauma', 'Robotic surgery', '24x7 Pharmacy'],
  },
  clinic: {
    category: 'healthcare',
    label: 'Clinic & Medical Centre',
    archKind: 'clinic-pavilion',
    defaultHours: '08:00 – 21:00',
    defaultServices: ['General practice', 'Vaccinations', 'Primary care', 'Health checkups'],
  },
  'dental-hospital': {
    category: 'healthcare',
    label: 'Dental Hospital',
    archKind: 'clinic-pavilion',
    defaultHours: '09:00 – 20:30',
    defaultServices: ['Orthodontics', 'Dental implants', 'Oral surgery', 'Digital X-ray'],
  },
  pharmacy: {
    category: 'healthcare',
    label: 'Pharmacy & Medical Shop',
    archKind: 'retail-shop',
    defaultHours: '24 hours',
    defaultServices: ['Prescription medicines', 'OTC care', 'First-aid supplies', 'Cold-chain vaccines'],
  },
  'diagnostic-lab': {
    category: 'healthcare',
    label: 'Diagnostic Laboratory',
    archKind: 'clinic-pavilion',
    defaultHours: '06:30 – 20:00',
    defaultServices: ['Blood pathology', 'MRI & CT imaging', 'Ultrasound', 'Same-day reports'],
  },
  'blood-bank': {
    category: 'healthcare',
    label: 'Blood Bank',
    archKind: 'clinic-pavilion',
    defaultHours: '24 hours',
    defaultServices: ['Whole blood & platelets', 'Donor lounge', '24x7 emergency issue', 'Cross-matching'],
  },

  university: {
    category: 'education',
    label: 'University',
    archKind: 'academic-hall',
    defaultHours: '07:30 – 21:00',
    defaultServices: ['Undergraduate & PG degrees', 'Research labs', 'Central library', 'Lecture halls'],
  },
  'engineering-college': {
    category: 'education',
    label: 'Engineering College',
    archKind: 'academic-hall',
    defaultHours: '08:00 – 19:00',
    defaultServices: ['B.Tech & M.Tech labs', 'Robotics workshop', 'Computing cluster', 'Placement cell'],
  },
  'arts-science-college': {
    category: 'education',
    label: 'Arts & Science College',
    archKind: 'academic-hall',
    defaultHours: '08:00 – 18:00',
    defaultServices: ['Humanities & Sciences', 'Auditorium', 'Media studio', 'Student commons'],
  },
  school: {
    category: 'education',
    label: 'School',
    archKind: 'academic-hall',
    defaultHours: '07:45 – 15:30',
    defaultServices: ['K-12 classrooms', 'Science labs', 'Playground', 'School library'],
  },
  'international-school': {
    category: 'education',
    label: 'International School',
    archKind: 'academic-hall',
    defaultHours: '08:00 – 16:00',
    defaultServices: ['IB & Cambridge curricula', 'STEM studios', 'Sports grounds', 'Arts conservatory'],
  },
  preschool: {
    category: 'education',
    label: 'Preschool & Nursery',
    archKind: 'clinic-pavilion',
    defaultHours: '08:00 – 14:30',
    defaultServices: ['Montessori learning', 'Play therapy garden', 'Activity rooms', 'Child safety'],
  },
  'coaching-centre': {
    category: 'education',
    label: 'Coaching Centre',
    archKind: 'retail-shop',
    defaultHours: '07:00 – 21:00',
    defaultServices: ['Competitive exam prep', 'Test series', 'Doubt clinics', 'Study lounge'],
  },
  library: {
    category: 'education',
    label: 'Library',
    archKind: 'library-rotunda',
    defaultHours: '08:00 – 21:00',
    defaultServices: ['Print archives', 'Quiet reading dome', 'Digital terminals', 'Community study'],
  },
  'research-institution': {
    category: 'education',
    label: 'Research Institution',
    archKind: 'it-campus',
    defaultHours: '08:00 – 20:00',
    defaultServices: ['Applied AI & GIS research', 'Cleanrooms', 'Grant fellowships', 'Symposium hall'],
  },
  'training-centre': {
    category: 'education',
    label: 'Training Centre',
    archKind: 'corporate-glass',
    defaultHours: '08:30 – 19:30',
    defaultServices: ['Vocational skilling', 'Software bootcamps', 'Certification exams', 'Workshops'],
  },

  'shopping-mall': {
    category: 'commercial',
    label: 'Shopping Mall',
    archKind: 'mall-atrium',
    defaultHours: '10:00 – 22:00',
    defaultServices: ['Retail atrium', 'Flagship brands', 'Food court', 'Underground parking'],
  },
  supermarket: {
    category: 'commercial',
    label: 'Supermarket',
    archKind: 'mall-atrium',
    defaultHours: '07:00 – 22:30',
    defaultServices: ['Fresh produce', 'Pantry staples', 'Bakery & dairy', 'Express checkout'],
  },
  'departmental-store': {
    category: 'commercial',
    label: 'Departmental Store',
    archKind: 'mall-atrium',
    defaultHours: '09:30 – 21:30',
    defaultServices: ['Home goods', 'Apparel & beauty', 'Electronics counter', 'Customer desk'],
  },
  'grocery-shop': {
    category: 'commercial',
    label: 'Grocery Shop',
    archKind: 'retail-shop',
    defaultHours: '06:30 – 22:00',
    defaultServices: ['Daily essentials', 'Fresh vegetables', 'Dairy & snacks', 'Local delivery'],
  },
  'shopping-complex': {
    category: 'commercial',
    label: 'Shopping Complex',
    archKind: 'mall-atrium',
    defaultHours: '09:30 – 22:00',
    defaultServices: ['Boutique arcade', 'Tailoring & optics', 'Electronics', 'Cafes'],
  },
  'local-market': {
    category: 'commercial',
    label: 'Local Market',
    archKind: 'local-market',
    defaultHours: '06:00 – 21:00',
    defaultServices: ['Farmer stalls', 'Spices & flowers', 'Handicrafts', 'Fresh catch'],
  },
  'clothing-store': {
    category: 'commercial',
    label: 'Clothing Store',
    archKind: 'retail-shop',
    defaultHours: '10:00 – 21:30',
    defaultServices: ['Casual & formal wear', 'Tailoring studio', 'Seasonal collections'],
  },
  'electronics-shop': {
    category: 'commercial',
    label: 'Electronics Shop',
    archKind: 'retail-shop',
    defaultHours: '10:00 – 21:00',
    defaultServices: ['Laptops & phones', 'Smart home gear', 'Audio & displays', 'Repair desk'],
  },
  'furniture-store': {
    category: 'commercial',
    label: 'Furniture Store',
    archKind: 'mall-atrium',
    defaultHours: '10:00 – 20:30',
    defaultServices: ['Living & dining sets', 'Ergonomic desks', 'Custom timber', 'Home delivery'],
  },
  showroom: {
    category: 'commercial',
    label: 'Showroom',
    archKind: 'corporate-glass',
    defaultHours: '10:00 – 20:30',
    defaultServices: ['Design showcase', 'Lighting & interiors', 'Trade consultations'],
  },
  'street-shop': {
    category: 'commercial',
    label: 'Street Shop',
    archKind: 'street-kiosk',
    defaultHours: '07:00 – 22:00',
    defaultServices: ['Convenience items', 'Newspapers & stationery', 'Quick recharge'],
  },

  restaurant: {
    category: 'food-hospitality',
    label: 'Restaurant',
    archKind: 'dining-bistro',
    defaultHours: '11:30 – 23:30',
    defaultServices: ['Coastal cuisine', 'Family dining', 'Takeaway counter', 'Chef specials'],
  },
  cafe: {
    category: 'food-hospitality',
    label: 'Cafe',
    archKind: 'dining-bistro',
    defaultHours: '06:30 – 22:00',
    defaultServices: ['Artisan espresso', 'Cold brews', 'Pastries', 'Sidewalk seating'],
  },
  bakery: {
    category: 'food-hospitality',
    label: 'Bakery',
    archKind: 'dining-bistro',
    defaultHours: '06:00 – 21:30',
    defaultServices: ['Fresh sourdough', 'Celebration cakes', 'Warm croissants', 'Tea biscuits'],
  },
  'fast-food': {
    category: 'food-hospitality',
    label: 'Fast-Food Outlet',
    archKind: 'dining-bistro',
    defaultHours: '10:00 – 01:00',
    defaultServices: ['Quick-service counter', 'Burgers & wraps', 'Drive-up takeaway'],
  },
  'food-court': {
    category: 'food-hospitality',
    label: 'Food Court',
    archKind: 'mall-atrium',
    defaultHours: '10:30 – 23:00',
    defaultServices: ['12+ multi-cuisine kitchens', 'Shared plaza hall', 'Dessert bar'],
  },
  'street-food': {
    category: 'food-hospitality',
    label: 'Street-Food Vendor',
    archKind: 'street-kiosk',
    defaultHours: '16:00 – 23:30',
    defaultServices: ['Hot snacks', 'Chaat & grills', 'Fresh skewers', 'Quick takeaway'],
  },
  'juice-shop': {
    category: 'food-hospitality',
    label: 'Juice Shop',
    archKind: 'street-kiosk',
    defaultHours: '07:00 – 22:30',
    defaultServices: ['Cold-pressed juices', 'Tropical smoothies', 'Tender coconut', 'Fruit bowls'],
  },
  'tea-stall': {
    category: 'food-hospitality',
    label: 'Tea Stall',
    archKind: 'street-kiosk',
    defaultHours: '05:30 – 22:00',
    defaultServices: ['Masala chai', 'Filter coffee', 'Bun maska & samosas', 'Sidewalk bench'],
  },

  'government-office': {
    category: 'government',
    label: 'Government Office',
    archKind: 'civic-colonnade',
    defaultHours: '09:30 – 17:30 (Mon–Sat)',
    defaultServices: ['Public records', 'Revenue desk', 'Citizen grievance cell'],
  },
  'municipal-corporation': {
    category: 'government',
    label: 'Municipal Corporation',
    archKind: 'civic-colonnade',
    defaultHours: '09:00 – 18:00 (Mon–Sat)',
    defaultServices: ['City council chamber', 'Urban planning', 'Property tax', 'Sanitation'],
  },
  'post-office': {
    category: 'government',
    label: 'Post Office',
    archKind: 'civic-colonnade',
    defaultHours: '09:00 – 17:00 (Mon–Sat)',
    defaultServices: ['Speed Post & parcels', 'Savings desk', 'Stamps & philately'],
  },
  'police-station': {
    category: 'government',
    label: 'Police Station',
    archKind: 'police-fort',
    defaultHours: '24 hours',
    defaultServices: ['Emergency response', 'FIR & citizen desk', 'Neighborhood patrol'],
  },
  'police-hq': {
    category: 'government',
    label: 'Police Headquarters',
    archKind: 'police-fort',
    defaultHours: '24 hours',
    defaultServices: ['Command & control', 'Traffic dispatch', 'Cyber cell', 'K9 & patrol fleet'],
  },
  court: {
    category: 'government',
    label: 'Court',
    archKind: 'civic-colonnade',
    defaultHours: '10:00 – 17:00 (Weekdays)',
    defaultServices: ['Civil & criminal benches', 'Legal aid desk', 'Registry & notary'],
  },
  'govt-service-centre': {
    category: 'government',
    label: 'Government Service Centre',
    archKind: 'civic-colonnade',
    defaultHours: '09:00 – 18:00',
    defaultServices: ['Single-window e-governance', 'Certificates', 'Utility bill counter'],
  },
  'passport-office': {
    category: 'government',
    label: 'Passport Office',
    archKind: 'corporate-glass',
    defaultHours: '09:00 – 17:30 (Weekdays)',
    defaultServices: ['Passport applications', 'Biometric verification', 'Visa desk'],
  },
  'rto-office': {
    category: 'government',
    label: 'RTO Office',
    archKind: 'auto-service',
    defaultHours: '09:30 – 17:00 (Mon–Sat)',
    defaultServices: ['Driving licences', 'Vehicle registration', 'Driving test track', 'Permits'],
  },

  'fire-station': {
    category: 'emergency',
    label: 'Fire Station',
    archKind: 'fire-hall',
    defaultHours: '24 hours',
    defaultServices: ['Fire suppression', 'Rescue ladder trucks', 'Hazmat & safety inspections'],
  },
  'ambulance-station': {
    category: 'emergency',
    label: 'Ambulance Centre',
    archKind: 'fire-hall',
    defaultHours: '24 hours',
    defaultServices: ['ALS paramedic fleet', 'Rapid dispatch', 'Oxygen & life support', 'Patient transfer'],
  },
  'emergency-care': {
    category: 'emergency',
    label: 'Emergency Care Service',
    archKind: 'hospital-tower',
    defaultHours: '24 hours',
    defaultServices: ['Trauma triage', 'Stabilization bay', 'Cardiac emergency', 'Ambulance dispatch'],
  },
  'disaster-management': {
    category: 'emergency',
    label: 'Disaster Management Centre',
    archKind: 'police-fort',
    defaultHours: '24 hours',
    defaultServices: ['Flood & cyclone command', 'Search & rescue teams', 'Emergency shelter supplies', 'City sirens'],
  },

  airport: {
    category: 'transportation',
    label: 'Airport',
    archKind: 'airport-hub',
    defaultHours: '24 hours',
    defaultServices: ['Departures & arrivals', 'ATC control tower', 'Runway apron', 'Baggage claim'],
  },
  'railway-station': {
    category: 'transportation',
    label: 'Railway Station',
    archKind: 'rail-station',
    defaultHours: '04:00 – 01:00',
    defaultServices: ['Express platforms', 'Ticket booking hall', 'Waiting lounge', 'Foot overbridge'],
  },
  'metro-station': {
    category: 'transportation',
    label: 'Metro Station',
    archKind: 'metro-station',
    defaultHours: '05:30 – 23:30',
    defaultServices: ['Rapid rail concourse', 'Smart-card gates', 'Escalators', 'Feeder bay'],
  },
  'bus-terminal': {
    category: 'transportation',
    label: 'Bus Terminal',
    archKind: 'transit-bay',
    defaultHours: '04:30 – 00:00',
    defaultServices: ['Intercity coach bays', 'City route hub', 'Waiting shed', 'Ticket counters'],
  },
  'bus-stop': {
    category: 'transportation',
    label: 'Bus Stop',
    archKind: 'street-kiosk',
    defaultHours: '24 hours',
    defaultServices: ['Covered shelter', 'Live route board', 'Bench seating'],
  },
  'auto-stand': {
    category: 'transportation',
    label: 'Auto Stand',
    archKind: 'transit-bay',
    defaultHours: '05:00 – 23:30',
    defaultServices: ['Prepaid fare booth', 'Metered three-wheelers', 'Shaded queue bay'],
  },
  'taxi-stand': {
    category: 'transportation',
    label: 'Taxi Stand',
    archKind: 'transit-bay',
    defaultHours: '24 hours',
    defaultServices: ['City cab rank', 'Airport shuttles', 'Dispatch shelter'],
  },
  'petrol-pump': {
    category: 'transportation',
    label: 'Petrol Pump',
    archKind: 'fuel-ev-canopy',
    defaultHours: '24 hours',
    defaultServices: ['Petrol & diesel pumps', 'Air & nitrogen fill', '24x7 mart'],
  },
  'parking-building': {
    category: 'transportation',
    label: 'Parking Building',
    archKind: 'parking-deck',
    defaultHours: '24 hours',
    defaultServices: ['Multi-level decks', 'EV bays', 'Automated entry gate'],
  },
  'ferry-terminal': {
    category: 'transportation',
    label: 'Ferry Terminal',
    archKind: 'transit-bay',
    defaultHours: '05:30 – 23:30',
    defaultServices: ['Passenger ferries', 'Boarding gates', 'Ticketing & customs', 'Waterfront waiting hall'],
  },
  'vehicle-rental': {
    category: 'transportation',
    label: 'Vehicle Rental Centre',
    archKind: 'auto-service',
    defaultHours: '07:00 – 22:00',
    defaultServices: ['Car, SUV & van rentals', 'Booking counters', 'Collection bays', 'Return inspection'],
  },
  'car-rental': {
    category: 'transportation',
    label: 'Car Rental',
    archKind: 'retail-shop',
    defaultHours: '08:00 – 21:00',
    defaultServices: ['Premium car rental', 'Chauffeur service', 'Customer lounge', 'Valet collection'],
  },
  'motorcycle-rental': {
    category: 'transportation',
    label: 'Motorcycle Rental',
    archKind: 'retail-shop',
    defaultHours: '08:00 – 20:30',
    defaultServices: ['Motorcycle & scooter hire', 'Helmet fitting', 'Rider briefing', 'Return bay'],
  },
  'air-traffic-control': {
    category: 'transportation',
    label: 'Air Traffic Control Tower',
    archKind: 'highrise-tower',
    defaultHours: '24 hours',
    defaultServices: ['Radar & approach control', 'Controller workstations', 'Flight monitoring', 'Weather briefing'],
  },
  'aircraft-hangar': {
    category: 'transportation',
    label: 'Aircraft Maintenance Hangar',
    archKind: 'industrial-factory',
    defaultHours: '24 hours',
    defaultServices: ['Aircraft inspection', 'Repair bays', 'Ground equipment', 'Parts store'],
  },
  'air-cargo-terminal': {
    category: 'transportation',
    label: 'Air Cargo Terminal',
    archKind: 'industrial-factory',
    defaultHours: '24 hours',
    defaultServices: ['Cargo sorting', 'Customs clearance', 'Freight handling', 'Cold storage'],
  },
  'airport-ground-ops': {
    category: 'transportation',
    label: 'Airport Ground Operations',
    archKind: 'industrial-factory',
    defaultHours: '24 hours',
    defaultServices: ['Ramp dispatch', 'Baggage handling', 'Fuel coordination', 'Turnaround control'],
  },
  'interstate-bus-terminal': {
    category: 'transportation',
    label: 'Interstate Bus Complex',
    archKind: 'transit-bay',
    defaultHours: '04:30 – 00:30',
    defaultServices: ['Long-distance coach bays', 'Ticket offices', 'Waiting lounges', 'Parcel counters'],
  },
  'rest-plaza': {
    category: 'transportation',
    label: 'Highway Rest Plaza',
    archKind: 'transit-bay',
    defaultHours: '24 hours',
    defaultServices: ['Restrooms & showers', 'Restaurants', 'Truck parking', 'Travel information'],
  },
  'truck-terminal': {
    category: 'transportation',
    label: 'Truck Terminal',
    archKind: 'industrial-factory',
    defaultHours: '24 hours',
    defaultServices: ['Truck parking', 'Driver facilities', 'Logistics bays', 'Weighbridge'],
  },
  'driving-test-centre': {
    category: 'transportation',
    label: 'Driving Test Centre',
    archKind: 'parking-deck',
    defaultHours: '08:00 – 18:00',
    defaultServices: ['Examination tracks', 'Licensing offices', 'Theory rooms', 'Vehicle bays'],
  },
  'vehicle-inspection': {
    category: 'transportation',
    label: 'Vehicle Inspection Centre',
    archKind: 'auto-service',
    defaultHours: '07:30 – 20:00',
    defaultServices: ['Inspection bays', 'Emissions testing', 'Brake & light checks', 'Certificate desk'],
  },
  marina: {
    category: 'transportation',
    label: 'Yacht Marina',
    archKind: 'coastal-resort',
    defaultHours: '06:00 – 22:00',
    defaultServices: ['Private moorings', 'Yacht rental office', 'Fuel dock', 'Chandlery'],
  },
  'water-taxi': {
    category: 'transportation',
    label: 'Water Taxi Station',
    archKind: 'transit-bay',
    defaultHours: '06:30 – 23:00',
    defaultServices: ['Passenger boats', 'Ticket counters', 'Boarding docks', 'Life-jacket station'],
  },
  'metro-depot': {
    category: 'transportation',
    label: 'Metro Operations Depot',
    archKind: 'industrial-factory',
    defaultHours: '24 hours',
    defaultServices: ['Train maintenance', 'Operational control', 'Stabling sidings', 'Signalling workshop'],
  },
  'bus-depot': {
    category: 'transportation',
    label: 'Bus Maintenance Depot',
    archKind: 'auto-service',
    defaultHours: '24 hours',
    defaultServices: ['Bus repair workshops', 'Wash & fuelling bays', 'Vehicle storage', 'Driver briefing rooms'],
  },
  'toll-plaza': {
    category: 'transportation',
    label: 'Expressway Toll Plaza',
    archKind: 'transit-bay',
    defaultHours: '24 hours',
    defaultServices: ['Electronic toll lanes', 'Cash booths', 'Toll administration', 'Incident response'],
  },
  'power-station': {
    category: 'public-utilities',
    label: 'Thermal Power Station',
    archKind: 'industrial-factory',
    defaultHours: 'Shift-based · 06:00 – 22:00',
    defaultServices: ['Turbine hall', 'Generator rooms', 'Control centre', 'Cooling systems', 'Maintenance workshop'],
  },
  'solar-farm': {
    category: 'public-utilities',
    label: 'Solar Energy Farm',
    archKind: 'industrial-factory',
    defaultHours: 'Daylight operation · 06:00 – 20:00',
    defaultServices: ['Solar fields', 'Inverter station', 'Battery storage', 'Energy monitoring'],
  },
  'reservoir-dam': {
    category: 'public-utilities',
    label: 'Reservoir & Dam',
    archKind: 'water-plant',
    defaultHours: 'Observation deck · 07:00 – 19:00',
    defaultServices: ['Dam control rooms', 'Maintenance tunnels', 'Observation platforms', 'Reservoir spillway'],
  },
  'sewage-plant': {
    category: 'public-utilities',
    label: 'Sewage Treatment Facility',
    archKind: 'water-plant',
    defaultHours: 'Shift-based · 24 hours',
    defaultServices: ['Treatment tanks', 'Filtration systems', 'Laboratory', 'Pumping station'],
  },
  'waste-to-energy': {
    category: 'public-utilities',
    label: 'Waste-to-Energy Plant',
    archKind: 'waste-depot',
    defaultHours: 'Shift-based · 24 hours',
    defaultServices: ['Waste sorting', 'Incineration', 'Energy generation', 'Control rooms'],
  },
  'data-center': {
    category: 'public-utilities',
    label: 'Municipal Data Centre',
    archKind: 'highrise-tower',
    defaultHours: 'Staffed · 24 hours',
    defaultServices: ['Server rooms', 'Telecom equipment', 'Network monitoring', 'Backup power'],
  },
  'desalination-plant': {
    category: 'public-utilities',
    label: 'Desalination Plant',
    archKind: 'water-plant',
    defaultHours: 'Shift-based · 24 hours',
    defaultServices: ['Seawater intake', 'Reverse-osmosis trains', 'Brine outfall', 'Water testing lab'],
  },
  'gas-depot': {
    category: 'public-utilities',
    label: 'Gas Distribution Depot',
    archKind: 'substation-yard',
    defaultHours: 'Shift-based · 24 hours',
    defaultServices: ['Gas storage', 'Pressure regulation', 'Distribution mains', 'Safety systems'],
  },
  'maintenance-depot': {
    category: 'public-utilities',
    label: 'Civic Maintenance Depot',
    archKind: 'industrial-factory',
    defaultHours: 'Shift-based · 06:00 – 20:00',
    defaultServices: ['Municipal repair vehicles', 'Workshops', 'Parts store', 'Stores & yard'],
  },
  'heritage-quarter': {
    category: 'tourism',
    label: 'Heritage Quarter',
    archKind: 'museum-heritage',
    defaultHours: 'Open all day',
    defaultServices: ['Historic streets', 'Restored buildings', 'Traditional shops', 'Guided walking tours'],
  },
  'botanical-garden': {
    category: 'tourism',
    label: 'Botanical Gardens',
    archKind: 'park-plaza',
    defaultHours: '06:00 – 21:00',
    defaultServices: ['Tropical gardens', 'Glass greenhouse', 'Flower exhibitions', 'Lakes & walking paths'],
  },
  promenade: {
    category: 'tourism',
    label: 'Coastal Promenade',
    archKind: 'viewpoint-deck',
    defaultHours: 'Open all day',
    defaultServices: ['Beachfront paths', 'Restaurants', 'Street performers', 'Sunset viewing'],
  },
  lighthouse: {
    category: 'tourism',
    label: 'Lighthouse',
    archKind: 'monument-obelisk',
    defaultHours: '09:00 – 18:00',
    defaultServices: ['Climbable tower', 'Maritime museum', 'Historical exhibits', 'Panoramic platform'],
  },
  'art-gallery': {
    category: 'tourism',
    label: 'Art Gallery',
    archKind: 'museum-heritage',
    defaultHours: '10:00 – 19:00',
    defaultServices: ['Contemporary art', 'Sculpture halls', 'Photography exhibitions', 'Creative workshops'],
  },
  'festival-grounds': {
    category: 'tourism',
    label: 'Festival Grounds',
    archKind: 'park-plaza',
    defaultHours: 'Event days · 10:00 – 23:00',
    defaultServices: ['Seasonal festivals', 'Performance stages', 'Market stalls', 'Coastal events'],
  },

  cinema: {
    category: 'entertainment',
    label: 'Cinema',
    archKind: 'cinema-marquee',
    defaultHours: '09:30 – 00:30',
    defaultServices: ['Feature screenings', 'Dolby auditorium', 'Concessions lobby'],
  },
  multiplex: {
    category: 'entertainment',
    label: 'Multiplex',
    archKind: 'cinema-marquee',
    defaultHours: '09:00 – 01:00',
    defaultServices: ['8 IMAX & 4DX screens', 'Lounge seating', 'Gourmet snack bar'],
  },
  theatre: {
    category: 'entertainment',
    label: 'Theatre',
    archKind: 'theatre-hall',
    defaultHours: '14:00 – 23:00',
    defaultServices: ['Live stage drama', 'Acoustic orchestra pit', 'Box office & foyer'],
  },
  'gaming-centre': {
    category: 'entertainment',
    label: 'Gaming Centre',
    archKind: 'cinema-marquee',
    defaultHours: '10:00 – 01:00',
    defaultServices: ['Esports LAN arena', 'VR pods', 'Sim racing rigs'],
  },
  'entertainment-complex': {
    category: 'entertainment',
    label: 'Shopping & Entertainment Complex',
    archKind: 'mall-atrium',
    defaultHours: '10:00 – 23:30',
    defaultServices: ['Bowling & arcade', 'Multiplex & dining', 'Live plaza stage'],
  },
  'amusement-park': {
    category: 'entertainment',
    label: 'Amusement Park',
    archKind: 'amusement-ride',
    defaultHours: '10:00 – 22:30',
    defaultServices: ['Observation wheel', 'Carousel rides', 'Carnival games', 'Food kiosks'],
  },
  club: {
    category: 'entertainment',
    label: 'Club & Nightlife Venue',
    archKind: 'club-lounge',
    defaultHours: '18:00 – 02:30',
    defaultServices: ['Live DJ stage', 'Skyline lounge terrace', 'Member supper tables'],
  },
  'event-venue': {
    category: 'entertainment',
    label: 'Event Venue',
    archKind: 'convention-hall',
    defaultHours: '08:00 – 23:30',
    defaultServices: ['Concerts & galas', 'Banquet lawns', 'Green rooms & staging'],
  },
  'convention-centre': {
    category: 'entertainment',
    label: 'Convention Centre',
    archKind: 'convention-hall',
    defaultHours: '07:00 – 23:00',
    defaultServices: ['Grand expo hall', 'Summits & keynotes', 'Press briefing rooms'],
  },

  park: {
    category: 'recreation',
    label: 'Park',
    archKind: 'park-plaza',
    defaultHours: '05:00 – 22:00',
    defaultServices: ['Jogging tracks', 'Shaded benches', 'Waterfront/fountain lawns'],
  },
  garden: {
    category: 'recreation',
    label: 'Garden',
    archKind: 'park-plaza',
    defaultHours: '05:30 – 21:00',
    defaultServices: ['Botanical flora', 'Pergola walkways', 'Ornamental pond'],
  },
  playground: {
    category: 'recreation',
    label: 'Playground',
    archKind: 'playground-park',
    defaultHours: '06:00 – 20:30',
    defaultServices: ['Swings & slides', 'Half-court play area', 'Parent seating'],
  },
  stadium: {
    category: 'recreation',
    label: 'Stadium',
    archKind: 'stadium-arena',
    defaultHours: '06:00 – 22:30',
    defaultServices: ['Match turf & athletics track', 'Floodlit bowl', 'Spectator stands'],
  },
  'sports-complex': {
    category: 'recreation',
    label: 'Sports Complex',
    archKind: 'stadium-arena',
    defaultHours: '05:30 – 22:00',
    defaultServices: ['Badminton & tennis courts', 'Indoor basketball', 'Coaching academy'],
  },
  gym: {
    category: 'recreation',
    label: 'Gym',
    archKind: 'corporate-glass',
    defaultHours: '05:00 – 23:00',
    defaultServices: ['Strength & cardio floor', 'Cross-training studio', 'Personal trainers'],
  },
  'swimming-pool': {
    category: 'recreation',
    label: 'Swimming Pool',
    archKind: 'aquatic-pool',
    defaultHours: '06:00 – 21:00',
    defaultServices: ['50m Olympic lap pool', 'Learn-to-swim lane', 'Locker pavilion'],
  },
  'race-track': {
    category: 'recreation',
    label: 'Drift Race Track',
    archKind: 'stadium-arena',
    defaultHours: '24 hours · Open Circuit',
    defaultServices: ['22m Drift Circuit', 'Starting Grid', 'Pit Medical Van', 'Grandstand'],
  },

  hotel: {
    category: 'accommodation',
    label: 'Hotel',
    archKind: 'hotel-tower',
    defaultHours: '24 hours',
    defaultServices: ['Check-in lobby', 'Executive suites', 'Rooftop dining', 'Concierge'],
  },
  resort: {
    category: 'accommodation',
    label: 'Resort',
    archKind: 'coastal-resort',
    defaultHours: '24 hours',
    defaultServices: ['Oceanfront villas', 'Infinity pool', 'Spa & wellness', 'Beach cabanas'],
  },
  hostel: {
    category: 'accommodation',
    label: 'Hostel',
    archKind: 'apartment-midrise',
    defaultHours: '24x7 Warden Desk',
    defaultServices: ['Student dorms', 'Mess dining hall', 'Study rooms'],
  },
  'pg-accommodation': {
    category: 'accommodation',
    label: 'PG Accommodation',
    archKind: 'apartment-midrise',
    defaultHours: '24x7 Access',
    defaultServices: ['Furnished single/twin rooms', 'Meals included', 'High-speed Wi-Fi'],
  },
  lodge: {
    category: 'accommodation',
    label: 'Lodge',
    archKind: 'apartment-midrise',
    defaultHours: '24 hours',
    defaultServices: ['Traveller rooms', 'Early check-in', 'Tour desk', 'Secure luggage room'],
  },
  'guest-house': {
    category: 'accommodation',
    label: 'Guest House',
    archKind: 'suburban-villa',
    defaultHours: '24 hours',
    defaultServices: ['Homely suites', 'Breakfast conservatory', 'Private courtyard parking'],
  },

  'individual-house': {
    category: 'residential',
    label: 'Individual House',
    archKind: 'suburban-villa',
    defaultHours: 'Private residence',
    defaultServices: ['Detached home', 'Front driveway', 'Fenced garden'],
  },
  apartment: {
    category: 'residential',
    label: 'Apartment',
    archKind: 'apartment-midrise',
    defaultHours: 'Residents & guests',
    defaultServices: ['2/3 BHK residences', 'Balcony suites', 'Covered parking'],
  },
  'gated-community': {
    category: 'residential',
    label: 'Gated Community',
    archKind: 'gated-enclave',
    defaultHours: '24x7 Gated Security',
    defaultServices: ['Security boom barrier', 'Private villas', 'Clubhouse lawn'],
  },
  villa: {
    category: 'residential',
    label: 'Villa',
    archKind: 'suburban-villa',
    defaultHours: 'Private residence',
    defaultServices: ['Luxury villa', 'Private terrace', 'Landscaped courtyard'],
  },
  'residential-tower': {
    category: 'residential',
    label: 'Residential Tower',
    archKind: 'highrise-tower',
    defaultHours: '24x7 Concierge',
    defaultServices: ['Skyline apartments', 'Lobby security', 'Resident lounge'],
  },
  'housing-society': {
    category: 'residential',
    label: 'Housing Society',
    archKind: 'gated-enclave',
    defaultHours: 'Residents & visitors',
    defaultServices: ['Multi-wing courtyard', 'Community lawn', 'Visitor parking'],
  },
  'residential-street': {
    category: 'residential',
    label: 'Residential Street',
    archKind: 'street-kiosk',
    defaultHours: 'Public Neighborhood Access',
    defaultServices: ['Tree-lined avenue', 'Driveway plots', 'Evening street lighting', 'Pedestrian walk'],
  },

  'it-park': {
    category: 'business-industry',
    label: 'IT Park',
    archKind: 'it-campus',
    defaultHours: '24x7 Campus',
    defaultServices: ['Twin tech towers', 'Skybridge plaza', 'Data center & cafeteria'],
  },
  'corporate-office': {
    category: 'business-industry',
    label: 'Corporate Office',
    archKind: 'corporate-glass',
    defaultHours: '08:00 – 20:00 (Weekdays)',
    defaultServices: ['Executive floors', 'Boardrooms', 'Visitor reception'],
  },
  'software-company': {
    category: 'business-industry',
    label: 'Software Company',
    archKind: 'it-campus',
    defaultHours: '08:30 – 21:00',
    defaultServices: ['Engineering studio', 'Cloud ops', 'Demo lab'],
  },
  factory: {
    category: 'business-industry',
    label: 'Factory',
    archKind: 'industrial-factory',
    defaultHours: '06:00 – 22:00',
    defaultServices: ['Automated assembly', 'Quality testing', 'Freight dispatch'],
  },
  'industrial-estate': {
    category: 'business-industry',
    label: 'Industrial Estate',
    archKind: 'industrial-factory',
    defaultHours: '06:00 – 21:00',
    defaultServices: ['Light manufacturing', 'Workshops', 'Heavy logistics'],
  },
  warehouse: {
    category: 'business-industry',
    label: 'Warehouse',
    archKind: 'industrial-factory',
    defaultHours: '24 hours',
    defaultServices: ['Cold & dry storage', 'Container bays', 'Inventory hub'],
  },
  bank: {
    category: 'business-industry',
    label: 'Bank',
    archKind: 'bank-classical',
    defaultHours: '09:30 – 16:30 (Mon–Sat)',
    defaultServices: ['Retail & corporate banking', 'Lockers', 'Loans & forex'],
  },
  atm: {
    category: 'business-industry',
    label: 'ATM',
    archKind: 'street-kiosk',
    defaultHours: '24 hours',
    defaultServices: ['Cash withdrawal', 'Cardless UPI', 'Balance & deposit'],
  },
  'financial-institution': {
    category: 'business-industry',
    label: 'Financial Institution',
    archKind: 'corporate-glass',
    defaultHours: '09:00 – 18:00 (Weekdays)',
    defaultServices: ['Wealth advisory', 'Insurance & credit', 'Treasury desk'],
  },
  'coworking-space': {
    category: 'business-industry',
    label: 'Coworking Space',
    archKind: 'corporate-glass',
    defaultHours: '24x7 Member Access',
    defaultServices: ['Hot desks', 'Private pods', 'Podcast booth & coffee bar'],
  },

  'car-showroom': {
    category: 'automotive',
    label: 'Car Showroom',
    archKind: 'corporate-glass',
    defaultHours: '09:30 – 20:30',
    defaultServices: ['Sedan & SUV gallery', 'Test drive booking', 'EV & finance desk', 'Delivery lounge'],
  },
  'bike-showroom': {
    category: 'automotive',
    label: 'Bike Showroom',
    archKind: 'corporate-glass',
    defaultHours: '09:30 – 20:30',
    defaultServices: ['Superbikes & commuters', 'Helmet & riding gear', 'Test ride bay', 'Service desk'],
  },
  'vehicle-showroom': {
    category: 'automotive',
    label: 'Vehicle Showroom',
    archKind: 'corporate-glass',
    defaultHours: '09:30 – 20:00',
    defaultServices: ['EV & sports gallery', 'Test drive bookings', 'Finance & delivery bay'],
  },
  garage: {
    category: 'automotive',
    label: 'Auto Garage',
    archKind: 'auto-service',
    defaultHours: '07:30 – 21:00',
    defaultServices: ['Mechanical repairs', 'Engine tuning & brakes', 'Towing assist', 'Spare parts'],
  },
  'car-service': {
    category: 'automotive',
    label: 'Car Service Centre',
    archKind: 'auto-service',
    defaultHours: '08:00 – 20:00',
    defaultServices: ['Periodic maintenance', 'Wheel alignment', 'Diagnostics & detailing'],
  },
  'car-wash': {
    category: 'automotive',
    label: 'Car Wash',
    archKind: 'car-wash-bay',
    defaultHours: '07:00 – 21:30',
    defaultServices: ['Automated gantry wash', 'Foam & wax spa', 'Interior vacuum', 'Ceramic coat'],
  },
  'ev-charging': {
    category: 'automotive',
    label: 'EV Charging Station',
    archKind: 'fuel-ev-canopy',
    defaultHours: '24 hours',
    defaultServices: ['150 kW DC fast chargers', 'Two-wheeler swap dock', 'Solar canopy'],
  },

  'public-toilet': {
    category: 'public-utilities',
    label: 'Public Toilet',
    archKind: 'street-kiosk',
    defaultHours: '05:00 – 23:00',
    defaultServices: ['Accessible restrooms', 'Drinking water point', 'Attendant desk'],
  },
  'water-tank': {
    category: 'public-utilities',
    label: 'Water Tank',
    archKind: 'water-tower',
    defaultHours: 'Municipal Utility (24x7)',
    defaultServices: ['Overhead reservoir', 'District pressure supply', 'Telemetry valve'],
  },
  'electricity-substation': {
    category: 'public-utilities',
    label: 'Electricity Substation',
    archKind: 'substation-yard',
    defaultHours: 'Grid Utility (24x7)',
    defaultServices: ['132/33 kV step-down', 'Transformer bays', 'Grid protection'],
  },
  'water-treatment': {
    category: 'public-utilities',
    label: 'Water Treatment Plant',
    archKind: 'water-plant',
    defaultHours: '24 hours',
    defaultServices: ['Clarifier basins', 'RO & chlorination', 'Quality testing lab'],
  },
  'waste-management': {
    category: 'public-utilities',
    label: 'Waste Management Facility',
    archKind: 'waste-depot',
    defaultHours: '05:30 – 20:00',
    defaultServices: ['Material recovery', 'Composting bay', 'E-waste & recycling drop'],
  },
  cemetery: {
    category: 'public-utilities',
    label: 'Cemetery',
    archKind: 'memorial-cemetery',
    defaultHours: '06:00 – 19:00',
    defaultServices: ['Memorial grounds', 'Chapel pavilion', 'Caretaker office'],
  },

  'tourist-attraction': {
    category: 'tourism',
    label: 'Tourist Attraction',
    archKind: 'viewpoint-deck',
    defaultHours: '08:00 – 21:00',
    defaultServices: ['Coastal beacon', 'Guided heritage walks', 'Souvenir gallery', 'Photo deck'],
  },
  monument: {
    category: 'tourism',
    label: 'Monument',
    archKind: 'monument-obelisk',
    defaultHours: 'Open 24 hours',
    defaultServices: ['Founders memorial obelisk', 'Plaque inscriptions', 'Floodlit courtyard'],
  },
  museum: {
    category: 'tourism',
    label: 'Museum',
    archKind: 'museum-heritage',
    defaultHours: '09:30 – 18:30 (Tue–Sun)',
    defaultServices: ['Maritime & urban history', 'Sculpture galleries', 'Archive cinema'],
  },
  'heritage-site': {
    category: 'tourism',
    label: 'Heritage Site',
    archKind: 'museum-heritage',
    defaultHours: '08:00 – 19:00',
    defaultServices: ['Preserved colonial customs hall', 'Conservation plaque', 'Guided tours'],
  },
  viewpoint: {
    category: 'tourism',
    label: 'Viewpoint',
    archKind: 'viewpoint-deck',
    defaultHours: '05:30 – 22:00',
    defaultServices: ['Panoramic ocean overlook', 'Timber sunset deck', 'Coin telescopes'],
  },

  salon: {
    category: 'other-services',
    label: 'Salon',
    archKind: 'retail-shop',
    defaultHours: '09:00 – 21:30',
    defaultServices: ['Hair styling & grooming', 'Color studio', 'Bridal lounge'],
  },
  spa: {
    category: 'other-services',
    label: 'Spa & Wellness Centre',
    archKind: 'clinic-pavilion',
    defaultHours: '09:00 – 22:00',
    defaultServices: ['Ayurvedic therapies', 'Aromatherapy massage', 'Hydrotherapy & steam'],
  },
  laundry: {
    category: 'other-services',
    label: 'Laundry & Dryclean',
    archKind: 'retail-shop',
    defaultHours: '07:30 – 21:30',
    defaultServices: ['Express wash & fold', 'Steam dry cleaning', 'Doorstep pickup'],
  },
  'pet-shop': {
    category: 'other-services',
    label: 'Pet Shop',
    archKind: 'retail-shop',
    defaultHours: '09:00 – 21:00',
    defaultServices: ['Pet nutrition & treats', 'Accessories & tanks', 'Adoption advisory'],
  },
  'courier-office': {
    category: 'other-services',
    label: 'Courier Office',
    archKind: 'retail-shop',
    defaultHours: '08:30 – 20:30',
    defaultServices: ['Domestic & international air parcel', 'Same-day drop', 'Package tracking'],
  },
  'community-centre': {
    category: 'other-services',
    label: 'Community Centre',
    archKind: 'civic-colonnade',
    defaultHours: '07:00 – 22:00',
    defaultServices: ['Neighborhood hall', 'Cultural events', 'Senior citizens club'],
  },
  ngo: {
    category: 'other-services',
    label: 'NGO',
    archKind: 'clinic-pavilion',
    defaultHours: '09:00 – 18:30',
    defaultServices: ['Education & food drives', 'Volunteer desk', 'Disaster relief'],
  },
  'animal-hospital': {
    category: 'other-services',
    label: 'Animal Hospital',
    archKind: 'clinic-pavilion',
    defaultHours: '24 hours',
    defaultServices: ['24x7 pet emergency', 'Animal surgery', 'Wildlife rescue ward'],
  },
  'veterinary-clinic': {
    category: 'other-services',
    label: 'Veterinary Clinic',
    archKind: 'clinic-pavilion',
    defaultHours: '08:30 – 20:30',
    defaultServices: ['Pet checkups', 'Vaccinations', 'Grooming & diagnostics'],
  },
};

export const ALL_PLACE_SUBTYPES: readonly PlaceSubType[] = Object.keys(
  SUBTYPE_META,
) as PlaceSubType[];

const ORIGIN_LAT = 25.7617;
const ORIGIN_LON = -80.1918;
const METERS_PER_DEG_LAT = 110782;
const METERS_PER_DEG_LON = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

export interface GeoCoord {
  lat: number;
  lon: number;
  formatted: string;
}

export function worldToGeo(x: number, z: number): GeoCoord {
  const lat = ORIGIN_LAT + -z / METERS_PER_DEG_LAT;
  const lon = ORIGIN_LON + x / METERS_PER_DEG_LON;
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return {
    lat: Number(lat.toFixed(6)),
    lon: Number(lon.toFixed(6)),
    formatted: `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lon).toFixed(4)}° ${lonDir}`,
  };
}
