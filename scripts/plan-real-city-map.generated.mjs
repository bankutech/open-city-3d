// scripts/plan-real-city-map.ts
import fs from "node:fs";

// src/config/cityCatalog.ts
var PLACE_CATEGORIES = [
  { id: "healthcare", label: "Healthcare", shortLabel: "Health", color: "#ef4444", badgeCode: "H" },
  { id: "education", label: "Education", shortLabel: "Edu", color: "#f59e0b", badgeCode: "E" },
  { id: "commercial", label: "Shopping & Commercial", shortLabel: "Shop", color: "#ec4899", badgeCode: "S" },
  { id: "food-hospitality", label: "Food & Dining", shortLabel: "Food", color: "#fb923c", badgeCode: "F" },
  { id: "transportation", label: "Transportation", shortLabel: "Transit", color: "#22d3ee", badgeCode: "T" },
  { id: "government", label: "Government", shortLabel: "Govt", color: "#60a5fa", badgeCode: "G" },
  { id: "emergency", label: "Emergency Services", shortLabel: "Emerg", color: "#f87171", badgeCode: "!" },
  { id: "entertainment", label: "Entertainment", shortLabel: "Ent", color: "#a855f7", badgeCode: "N" },
  { id: "recreation", label: "Recreation & Parks", shortLabel: "Rec", color: "#10b981", badgeCode: "P" },
  { id: "accommodation", label: "Accommodation", shortLabel: "Stay", color: "#818cf8", badgeCode: "A" },
  { id: "business-industry", label: "Business & Industry", shortLabel: "Biz", color: "#38bdf8", badgeCode: "B" },
  { id: "residential", label: "Residential Areas", shortLabel: "Homes", color: "#4ade80", badgeCode: "D" },
  { id: "automotive", label: "Automotive", shortLabel: "Auto", color: "#f97316", badgeCode: "C" },
  { id: "public-utilities", label: "Public Utilities", shortLabel: "Util", color: "#94a3b8", badgeCode: "U" },
  { id: "tourism", label: "Tourism & Heritage", shortLabel: "Tour", color: "#fcd34d", badgeCode: "M" },
  { id: "other-services", label: "Other Services", shortLabel: "Svc", color: "#2dd4bf", badgeCode: "V" }
];
var CATEGORY_MAP = Object.fromEntries(PLACE_CATEGORIES.map((c) => [c.id, c]));
var SUBTYPE_META = {
  "government-hospital": {
    category: "healthcare",
    label: "Government Hospital",
    archKind: "hospital-tower",
    defaultHours: "24 hours",
    defaultServices: ["General medicine", "Emergency ward", "Public OPD", "Subsidized pharmacy"]
  },
  "private-hospital": {
    category: "healthcare",
    label: "Private Hospital",
    archKind: "hospital-tower",
    defaultHours: "24 hours",
    defaultServices: ["Specialist consultation", "Inpatient suites", "Surgical theatres", "Diagnostics"]
  },
  "multispeciality-hospital": {
    category: "healthcare",
    label: "Multi-Speciality Hospital",
    archKind: "hospital-tower",
    defaultHours: "24 hours",
    defaultServices: ["Cardiology & Neurology", "ICU & Trauma", "Robotic surgery", "24x7 Pharmacy"]
  },
  clinic: {
    category: "healthcare",
    label: "Clinic & Medical Centre",
    archKind: "clinic-pavilion",
    defaultHours: "08:00 \u2013 21:00",
    defaultServices: ["General practice", "Vaccinations", "Primary care", "Health checkups"]
  },
  "dental-hospital": {
    category: "healthcare",
    label: "Dental Hospital",
    archKind: "clinic-pavilion",
    defaultHours: "09:00 \u2013 20:30",
    defaultServices: ["Orthodontics", "Dental implants", "Oral surgery", "Digital X-ray"]
  },
  pharmacy: {
    category: "healthcare",
    label: "Pharmacy & Medical Shop",
    archKind: "retail-shop",
    defaultHours: "24 hours",
    defaultServices: ["Prescription medicines", "OTC care", "First-aid supplies", "Cold-chain vaccines"]
  },
  "diagnostic-lab": {
    category: "healthcare",
    label: "Diagnostic Laboratory",
    archKind: "clinic-pavilion",
    defaultHours: "06:30 \u2013 20:00",
    defaultServices: ["Blood pathology", "MRI & CT imaging", "Ultrasound", "Same-day reports"]
  },
  "blood-bank": {
    category: "healthcare",
    label: "Blood Bank",
    archKind: "clinic-pavilion",
    defaultHours: "24 hours",
    defaultServices: ["Whole blood & platelets", "Donor lounge", "24x7 emergency issue", "Cross-matching"]
  },
  university: {
    category: "education",
    label: "University",
    archKind: "academic-hall",
    defaultHours: "07:30 \u2013 21:00",
    defaultServices: ["Undergraduate & PG degrees", "Research labs", "Central library", "Lecture halls"]
  },
  "engineering-college": {
    category: "education",
    label: "Engineering College",
    archKind: "academic-hall",
    defaultHours: "08:00 \u2013 19:00",
    defaultServices: ["B.Tech & M.Tech labs", "Robotics workshop", "Computing cluster", "Placement cell"]
  },
  "arts-science-college": {
    category: "education",
    label: "Arts & Science College",
    archKind: "academic-hall",
    defaultHours: "08:00 \u2013 18:00",
    defaultServices: ["Humanities & Sciences", "Auditorium", "Media studio", "Student commons"]
  },
  school: {
    category: "education",
    label: "School",
    archKind: "academic-hall",
    defaultHours: "07:45 \u2013 15:30",
    defaultServices: ["K-12 classrooms", "Science labs", "Playground", "School library"]
  },
  "international-school": {
    category: "education",
    label: "International School",
    archKind: "academic-hall",
    defaultHours: "08:00 \u2013 16:00",
    defaultServices: ["IB & Cambridge curricula", "STEM studios", "Sports grounds", "Arts conservatory"]
  },
  preschool: {
    category: "education",
    label: "Preschool & Nursery",
    archKind: "clinic-pavilion",
    defaultHours: "08:00 \u2013 14:30",
    defaultServices: ["Montessori learning", "Play therapy garden", "Activity rooms", "Child safety"]
  },
  "coaching-centre": {
    category: "education",
    label: "Coaching Centre",
    archKind: "retail-shop",
    defaultHours: "07:00 \u2013 21:00",
    defaultServices: ["Competitive exam prep", "Test series", "Doubt clinics", "Study lounge"]
  },
  library: {
    category: "education",
    label: "Library",
    archKind: "library-rotunda",
    defaultHours: "08:00 \u2013 21:00",
    defaultServices: ["Print archives", "Quiet reading dome", "Digital terminals", "Community study"]
  },
  "research-institution": {
    category: "education",
    label: "Research Institution",
    archKind: "it-campus",
    defaultHours: "08:00 \u2013 20:00",
    defaultServices: ["Applied AI & GIS research", "Cleanrooms", "Grant fellowships", "Symposium hall"]
  },
  "training-centre": {
    category: "education",
    label: "Training Centre",
    archKind: "corporate-glass",
    defaultHours: "08:30 \u2013 19:30",
    defaultServices: ["Vocational skilling", "Software bootcamps", "Certification exams", "Workshops"]
  },
  "shopping-mall": {
    category: "commercial",
    label: "Shopping Mall",
    archKind: "mall-atrium",
    defaultHours: "10:00 \u2013 22:00",
    defaultServices: ["Retail atrium", "Flagship brands", "Food court", "Underground parking"]
  },
  supermarket: {
    category: "commercial",
    label: "Supermarket",
    archKind: "mall-atrium",
    defaultHours: "07:00 \u2013 22:30",
    defaultServices: ["Fresh produce", "Pantry staples", "Bakery & dairy", "Express checkout"]
  },
  "departmental-store": {
    category: "commercial",
    label: "Departmental Store",
    archKind: "mall-atrium",
    defaultHours: "09:30 \u2013 21:30",
    defaultServices: ["Home goods", "Apparel & beauty", "Electronics counter", "Customer desk"]
  },
  "grocery-shop": {
    category: "commercial",
    label: "Grocery Shop",
    archKind: "retail-shop",
    defaultHours: "06:30 \u2013 22:00",
    defaultServices: ["Daily essentials", "Fresh vegetables", "Dairy & snacks", "Local delivery"]
  },
  "shopping-complex": {
    category: "commercial",
    label: "Shopping Complex",
    archKind: "mall-atrium",
    defaultHours: "09:30 \u2013 22:00",
    defaultServices: ["Boutique arcade", "Tailoring & optics", "Electronics", "Cafes"]
  },
  "local-market": {
    category: "commercial",
    label: "Local Market",
    archKind: "local-market",
    defaultHours: "06:00 \u2013 21:00",
    defaultServices: ["Farmer stalls", "Spices & flowers", "Handicrafts", "Fresh catch"]
  },
  "clothing-store": {
    category: "commercial",
    label: "Clothing Store",
    archKind: "retail-shop",
    defaultHours: "10:00 \u2013 21:30",
    defaultServices: ["Casual & formal wear", "Tailoring studio", "Seasonal collections"]
  },
  "electronics-shop": {
    category: "commercial",
    label: "Electronics Shop",
    archKind: "retail-shop",
    defaultHours: "10:00 \u2013 21:00",
    defaultServices: ["Laptops & phones", "Smart home gear", "Audio & displays", "Repair desk"]
  },
  "furniture-store": {
    category: "commercial",
    label: "Furniture Store",
    archKind: "mall-atrium",
    defaultHours: "10:00 \u2013 20:30",
    defaultServices: ["Living & dining sets", "Ergonomic desks", "Custom timber", "Home delivery"]
  },
  showroom: {
    category: "commercial",
    label: "Showroom",
    archKind: "corporate-glass",
    defaultHours: "10:00 \u2013 20:30",
    defaultServices: ["Design showcase", "Lighting & interiors", "Trade consultations"]
  },
  "street-shop": {
    category: "commercial",
    label: "Street Shop",
    archKind: "street-kiosk",
    defaultHours: "07:00 \u2013 22:00",
    defaultServices: ["Convenience items", "Newspapers & stationery", "Quick recharge"]
  },
  restaurant: {
    category: "food-hospitality",
    label: "Restaurant",
    archKind: "dining-bistro",
    defaultHours: "11:30 \u2013 23:30",
    defaultServices: ["Coastal cuisine", "Family dining", "Takeaway counter", "Chef specials"]
  },
  cafe: {
    category: "food-hospitality",
    label: "Cafe",
    archKind: "dining-bistro",
    defaultHours: "06:30 \u2013 22:00",
    defaultServices: ["Artisan espresso", "Cold brews", "Pastries", "Sidewalk seating"]
  },
  bakery: {
    category: "food-hospitality",
    label: "Bakery",
    archKind: "dining-bistro",
    defaultHours: "06:00 \u2013 21:30",
    defaultServices: ["Fresh sourdough", "Celebration cakes", "Warm croissants", "Tea biscuits"]
  },
  "fast-food": {
    category: "food-hospitality",
    label: "Fast-Food Outlet",
    archKind: "dining-bistro",
    defaultHours: "10:00 \u2013 01:00",
    defaultServices: ["Quick-service counter", "Burgers & wraps", "Drive-up takeaway"]
  },
  "food-court": {
    category: "food-hospitality",
    label: "Food Court",
    archKind: "mall-atrium",
    defaultHours: "10:30 \u2013 23:00",
    defaultServices: ["12+ multi-cuisine kitchens", "Shared plaza hall", "Dessert bar"]
  },
  "street-food": {
    category: "food-hospitality",
    label: "Street-Food Vendor",
    archKind: "street-kiosk",
    defaultHours: "16:00 \u2013 23:30",
    defaultServices: ["Hot snacks", "Chaat & grills", "Fresh skewers", "Quick takeaway"]
  },
  "juice-shop": {
    category: "food-hospitality",
    label: "Juice Shop",
    archKind: "street-kiosk",
    defaultHours: "07:00 \u2013 22:30",
    defaultServices: ["Cold-pressed juices", "Tropical smoothies", "Tender coconut", "Fruit bowls"]
  },
  "tea-stall": {
    category: "food-hospitality",
    label: "Tea Stall",
    archKind: "street-kiosk",
    defaultHours: "05:30 \u2013 22:00",
    defaultServices: ["Masala chai", "Filter coffee", "Bun maska & samosas", "Sidewalk bench"]
  },
  "government-office": {
    category: "government",
    label: "Government Office",
    archKind: "civic-colonnade",
    defaultHours: "09:30 \u2013 17:30 (Mon\u2013Sat)",
    defaultServices: ["Public records", "Revenue desk", "Citizen grievance cell"]
  },
  "municipal-corporation": {
    category: "government",
    label: "Municipal Corporation",
    archKind: "civic-colonnade",
    defaultHours: "09:00 \u2013 18:00 (Mon\u2013Sat)",
    defaultServices: ["City council chamber", "Urban planning", "Property tax", "Sanitation"]
  },
  "post-office": {
    category: "government",
    label: "Post Office",
    archKind: "civic-colonnade",
    defaultHours: "09:00 \u2013 17:00 (Mon\u2013Sat)",
    defaultServices: ["Speed Post & parcels", "Savings desk", "Stamps & philately"]
  },
  "police-station": {
    category: "government",
    label: "Police Station",
    archKind: "police-fort",
    defaultHours: "24 hours",
    defaultServices: ["Emergency response", "FIR & citizen desk", "Neighborhood patrol"]
  },
  "police-hq": {
    category: "government",
    label: "Police Headquarters",
    archKind: "police-fort",
    defaultHours: "24 hours",
    defaultServices: ["Command & control", "Traffic dispatch", "Cyber cell", "K9 & patrol fleet"]
  },
  court: {
    category: "government",
    label: "Court",
    archKind: "civic-colonnade",
    defaultHours: "10:00 \u2013 17:00 (Weekdays)",
    defaultServices: ["Civil & criminal benches", "Legal aid desk", "Registry & notary"]
  },
  "govt-service-centre": {
    category: "government",
    label: "Government Service Centre",
    archKind: "civic-colonnade",
    defaultHours: "09:00 \u2013 18:00",
    defaultServices: ["Single-window e-governance", "Certificates", "Utility bill counter"]
  },
  "passport-office": {
    category: "government",
    label: "Passport Office",
    archKind: "corporate-glass",
    defaultHours: "09:00 \u2013 17:30 (Weekdays)",
    defaultServices: ["Passport applications", "Biometric verification", "Visa desk"]
  },
  "rto-office": {
    category: "government",
    label: "RTO Office",
    archKind: "auto-service",
    defaultHours: "09:30 \u2013 17:00 (Mon\u2013Sat)",
    defaultServices: ["Driving licences", "Vehicle registration", "Driving test track", "Permits"]
  },
  "fire-station": {
    category: "emergency",
    label: "Fire Station",
    archKind: "fire-hall",
    defaultHours: "24 hours",
    defaultServices: ["Fire suppression", "Rescue ladder trucks", "Hazmat & safety inspections"]
  },
  "ambulance-station": {
    category: "emergency",
    label: "Ambulance Centre",
    archKind: "fire-hall",
    defaultHours: "24 hours",
    defaultServices: ["ALS paramedic fleet", "Rapid dispatch", "Oxygen & life support", "Patient transfer"]
  },
  "emergency-care": {
    category: "emergency",
    label: "Emergency Care Service",
    archKind: "hospital-tower",
    defaultHours: "24 hours",
    defaultServices: ["Trauma triage", "Stabilization bay", "Cardiac emergency", "Ambulance dispatch"]
  },
  "disaster-management": {
    category: "emergency",
    label: "Disaster Management Centre",
    archKind: "police-fort",
    defaultHours: "24 hours",
    defaultServices: ["Flood & cyclone command", "Search & rescue teams", "Emergency shelter supplies", "City sirens"]
  },
  airport: {
    category: "transportation",
    label: "Airport",
    archKind: "airport-hub",
    defaultHours: "24 hours",
    defaultServices: ["Departures & arrivals", "ATC control tower", "Runway apron", "Baggage claim"]
  },
  "railway-station": {
    category: "transportation",
    label: "Railway Station",
    archKind: "rail-station",
    defaultHours: "04:00 \u2013 01:00",
    defaultServices: ["Express platforms", "Ticket booking hall", "Waiting lounge", "Foot overbridge"]
  },
  "bus-terminal": {
    category: "transportation",
    label: "Bus Terminal",
    archKind: "transit-bay",
    defaultHours: "04:30 \u2013 00:00",
    defaultServices: ["Intercity coach bays", "City route hub", "Waiting shed", "Ticket counters"]
  },
  "bus-stop": {
    category: "transportation",
    label: "Bus Stop",
    archKind: "street-kiosk",
    defaultHours: "24 hours",
    defaultServices: ["Covered shelter", "Live route board", "Bench seating"]
  },
  "auto-stand": {
    category: "transportation",
    label: "Auto Stand",
    archKind: "transit-bay",
    defaultHours: "05:00 \u2013 23:30",
    defaultServices: ["Prepaid fare booth", "Metered three-wheelers", "Shaded queue bay"]
  },
  "taxi-stand": {
    category: "transportation",
    label: "Taxi Stand",
    archKind: "transit-bay",
    defaultHours: "24 hours",
    defaultServices: ["City cab rank", "Airport shuttles", "Dispatch shelter"]
  },
  "petrol-pump": {
    category: "transportation",
    label: "Petrol Pump",
    archKind: "fuel-ev-canopy",
    defaultHours: "24 hours",
    defaultServices: ["Petrol & diesel pumps", "Air & nitrogen fill", "24x7 mart"]
  },
  "parking-building": {
    category: "transportation",
    label: "Parking Building",
    archKind: "parking-deck",
    defaultHours: "24 hours",
    defaultServices: ["Multi-level decks", "EV bays", "Automated entry gate"]
  },
  "ferry-terminal": {
    category: "transportation",
    label: "Ferry Terminal",
    archKind: "transit-bay",
    defaultHours: "05:30 \u2013 23:30",
    defaultServices: ["Passenger ferries", "Boarding gates", "Ticketing & customs", "Waterfront waiting hall"]
  },
  "vehicle-rental": {
    category: "transportation",
    label: "Vehicle Rental Centre",
    archKind: "auto-service",
    defaultHours: "07:00 \u2013 22:00",
    defaultServices: ["Car, SUV & van rentals", "Booking counters", "Collection bays", "Return inspection"]
  },
  "car-rental": {
    category: "transportation",
    label: "Car Rental",
    archKind: "retail-shop",
    defaultHours: "08:00 \u2013 21:00",
    defaultServices: ["Premium car rental", "Chauffeur service", "Customer lounge", "Valet collection"]
  },
  "motorcycle-rental": {
    category: "transportation",
    label: "Motorcycle Rental",
    archKind: "retail-shop",
    defaultHours: "08:00 \u2013 20:30",
    defaultServices: ["Motorcycle & scooter hire", "Helmet fitting", "Rider briefing", "Return bay"]
  },
  "air-traffic-control": {
    category: "transportation",
    label: "Air Traffic Control Tower",
    archKind: "highrise-tower",
    defaultHours: "24 hours",
    defaultServices: ["Radar & approach control", "Controller workstations", "Flight monitoring", "Weather briefing"]
  },
  "aircraft-hangar": {
    category: "transportation",
    label: "Aircraft Maintenance Hangar",
    archKind: "industrial-factory",
    defaultHours: "24 hours",
    defaultServices: ["Aircraft inspection", "Repair bays", "Ground equipment", "Parts store"]
  },
  "air-cargo-terminal": {
    category: "transportation",
    label: "Air Cargo Terminal",
    archKind: "industrial-factory",
    defaultHours: "24 hours",
    defaultServices: ["Cargo sorting", "Customs clearance", "Freight handling", "Cold storage"]
  },
  "airport-ground-ops": {
    category: "transportation",
    label: "Airport Ground Operations",
    archKind: "industrial-factory",
    defaultHours: "24 hours",
    defaultServices: ["Ramp dispatch", "Baggage handling", "Fuel coordination", "Turnaround control"]
  },
  "interstate-bus-terminal": {
    category: "transportation",
    label: "Interstate Bus Complex",
    archKind: "transit-bay",
    defaultHours: "04:30 \u2013 00:30",
    defaultServices: ["Long-distance coach bays", "Ticket offices", "Waiting lounges", "Parcel counters"]
  },
  "rest-plaza": {
    category: "transportation",
    label: "Highway Rest Plaza",
    archKind: "transit-bay",
    defaultHours: "24 hours",
    defaultServices: ["Restrooms & showers", "Restaurants", "Truck parking", "Travel information"]
  },
  "truck-terminal": {
    category: "transportation",
    label: "Truck Terminal",
    archKind: "industrial-factory",
    defaultHours: "24 hours",
    defaultServices: ["Truck parking", "Driver facilities", "Logistics bays", "Weighbridge"]
  },
  "driving-test-centre": {
    category: "transportation",
    label: "Driving Test Centre",
    archKind: "parking-deck",
    defaultHours: "08:00 \u2013 18:00",
    defaultServices: ["Examination tracks", "Licensing offices", "Theory rooms", "Vehicle bays"]
  },
  "vehicle-inspection": {
    category: "transportation",
    label: "Vehicle Inspection Centre",
    archKind: "auto-service",
    defaultHours: "07:30 \u2013 20:00",
    defaultServices: ["Inspection bays", "Emissions testing", "Brake & light checks", "Certificate desk"]
  },
  marina: {
    category: "transportation",
    label: "Yacht Marina",
    archKind: "coastal-resort",
    defaultHours: "06:00 \u2013 22:00",
    defaultServices: ["Private moorings", "Yacht rental office", "Fuel dock", "Chandlery"]
  },
  "water-taxi": {
    category: "transportation",
    label: "Water Taxi Station",
    archKind: "transit-bay",
    defaultHours: "06:30 \u2013 23:00",
    defaultServices: ["Passenger boats", "Ticket counters", "Boarding docks", "Life-jacket station"]
  },
  "bus-depot": {
    category: "transportation",
    label: "Bus Maintenance Depot",
    archKind: "auto-service",
    defaultHours: "24 hours",
    defaultServices: ["Bus repair workshops", "Wash & fuelling bays", "Vehicle storage", "Driver briefing rooms"]
  },
  "toll-plaza": {
    category: "transportation",
    label: "Expressway Toll Plaza",
    archKind: "transit-bay",
    defaultHours: "24 hours",
    defaultServices: ["Electronic toll lanes", "Cash booths", "Toll administration", "Incident response"]
  },
  "power-station": {
    category: "public-utilities",
    label: "Thermal Power Station",
    archKind: "industrial-factory",
    defaultHours: "Shift-based \xB7 06:00 \u2013 22:00",
    defaultServices: ["Turbine hall", "Generator rooms", "Control centre", "Cooling systems", "Maintenance workshop"]
  },
  "solar-farm": {
    category: "public-utilities",
    label: "Solar Energy Farm",
    archKind: "industrial-factory",
    defaultHours: "Daylight operation \xB7 06:00 \u2013 20:00",
    defaultServices: ["Solar fields", "Inverter station", "Battery storage", "Energy monitoring"]
  },
  "reservoir-dam": {
    category: "public-utilities",
    label: "Reservoir & Dam",
    archKind: "water-plant",
    defaultHours: "Observation deck \xB7 07:00 \u2013 19:00",
    defaultServices: ["Dam control rooms", "Maintenance tunnels", "Observation platforms", "Reservoir spillway"]
  },
  "sewage-plant": {
    category: "public-utilities",
    label: "Sewage Treatment Facility",
    archKind: "water-plant",
    defaultHours: "Shift-based \xB7 24 hours",
    defaultServices: ["Treatment tanks", "Filtration systems", "Laboratory", "Pumping station"]
  },
  "waste-to-energy": {
    category: "public-utilities",
    label: "Waste-to-Energy Plant",
    archKind: "waste-depot",
    defaultHours: "Shift-based \xB7 24 hours",
    defaultServices: ["Waste sorting", "Incineration", "Energy generation", "Control rooms"]
  },
  "data-center": {
    category: "public-utilities",
    label: "Municipal Data Centre",
    archKind: "highrise-tower",
    defaultHours: "Staffed \xB7 24 hours",
    defaultServices: ["Server rooms", "Telecom equipment", "Network monitoring", "Backup power"]
  },
  "desalination-plant": {
    category: "public-utilities",
    label: "Desalination Plant",
    archKind: "water-plant",
    defaultHours: "Shift-based \xB7 24 hours",
    defaultServices: ["Seawater intake", "Reverse-osmosis trains", "Brine outfall", "Water testing lab"]
  },
  "gas-depot": {
    category: "public-utilities",
    label: "Gas Distribution Depot",
    archKind: "substation-yard",
    defaultHours: "Shift-based \xB7 24 hours",
    defaultServices: ["Gas storage", "Pressure regulation", "Distribution mains", "Safety systems"]
  },
  "maintenance-depot": {
    category: "public-utilities",
    label: "Civic Maintenance Depot",
    archKind: "industrial-factory",
    defaultHours: "Shift-based \xB7 06:00 \u2013 20:00",
    defaultServices: ["Municipal repair vehicles", "Workshops", "Parts store", "Stores & yard"]
  },
  "heritage-quarter": {
    category: "tourism",
    label: "Heritage Quarter",
    archKind: "museum-heritage",
    defaultHours: "Open all day",
    defaultServices: ["Historic streets", "Restored buildings", "Traditional shops", "Guided walking tours"]
  },
  "botanical-garden": {
    category: "tourism",
    label: "Botanical Gardens",
    archKind: "park-plaza",
    defaultHours: "06:00 \u2013 21:00",
    defaultServices: ["Tropical gardens", "Glass greenhouse", "Flower exhibitions", "Lakes & walking paths"]
  },
  promenade: {
    category: "tourism",
    label: "Coastal Promenade",
    archKind: "viewpoint-deck",
    defaultHours: "Open all day",
    defaultServices: ["Beachfront paths", "Restaurants", "Street performers", "Sunset viewing"]
  },
  lighthouse: {
    category: "tourism",
    label: "Lighthouse",
    archKind: "monument-obelisk",
    defaultHours: "09:00 \u2013 18:00",
    defaultServices: ["Climbable tower", "Maritime museum", "Historical exhibits", "Panoramic platform"]
  },
  "art-gallery": {
    category: "tourism",
    label: "Art Gallery",
    archKind: "museum-heritage",
    defaultHours: "10:00 \u2013 19:00",
    defaultServices: ["Contemporary art", "Sculpture halls", "Photography exhibitions", "Creative workshops"]
  },
  "festival-grounds": {
    category: "tourism",
    label: "Festival Grounds",
    archKind: "park-plaza",
    defaultHours: "Event days \xB7 10:00 \u2013 23:00",
    defaultServices: ["Seasonal festivals", "Performance stages", "Market stalls", "Coastal events"]
  },
  cinema: {
    category: "entertainment",
    label: "Cinema",
    archKind: "cinema-marquee",
    defaultHours: "09:30 \u2013 00:30",
    defaultServices: ["Feature screenings", "Dolby auditorium", "Concessions lobby"]
  },
  multiplex: {
    category: "entertainment",
    label: "Multiplex",
    archKind: "cinema-marquee",
    defaultHours: "09:00 \u2013 01:00",
    defaultServices: ["8 IMAX & 4DX screens", "Lounge seating", "Gourmet snack bar"]
  },
  theatre: {
    category: "entertainment",
    label: "Theatre",
    archKind: "theatre-hall",
    defaultHours: "14:00 \u2013 23:00",
    defaultServices: ["Live stage drama", "Acoustic orchestra pit", "Box office & foyer"]
  },
  "gaming-centre": {
    category: "entertainment",
    label: "Gaming Centre",
    archKind: "cinema-marquee",
    defaultHours: "10:00 \u2013 01:00",
    defaultServices: ["Esports LAN arena", "VR pods", "Sim racing rigs"]
  },
  "entertainment-complex": {
    category: "entertainment",
    label: "Shopping & Entertainment Complex",
    archKind: "mall-atrium",
    defaultHours: "10:00 \u2013 23:30",
    defaultServices: ["Bowling & arcade", "Multiplex & dining", "Live plaza stage"]
  },
  "amusement-park": {
    category: "entertainment",
    label: "Amusement Park",
    archKind: "amusement-ride",
    defaultHours: "10:00 \u2013 22:30",
    defaultServices: ["Observation wheel", "Carousel rides", "Carnival games", "Food kiosks"]
  },
  club: {
    category: "entertainment",
    label: "Club & Nightlife Venue",
    archKind: "club-lounge",
    defaultHours: "18:00 \u2013 02:30",
    defaultServices: ["Live DJ stage", "Skyline lounge terrace", "Member supper tables"]
  },
  "event-venue": {
    category: "entertainment",
    label: "Event Venue",
    archKind: "convention-hall",
    defaultHours: "08:00 \u2013 23:30",
    defaultServices: ["Concerts & galas", "Banquet lawns", "Green rooms & staging"]
  },
  "convention-centre": {
    category: "entertainment",
    label: "Convention Centre",
    archKind: "convention-hall",
    defaultHours: "07:00 \u2013 23:00",
    defaultServices: ["Grand expo hall", "Summits & keynotes", "Press briefing rooms"]
  },
  park: {
    category: "recreation",
    label: "Park",
    archKind: "park-plaza",
    defaultHours: "05:00 \u2013 22:00",
    defaultServices: ["Jogging tracks", "Shaded benches", "Waterfront/fountain lawns"]
  },
  garden: {
    category: "recreation",
    label: "Garden",
    archKind: "park-plaza",
    defaultHours: "05:30 \u2013 21:00",
    defaultServices: ["Botanical flora", "Pergola walkways", "Ornamental pond"]
  },
  playground: {
    category: "recreation",
    label: "Playground",
    archKind: "playground-park",
    defaultHours: "06:00 \u2013 20:30",
    defaultServices: ["Swings & slides", "Half-court play area", "Parent seating"]
  },
  stadium: {
    category: "recreation",
    label: "Stadium",
    archKind: "stadium-arena",
    defaultHours: "06:00 \u2013 22:30",
    defaultServices: ["Match turf & athletics track", "Floodlit bowl", "Spectator stands"]
  },
  "sports-complex": {
    category: "recreation",
    label: "Sports Complex",
    archKind: "stadium-arena",
    defaultHours: "05:30 \u2013 22:00",
    defaultServices: ["Badminton & tennis courts", "Indoor basketball", "Coaching academy"]
  },
  gym: {
    category: "recreation",
    label: "Gym",
    archKind: "corporate-glass",
    defaultHours: "05:00 \u2013 23:00",
    defaultServices: ["Strength & cardio floor", "Cross-training studio", "Personal trainers"]
  },
  "swimming-pool": {
    category: "recreation",
    label: "Swimming Pool",
    archKind: "aquatic-pool",
    defaultHours: "06:00 \u2013 21:00",
    defaultServices: ["50m Olympic lap pool", "Learn-to-swim lane", "Locker pavilion"]
  },
  "race-track": {
    category: "recreation",
    label: "Drift Race Track",
    archKind: "stadium-arena",
    defaultHours: "24 hours \xB7 Open Circuit",
    defaultServices: ["22m Drift Circuit", "Starting Grid", "Pit Medical Van", "Grandstand"]
  },
  hotel: {
    category: "accommodation",
    label: "Hotel",
    archKind: "hotel-tower",
    defaultHours: "24 hours",
    defaultServices: ["Check-in lobby", "Executive suites", "Rooftop dining", "Concierge"]
  },
  resort: {
    category: "accommodation",
    label: "Resort",
    archKind: "coastal-resort",
    defaultHours: "24 hours",
    defaultServices: ["Oceanfront villas", "Infinity pool", "Spa & wellness", "Beach cabanas"]
  },
  hostel: {
    category: "accommodation",
    label: "Hostel",
    archKind: "apartment-midrise",
    defaultHours: "24x7 Warden Desk",
    defaultServices: ["Student dorms", "Mess dining hall", "Study rooms"]
  },
  "pg-accommodation": {
    category: "accommodation",
    label: "PG Accommodation",
    archKind: "apartment-midrise",
    defaultHours: "24x7 Access",
    defaultServices: ["Furnished single/twin rooms", "Meals included", "High-speed Wi-Fi"]
  },
  lodge: {
    category: "accommodation",
    label: "Lodge",
    archKind: "apartment-midrise",
    defaultHours: "24 hours",
    defaultServices: ["Traveller rooms", "Early check-in", "Tour desk", "Secure luggage room"]
  },
  "guest-house": {
    category: "accommodation",
    label: "Guest House",
    archKind: "suburban-villa",
    defaultHours: "24 hours",
    defaultServices: ["Homely suites", "Breakfast conservatory", "Private courtyard parking"]
  },
  "individual-house": {
    category: "residential",
    label: "Individual House",
    archKind: "suburban-villa",
    defaultHours: "Private residence",
    defaultServices: ["Detached home", "Front driveway", "Fenced garden"]
  },
  apartment: {
    category: "residential",
    label: "Apartment",
    archKind: "apartment-midrise",
    defaultHours: "Residents & guests",
    defaultServices: ["2/3 BHK residences", "Balcony suites", "Covered parking"]
  },
  "gated-community": {
    category: "residential",
    label: "Gated Community",
    archKind: "gated-enclave",
    defaultHours: "24x7 Gated Security",
    defaultServices: ["Security boom barrier", "Private villas", "Clubhouse lawn"]
  },
  villa: {
    category: "residential",
    label: "Villa",
    archKind: "suburban-villa",
    defaultHours: "Private residence",
    defaultServices: ["Luxury villa", "Private terrace", "Landscaped courtyard"]
  },
  "residential-tower": {
    category: "residential",
    label: "Residential Tower",
    archKind: "highrise-tower",
    defaultHours: "24x7 Concierge",
    defaultServices: ["Skyline apartments", "Lobby security", "Resident lounge"]
  },
  "housing-society": {
    category: "residential",
    label: "Housing Society",
    archKind: "gated-enclave",
    defaultHours: "Residents & visitors",
    defaultServices: ["Multi-wing courtyard", "Community lawn", "Visitor parking"]
  },
  "residential-street": {
    category: "residential",
    label: "Residential Street",
    archKind: "street-kiosk",
    defaultHours: "Public Neighborhood Access",
    defaultServices: ["Tree-lined avenue", "Driveway plots", "Evening street lighting", "Pedestrian walk"]
  },
  "it-park": {
    category: "business-industry",
    label: "IT Park",
    archKind: "it-campus",
    defaultHours: "24x7 Campus",
    defaultServices: ["Twin tech towers", "Skybridge plaza", "Data center & cafeteria"]
  },
  "corporate-office": {
    category: "business-industry",
    label: "Corporate Office",
    archKind: "corporate-glass",
    defaultHours: "08:00 \u2013 20:00 (Weekdays)",
    defaultServices: ["Executive floors", "Boardrooms", "Visitor reception"]
  },
  "software-company": {
    category: "business-industry",
    label: "Software Company",
    archKind: "it-campus",
    defaultHours: "08:30 \u2013 21:00",
    defaultServices: ["Engineering studio", "Cloud ops", "Demo lab"]
  },
  factory: {
    category: "business-industry",
    label: "Factory",
    archKind: "industrial-factory",
    defaultHours: "06:00 \u2013 22:00",
    defaultServices: ["Automated assembly", "Quality testing", "Freight dispatch"]
  },
  "industrial-estate": {
    category: "business-industry",
    label: "Industrial Estate",
    archKind: "industrial-factory",
    defaultHours: "06:00 \u2013 21:00",
    defaultServices: ["Light manufacturing", "Workshops", "Heavy logistics"]
  },
  warehouse: {
    category: "business-industry",
    label: "Warehouse",
    archKind: "industrial-factory",
    defaultHours: "24 hours",
    defaultServices: ["Cold & dry storage", "Container bays", "Inventory hub"]
  },
  bank: {
    category: "business-industry",
    label: "Bank",
    archKind: "bank-classical",
    defaultHours: "09:30 \u2013 16:30 (Mon\u2013Sat)",
    defaultServices: ["Retail & corporate banking", "Lockers", "Loans & forex"]
  },
  atm: {
    category: "business-industry",
    label: "ATM",
    archKind: "street-kiosk",
    defaultHours: "24 hours",
    defaultServices: ["Cash withdrawal", "Cardless UPI", "Balance & deposit"]
  },
  "financial-institution": {
    category: "business-industry",
    label: "Financial Institution",
    archKind: "corporate-glass",
    defaultHours: "09:00 \u2013 18:00 (Weekdays)",
    defaultServices: ["Wealth advisory", "Insurance & credit", "Treasury desk"]
  },
  "coworking-space": {
    category: "business-industry",
    label: "Coworking Space",
    archKind: "corporate-glass",
    defaultHours: "24x7 Member Access",
    defaultServices: ["Hot desks", "Private pods", "Podcast booth & coffee bar"]
  },
  "car-showroom": {
    category: "automotive",
    label: "Car Showroom",
    archKind: "corporate-glass",
    defaultHours: "09:30 \u2013 20:30",
    defaultServices: ["Sedan & SUV gallery", "Test drive booking", "EV & finance desk", "Delivery lounge"]
  },
  "bike-showroom": {
    category: "automotive",
    label: "Bike Showroom",
    archKind: "corporate-glass",
    defaultHours: "09:30 \u2013 20:30",
    defaultServices: ["Superbikes & commuters", "Helmet & riding gear", "Test ride bay", "Service desk"]
  },
  "vehicle-showroom": {
    category: "automotive",
    label: "Vehicle Showroom",
    archKind: "corporate-glass",
    defaultHours: "09:30 \u2013 20:00",
    defaultServices: ["EV & sports gallery", "Test drive bookings", "Finance & delivery bay"]
  },
  garage: {
    category: "automotive",
    label: "Auto Garage",
    archKind: "auto-service",
    defaultHours: "07:30 \u2013 21:00",
    defaultServices: ["Mechanical repairs", "Engine tuning & brakes", "Towing assist", "Spare parts"]
  },
  "car-service": {
    category: "automotive",
    label: "Car Service Centre",
    archKind: "auto-service",
    defaultHours: "08:00 \u2013 20:00",
    defaultServices: ["Periodic maintenance", "Wheel alignment", "Diagnostics & detailing"]
  },
  "car-wash": {
    category: "automotive",
    label: "Car Wash",
    archKind: "car-wash-bay",
    defaultHours: "07:00 \u2013 21:30",
    defaultServices: ["Automated gantry wash", "Foam & wax spa", "Interior vacuum", "Ceramic coat"]
  },
  "ev-charging": {
    category: "automotive",
    label: "EV Charging Station",
    archKind: "fuel-ev-canopy",
    defaultHours: "24 hours",
    defaultServices: ["150 kW DC fast chargers", "Two-wheeler swap dock", "Solar canopy"]
  },
  "public-toilet": {
    category: "public-utilities",
    label: "Public Toilet",
    archKind: "street-kiosk",
    defaultHours: "05:00 \u2013 23:00",
    defaultServices: ["Accessible restrooms", "Drinking water point", "Attendant desk"]
  },
  "water-tank": {
    category: "public-utilities",
    label: "Water Tank",
    archKind: "water-tower",
    defaultHours: "Municipal Utility (24x7)",
    defaultServices: ["Overhead reservoir", "District pressure supply", "Telemetry valve"]
  },
  "electricity-substation": {
    category: "public-utilities",
    label: "Electricity Substation",
    archKind: "substation-yard",
    defaultHours: "Grid Utility (24x7)",
    defaultServices: ["132/33 kV step-down", "Transformer bays", "Grid protection"]
  },
  "water-treatment": {
    category: "public-utilities",
    label: "Water Treatment Plant",
    archKind: "water-plant",
    defaultHours: "24 hours",
    defaultServices: ["Clarifier basins", "RO & chlorination", "Quality testing lab"]
  },
  "waste-management": {
    category: "public-utilities",
    label: "Waste Management Facility",
    archKind: "waste-depot",
    defaultHours: "05:30 \u2013 20:00",
    defaultServices: ["Material recovery", "Composting bay", "E-waste & recycling drop"]
  },
  cemetery: {
    category: "public-utilities",
    label: "Cemetery",
    archKind: "memorial-cemetery",
    defaultHours: "06:00 \u2013 19:00",
    defaultServices: ["Memorial grounds", "Chapel pavilion", "Caretaker office"]
  },
  "tourist-attraction": {
    category: "tourism",
    label: "Tourist Attraction",
    archKind: "viewpoint-deck",
    defaultHours: "08:00 \u2013 21:00",
    defaultServices: ["Coastal beacon", "Guided heritage walks", "Souvenir gallery", "Photo deck"]
  },
  monument: {
    category: "tourism",
    label: "Monument",
    archKind: "monument-obelisk",
    defaultHours: "Open 24 hours",
    defaultServices: ["Founders memorial obelisk", "Plaque inscriptions", "Floodlit courtyard"]
  },
  museum: {
    category: "tourism",
    label: "Museum",
    archKind: "museum-heritage",
    defaultHours: "09:30 \u2013 18:30 (Tue\u2013Sun)",
    defaultServices: ["Maritime & urban history", "Sculpture galleries", "Archive cinema"]
  },
  "heritage-site": {
    category: "tourism",
    label: "Heritage Site",
    archKind: "museum-heritage",
    defaultHours: "08:00 \u2013 19:00",
    defaultServices: ["Preserved colonial customs hall", "Conservation plaque", "Guided tours"]
  },
  viewpoint: {
    category: "tourism",
    label: "Viewpoint",
    archKind: "viewpoint-deck",
    defaultHours: "05:30 \u2013 22:00",
    defaultServices: ["Panoramic ocean overlook", "Timber sunset deck", "Coin telescopes"]
  },
  salon: {
    category: "other-services",
    label: "Salon",
    archKind: "retail-shop",
    defaultHours: "09:00 \u2013 21:30",
    defaultServices: ["Hair styling & grooming", "Color studio", "Bridal lounge"]
  },
  spa: {
    category: "other-services",
    label: "Spa & Wellness Centre",
    archKind: "spa-pavilion",
    defaultHours: "09:00 \u2013 22:00",
    defaultServices: ["Ayurvedic therapies", "Aromatherapy massage", "Hydrotherapy & steam"]
  },
  laundry: {
    category: "other-services",
    label: "Laundry & Dryclean",
    archKind: "retail-shop",
    defaultHours: "07:30 \u2013 21:30",
    defaultServices: ["Express wash & fold", "Steam dry cleaning", "Doorstep pickup"]
  },
  "pet-shop": {
    category: "other-services",
    label: "Pet Shop",
    archKind: "retail-shop",
    defaultHours: "09:00 \u2013 21:00",
    defaultServices: ["Pet nutrition & treats", "Accessories & tanks", "Adoption advisory"]
  },
  "courier-office": {
    category: "other-services",
    label: "Courier Office",
    archKind: "retail-shop",
    defaultHours: "08:30 \u2013 20:30",
    defaultServices: ["Domestic & international air parcel", "Same-day drop", "Package tracking"]
  },
  "community-centre": {
    category: "other-services",
    label: "Community Centre",
    archKind: "civic-colonnade",
    defaultHours: "07:00 \u2013 22:00",
    defaultServices: ["Neighborhood hall", "Cultural events", "Senior citizens club"]
  },
  ngo: {
    category: "other-services",
    label: "NGO",
    archKind: "clinic-pavilion",
    defaultHours: "09:00 \u2013 18:30",
    defaultServices: ["Education & food drives", "Volunteer desk", "Disaster relief"]
  },
  "animal-hospital": {
    category: "other-services",
    label: "Animal Hospital",
    archKind: "clinic-pavilion",
    defaultHours: "24 hours",
    defaultServices: ["24x7 pet emergency", "Animal surgery", "Wildlife rescue ward"]
  },
  "veterinary-clinic": {
    category: "other-services",
    label: "Veterinary Clinic",
    archKind: "clinic-pavilion",
    defaultHours: "08:30 \u2013 20:30",
    defaultServices: ["Pet checkups", "Vaccinations", "Grooming & diagnostics"]
  }
};
var ALL_PLACE_SUBTYPES = Object.keys(SUBTYPE_META);
var ORIGIN_LAT = 25.7617;
var ORIGIN_LON = -80.1918;
var METERS_PER_DEG_LAT = 110782;
var METERS_PER_DEG_LON = 111320 * Math.cos(ORIGIN_LAT * Math.PI / 180);
function worldToGeo(x, z) {
  const lat = ORIGIN_LAT + -z / METERS_PER_DEG_LAT;
  const lon = ORIGIN_LON + x / METERS_PER_DEG_LON;
  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "W";
  return {
    lat: Number(lat.toFixed(6)),
    lon: Number(lon.toFixed(6)),
    formatted: `${Math.abs(lat).toFixed(4)}\xB0 ${latDir}, ${Math.abs(lon).toFixed(4)}\xB0 ${lonDir}`
  };
}

// src/freecity/raceCircuit.ts
var RACE_CIRCUIT_DRAFT = [
  [660, -108],
  [660, -60],
  [660, 0],
  [660, 60],
  [660, 120],
  [668, 150],
  [700, 170],
  [736, 150],
  [744, 110],
  [740, 70],
  [728, 40],
  [742, 10],
  [738, -30],
  [722, -60],
  [736, -90],
  [712, -106],
  [680, -110]
];
var RACE_CIRCUIT_CONTROL = RACE_CIRCUIT_DRAFT.map(([x, z]) => [
  700 + (x - 700) * 1.2,
  30 + (z - 30) * 1.2
]);

// src/config/civicLots.ts
var CIVIC_LOTS = [
  {
    id: "city-grocery",
    name: "City Grocery",
    kind: "supermarket",
    interactive: true,
    blockX: -240,
    blockZ: 120,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "hospital--480--480",
    name: "City General Hospital",
    kind: "hospital",
    interactive: false,
    blockX: -480,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "police-station--360--480",
    name: "Central Police Station",
    kind: "police-station",
    interactive: false,
    blockX: -360,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "fire-station--240--480",
    name: "Station 4 Fire House",
    kind: "fire-station",
    interactive: false,
    blockX: -240,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "restaurant--120--480",
    name: "Harbor Kitchen",
    kind: "restaurant",
    interactive: false,
    blockX: -120,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "cafe-0--480",
    name: "Corner Coffee House",
    kind: "cafe",
    interactive: false,
    blockX: 0,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "shopping-mall-120--480",
    name: "Riverside Mall",
    kind: "shopping-mall",
    interactive: false,
    blockX: 120,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "school-240--480",
    name: "Maple Street School",
    kind: "school",
    interactive: false,
    blockX: 240,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "apartments-360--480",
    name: "Linden Court Apartments",
    kind: "apartments",
    interactive: false,
    blockX: 360,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "hotel-480--480",
    name: "Bayview Grand Hotel",
    kind: "hotel",
    interactive: false,
    blockX: 480,
    blockZ: -480,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "office--480--240",
    name: "Meridian Office Tower",
    kind: "office",
    interactive: false,
    blockX: -480,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "bank--360--240",
    name: "First Civic Bank",
    kind: "bank",
    interactive: false,
    blockX: -360,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "petrol-station--240--240",
    name: "Quick Fuel Stop",
    kind: "petrol-station",
    interactive: false,
    blockX: -240,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "park--120--240",
    name: "Lakeside Park",
    kind: "park",
    interactive: false,
    blockX: -120,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "bus-stop-0--240",
    name: "Central Bus Terminal Stop",
    kind: "bus-stop",
    interactive: false,
    blockX: 0,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "railway-station-120--240",
    name: "Union Rail Station",
    kind: "railway-station",
    interactive: false,
    blockX: 120,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "nightclub-240--240",
    name: "Midnight Lounge",
    kind: "nightclub",
    interactive: false,
    blockX: 240,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "parking-garage-360--240",
    name: "Market Street Parking",
    kind: "parking-garage",
    interactive: false,
    blockX: 360,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  },
  {
    id: "industrial-480--240",
    name: "Northside Works",
    kind: "industrial",
    interactive: false,
    blockX: 480,
    blockZ: -240,
    width: 56,
    depth: 34,
    doorOffsetZ: -17.5,
    promptRadius: 3.2
  }
];
function civicLotDoorPoint(lot) {
  return [lot.blockX, lot.blockZ + lot.doorOffsetZ - 1.5];
}
var CIVIC_KIND_INFO = {
  supermarket: { label: "Supermarket", hours: "07:00 \u2013 22:00", services: ["Groceries", "Fresh produce", "Household goods", "Checkout"] },
  hospital: { label: "General Hospital", hours: "24 hours", services: ["Emergency department", "Outpatient clinic", "Pharmacy", "Maternity ward"] },
  "police-station": { label: "Police Station", hours: "24 hours", services: ["Report a crime", "Lost property", "Traffic enquiries"] },
  "fire-station": { label: "Fire Station", hours: "24 hours", services: ["Emergency response", "Fire safety checks"] },
  restaurant: { label: "Restaurant", hours: "11:30 \u2013 23:00", services: ["Dine-in", "Takeaway", "Private dining"] },
  cafe: { label: "Coffee House", hours: "06:30 \u2013 20:00", services: ["Coffee and tea", "Pastries", "Free Wi-Fi"] },
  "shopping-mall": { label: "Shopping Mall", hours: "10:00 \u2013 21:30", services: ["Fashion", "Electronics", "Food court", "Cinema"] },
  school: { label: "Primary School", hours: "08:00 \u2013 15:30 (weekdays)", services: ["Classrooms", "Playground", "Library"] },
  apartments: { label: "Apartment Complex", hours: "Residents only", services: ["Residential units", "Shared garden"] },
  hotel: { label: "Hotel", hours: "24 hours", services: ["Check-in", "Rooms", "Restaurant", "Concierge"] },
  office: { label: "Office Tower", hours: "08:30 \u2013 18:00 (weekdays)", services: ["Corporate offices", "Coworking"] },
  bank: { label: "Bank", hours: "10:00 \u2013 16:00 (weekdays)", services: ["Accounts", "ATM", "Loans"] },
  "petrol-station": { label: "Petrol Station", hours: "05:00 \u2013 00:00", services: ["Fuel", "Air and water", "Convenience store"] },
  park: { label: "Public Park", hours: "06:00 \u2013 21:00", services: ["Walking paths", "Benches", "Pond"] },
  "bus-stop": { label: "Bus Stop", hours: "05:30 \u2013 23:30", services: ["City bus routes", "Timetable"] },
  "railway-station": { label: "Railway Station", hours: "04:30 \u2013 01:00", services: ["Ticket counter", "Platforms", "Waiting area"] },
  nightclub: { label: "Night Bar", hours: "20:00 \u2013 04:00", services: ["Live DJ & dance floor", "VIP bottle service", "Rooftop sky lounge", "Signature cocktails"] },
  "parking-garage": { label: "Parking Garage", hours: "24 hours", services: ["Short-stay parking", "Monthly passes"] },
  industrial: { label: "Industrial Works", hours: "06:00 \u2013 18:00 (weekdays)", services: ["Manufacturing", "Warehousing", "Staff only"] }
};

// src/config/landmarkLayout.ts
var LANDMARK_LAYOUT = {
  "personal-hq": { world: [0, 0, 0], atlasPct: [53.2, 39.2] },
  "youtube-studio": { world: [-120, 0, 240], atlasPct: [41.2, 52.8] },
  "ai-research-center": { world: [360, 0, 0], atlasPct: [63.5, 35.5] },
  "project-lab": { world: [360, 0, -120], atlasPct: [65.2, 29.2] },
  "tech-campus": { world: [480, 0, 0], atlasPct: [71.5, 31.8] },
  "gaming-center": { world: [120, 0, 240], atlasPct: [50.2, 57.6] },
  "grand-cinema": { world: [0, 0, 240], atlasPct: [46.2, 56.6] },
  "social-hub": { world: [-240, 0, 240], atlasPct: [38, 56.4] },
  soundstage: { world: [240, 0, 240], atlasPct: [55.8, 56.2] },
  "open-university": { world: [360, 0, 360], atlasPct: [78.6, 54] },
  "harbor-commerce": { world: [120, 0, -360], atlasPct: [67.8, 16] }
};

// src/config/destinations.ts
var DESTINATIONS_URLS = {
  personalWebsite: "https://github.com/bankutech",
  youtube: "https://www.youtube.com",
  github: "https://github.com/bankutech",
  openai: "https://openai.com",
  google: "https://www.google.com",
  linkedin: "https://www.linkedin.com/in/sagnik-mitra-5b0028347",
  instagram: "https://www.instagram.com",
  spotify: "https://open.spotify.com",
  amazon: "https://www.amazon.com",
  gaming: "https://store.steampowered.com",
  cinema: "https://vimeo.com",
  university: "https://ocw.mit.edu"
};
var GITHUB_PROJECTS = [
  {
    id: "bodha-ai",
    title: "Bodha AI \xB7 Marketplace Recommendation & Pricing Engine",
    tagline: "AI marketplace recommendations & break-even pricing across Amazon, Flipkart and Snapdeal",
    description: "Built the backend and pricing logic for a team of 5. Playwright scrapers fall back to cached data when a site fails to load. Break-even price is calculated from platform commission, 18% GST and freight cost, paired with AI marketplace recommendations.",
    technologies: ["Node.js", "Express.js", "SQLite", "Playwright", "Google Gemini API"],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: "2026",
    highlight: "1st Prize (Open Innovation), ACM-W Make-A-Thon 3.0"
  },
  {
    id: "clauseguard",
    title: "ClauseGuard \xB7 AI Legal Contract Analyzer",
    tagline: "Flags risky clauses in PDF contracts behind a secured REST API",
    description: "Extracts text from PDF contracts and flags clauses under 12 risk categories. Results are stored in SQLite behind a REST API, with JWT login and role-based access so users only see their own documents.",
    technologies: ["Node.js", "Express.js", "SQLite", "REST APIs", "JWT Authentication"],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: "2026",
    highlight: "12 risk categories with per-user access control"
  },
  {
    id: "ai-memory-assistant",
    title: "AI Memory Assistant \xB7 Dementia Care Application",
    tagline: "AI-assisted memory recall & daily care companion",
    description: "Assistive dementia-care web application combining Gemini conversational support, structured routine reminders, and caregiver context tracking.",
    technologies: ["Google Gemini API", "LLM Integration", "React", "Node.js"],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: "2026",
    highlight: "Healthcare & Dementia Care AI"
  },
  {
    id: "moodwave",
    title: "Moodwave \xB7 Emotion-Adaptive Music Player",
    tagline: "Emotion-adaptive music platform backed by normalized MySQL schema",
    description: "Designed a 3NF MySQL schema with foreign keys for 1,000+ seeded records and playlists, and wrote the JOIN queries behind emotion-adaptive music recommendations.",
    technologies: ["React", "Node.js", "Express.js", "MySQL"],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: "2025",
    highlight: "3NF schema with 1,000+ seeded records"
  },
  {
    id: "researcx",
    title: "ResearcX \xB7 Scientific Research Intelligence Startup",
    tagline: "AI-powered scientific literature synthesis & discovery workspace",
    description: "Research intelligence startup helping students and scientists organize technical literature, surface insights, and accelerate paper analysis with generative AI.",
    technologies: ["Next.js", "TypeScript", "Python", "Google Gemini API"],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: "2026",
    highlight: "Research Intelligence Startup"
  }
];
var YOUTUBE_VIDEOS = [
  {
    id: "vid-1",
    title: "Architecting a Living 3D City Inside the Browser",
    duration: "18:42",
    views: "Devlog \xB7 Part 01",
    playlist: "Graphics Engineering",
    description: "Deep dive into instanced architecture, procedural PBR window lighting, and spatial audio synthesis.",
    url: DESTINATIONS_URLS.youtube
  },
  {
    id: "vid-2",
    title: "Designing Golden-Hour Atmospheric Lighting & Wet Roads",
    duration: "14:15",
    views: "Devlog \xB7 Part 02",
    playlist: "Cinematic Shaders",
    description: "How ACES tone mapping, sky scattering, and dynamic roughness transform urban realism at sunset and night.",
    url: DESTINATIONS_URLS.youtube
  },
  {
    id: "vid-3",
    title: "Building Seamless Building Interiors & Elevator Sequences",
    duration: "22:08",
    views: "Devlog \xB7 Part 03",
    playlist: "Open World Architecture",
    description: "Scene streaming strategies that keep a massive city and detailed multi-floor offices smooth.",
    url: DESTINATIONS_URLS.youtube
  }
];
var FEATURED_CINEMA_MOVIE = {
  id: "featured-cinema-loop",
  youtubeId: "Wb8Tq_HD4E8",
  title: "Grand Cinema \xB7 Featured Movie (Auto-Repeat)",
  shareUrl: "https://youtu.be/Wb8Tq_HD4E8?si=v9-Hn4capwZQc5re",
  embedLoopUrl: "https://www.youtube.com/embed/Wb8Tq_HD4E8?autoplay=1&loop=1&playlist=Wb8Tq_HD4E8&rel=0&playsinline=1&enablejsapi=1",
  embedMutedLoopUrl: "https://www.youtube.com/embed/Wb8Tq_HD4E8?autoplay=1&mute=1&loop=1&playlist=Wb8Tq_HD4E8&controls=1&rel=0&playsinline=1&enablejsapi=1",
  embedSingleUrl: "https://www.youtube.com/embed/Wb8Tq_HD4E8?autoplay=1&rel=0&playsinline=1&enablejsapi=1"
};
var CINEMA_SHOWREELS = [
  {
    id: FEATURED_CINEMA_MOVIE.id,
    title: "Featured Screening \xB7 Continuous Loop",
    duration: "LOOP \u221E",
    views: "Now Showing \xB7 Auto-Repeat",
    playlist: "Featured Movie",
    description: "Continuous looping feature presentation embedded live in Grand Cinema Auditorium.",
    url: FEATURED_CINEMA_MOVIE.shareUrl
  },
  {
    id: "reel-1",
    title: "Meridian Waterfront Dusk Reel",
    duration: "04:12",
    views: "Showreel \xB7 4K Master",
    playlist: "Cinematography",
    description: "Sweeping harbour passes across Bayview Key, East Meridian Ave, and illuminated skyline silhouettes.",
    url: DESTINATIONS_URLS.cinema
  },
  {
    id: "reel-2",
    title: "Stormfront & Rain Reflections Cut",
    duration: "03:28",
    views: "Showreel \xB7 Grading",
    playlist: "Lookdev Study",
    description: "Real-time asphalt specular response, mist attenuation, and intersection light bounces under heavy rain.",
    url: DESTINATIONS_URLS.cinema
  },
  {
    id: "reel-3",
    title: "Interior Architectural Walkthroughs",
    duration: "05:45",
    views: "Showreel \xB7 Spatial",
    playlist: "Interior Lighting",
    description: "Curated transitions from bustling coastal avenues into quiet studio lounges, caf\xE9s, and lab floors.",
    url: DESTINATIONS_URLS.cinema
  }
];
var SOCIAL_PROFILES = [
  { platform: "GitHub", handle: "@bankutech", url: DESTINATIONS_URLS.github, desc: "Hackathon projects, scrapers, REST APIs and data work" },
  { platform: "LinkedIn", handle: "in/sagnik-mitra-5b0028347", url: DESTINATIONS_URLS.linkedin, desc: "Career history, certifications & hackathon wins" },
  { platform: "YouTube", handle: "@OpenCityStudio", url: DESTINATIONS_URLS.youtube, desc: "Graphics breakdowns, devlogs & creative coding sessions" },
  { platform: "Instagram", handle: "@opencity.visuals", url: DESTINATIONS_URLS.instagram, desc: "Urban renders, architectural photography & WIP frames" }
];
var BUILDING_DESTINATIONS = [
  {
    id: "personal-hq",
    name: "Developer Dream House",
    signText: "DREAM HOUSE",
    district: "downtown",
    category: "Developer Residence \xB7 3D Skill Museum",
    position: [...LANDMARK_LAYOUT["personal-hq"].world],
    entranceOffset: [0, 44],
    size: [74, 46, 74],
    exteriorStyle: "supertall-glass",
    interiorId: "personal-hq",
    websiteUrl: DESTINATIONS_URLS.personalWebsite,
    description: "Sagnik Mitra\u2019s futuristic multi-floor Developer Dream House \u2014 featuring 27 3D skill trophies across 4 dedicated tech rooms, 5 interactive project displays, Achievement Hall, Certification Gallery, and Rooftop Terrace.",
    interactionType: "hybrid",
    accentColor: "#22d3ee",
    landmark: true,
    floors: 3,
    featuredItems: ["27 Physical 3D Skill Trophies", "5 Interactive 3D Projects", "Achievement Hall & Cert Gallery"]
  },
  {
    id: "youtube-studio",
    name: "YouTube Studio",
    signText: "YOUTUBE STUDIO",
    district: "entertainment",
    category: "Media \xB7 Broadcast & Creator Hub",
    position: [...LANDMARK_LAYOUT["youtube-studio"].world],
    entranceOffset: [0, -34],
    size: [58, 92, 54],
    exteriorStyle: "media-tower",
    interiorId: "youtube-studio",
    websiteUrl: DESTINATIONS_URLS.youtube,
    description: "Acoustic broadcast studio and creator tower featuring a live recording booth, editing workstations, and a giant screening wall.",
    interactionType: "hybrid",
    accentColor: "#e04f5f",
    landmark: true,
    floors: 18,
    featuredItems: ["Recording Studio & Gear", "Channel Playlists & Videos", "Direct YouTube Launch"]
  },
  {
    id: "ai-research-center",
    name: "AI Research Center",
    signText: "AI LAB",
    district: "technology",
    category: "AI / ML \xB7 Research Facility",
    position: [...LANDMARK_LAYOUT["ai-research-center"].world],
    entranceOffset: [-34, 0],
    size: [58, 138, 62],
    exteriorStyle: "parametric-lab",
    interiorId: "ai-lab",
    websiteUrl: DESTINATIONS_URLS.openai,
    description: "Parametric teal-glass laboratory with an isolated server vault, neural telemetry screens, and interactive AI experiment consoles.",
    interactionType: "hybrid",
    accentColor: "#2ec4b6",
    landmark: true,
    floors: 28,
    featuredItems: ["Server Vault & Telemetry", "AI Model Dashboards", "Research Experiments"]
  },
  {
    id: "project-lab",
    name: "Project Lab",
    signText: "PROJECT LAB",
    district: "technology",
    category: "Developer \xB7 GitHub Showcase",
    position: [...LANDMARK_LAYOUT["project-lab"].world],
    entranceOffset: [-34, 0],
    size: [58, 72, 54],
    exteriorStyle: "dev-foundry",
    interiorId: "project-lab",
    websiteUrl: DESTINATIONS_URLS.github,
    description: "Software engineering studio with dedicated workstations showcasing GitHub repositories, live architecture specs, and demos.",
    interactionType: "hybrid",
    accentColor: "#8ea4bd",
    landmark: true,
    floors: 12,
    featuredItems: ["4 Interactive Project Desks", "Tech Stack & Architecture", "GitHub Repositories"]
  },
  {
    id: "tech-campus",
    name: "Tech Innovation Campus",
    signText: "TECH CAMPUS",
    district: "technology",
    category: "Technology \xB7 Search & Cloud",
    position: [...LANDMARK_LAYOUT["tech-campus"].world],
    entranceOffset: [-38, 0],
    size: [68, 64, 66],
    exteriorStyle: "innovation-campus",
    interiorId: "tech-campus",
    websiteUrl: DESTINATIONS_URLS.google,
    description: "Terraced solar-canopy innovation campus dedicated to cloud productivity tools, search engineering, and architectural systems.",
    interactionType: "hybrid",
    accentColor: "#4da3ff",
    landmark: true,
    floors: 10,
    featuredItems: ["Cloud Workspace Showcase", "Search Systems Terminal", "External Tech Portal"]
  },
  {
    id: "gaming-center",
    name: "Gaming Center",
    signText: "GAMING CENTER",
    district: "entertainment",
    category: "Entertainment \xB7 Esports & Arcade",
    position: [...LANDMARK_LAYOUT["gaming-center"].world],
    entranceOffset: [0, -32],
    size: [56, 48, 52],
    exteriorStyle: "esports-arena",
    interiorId: "gaming-center",
    websiteUrl: DESTINATIONS_URLS.gaming,
    description: "Contemporary esports & gaming arena equipped with competition rigs, console lounge, and interactive game launcher terminals.",
    interactionType: "hybrid",
    accentColor: "#9b72ff",
    landmark: true,
    floors: 6,
    featuredItems: ["PC & Console Lounge", "Vehicle Drift Challenge", "Game Library Launcher"]
  },
  {
    id: "grand-cinema",
    name: "Grand Cinema",
    signText: "CINEMA",
    district: "entertainment",
    category: "Media \xB7 Film & Presentations",
    position: [...LANDMARK_LAYOUT["grand-cinema"].world],
    entranceOffset: [0, -32],
    size: [58, 42, 54],
    exteriorStyle: "art-deco-cinema",
    interiorId: "grand-cinema",
    websiteUrl: DESTINATIONS_URLS.cinema,
    description: "Art Deco heritage cinema palace with illuminated marquee, velvet lobby, and screening room for keynotes and showcase reels.",
    interactionType: "hybrid",
    accentColor: "#ff7b54",
    landmark: true,
    floors: 4,
    featuredItems: ["Showreel Screening Hall", "Interactive Presentations", "Media Archive"]
  },
  {
    id: "social-hub",
    name: "Social Media Hub",
    signText: "SOCIAL HUB",
    district: "entertainment",
    category: "Community \xB7 Social Profiles",
    position: [...LANDMARK_LAYOUT["social-hub"].world],
    entranceOffset: [32, 0],
    size: [52, 82, 52],
    exteriorStyle: "social-loft",
    interiorId: "social-hub",
    websiteUrl: DESTINATIONS_URLS.instagram,
    description: "Modern creative gallery connecting LinkedIn, Instagram, GitHub, and YouTube profiles inside an interactive exhibition loft.",
    interactionType: "hybrid",
    accentColor: "#e082a9",
    landmark: true,
    floors: 15,
    featuredItems: ["LinkedIn & GitHub Links", "Visual Render Gallery", "Creator Social Wall"]
  },
  {
    id: "soundstage",
    name: "Audio Soundstage",
    signText: "SOUNDSTAGE",
    district: "entertainment",
    category: "Music \xB7 Podcasts & Audio",
    position: [...LANDMARK_LAYOUT["soundstage"].world],
    entranceOffset: [-32, 0],
    size: [54, 46, 52],
    exteriorStyle: "acoustic-hall",
    interiorId: "soundstage",
    websiteUrl: DESTINATIONS_URLS.spotify,
    description: "Warm timber-and-glass music lounge and podcast studio highlighting curated playlists and interactive WebAudio controls.",
    interactionType: "hybrid",
    accentColor: "#58b874",
    landmark: true,
    floors: 5,
    featuredItems: ["Listening Lounge", "Curated Engineering Playlists", "Spotify Launch"]
  },
  {
    id: "open-university",
    name: "Open University",
    signText: "UNIVERSITY",
    district: "university",
    category: "Education \xB7 Library & Labs",
    position: [...LANDMARK_LAYOUT["open-university"].world],
    entranceOffset: [0, -34],
    size: [68, 52, 58],
    exteriorStyle: "academic-quad",
    interiorId: "university",
    websiteUrl: DESTINATIONS_URLS.university,
    description: "Sandstone and brick academic library housing degrees, verified certifications, technical publications, and research coursework.",
    interactionType: "hybrid",
    accentColor: "#d9a45b",
    landmark: true,
    floors: 7,
    featuredItems: ["Academic Library Hall", "Degrees & Certifications", "Research Papers"]
  },
  {
    id: "harbor-commerce",
    name: "Harbor Commerce Center",
    signText: "COMMERCE HUB",
    district: "industrial",
    category: "Commerce \xB7 Logistics & Cloud",
    position: [...LANDMARK_LAYOUT["harbor-commerce"].world],
    entranceOffset: [0, 34],
    size: [74, 44, 58],
    exteriorStyle: "logistics-hub",
    interiorId: "harbor-commerce",
    websiteUrl: DESTINATIONS_URLS.amazon,
    description: "Industrial trade and logistics command hub positioned beside the automated container yard and freight docks.",
    interactionType: "hybrid",
    accentColor: "#e08e45",
    landmark: true,
    floors: 5,
    featuredItems: ["Supply Chain Telemetry", "E-Commerce Architecture", "External Portal"]
  }
];

// src/config/cityLayout.ts
var BLOCK_STEP = 120;
var ROAD_COORDS = [-540, -420, -300, -180, -60, 60, 180, 300, 420, 540];
var BAYVIEW_ISLAND_CENTER = [-300, 820];
var NORTH_SOUTH_NAMES = /* @__PURE__ */ new Map([
  [-540, "Westside Pkwy"],
  [-420, "Cypress Ave"],
  [-300, "Bayview Causeway"],
  [-180, "Artisan Blvd"],
  [-60, "West Meridian Ave"],
  [60, "East Meridian Ave"],
  [180, "Neon Mile Ave"],
  [300, "Innovation Way"],
  [420, "Campus Pkwy"],
  [540, "East Perimeter Rd"]
]);
var EAST_WEST_NAMES = /* @__PURE__ */ new Map([
  [-540, "North Freight Rd"],
  [-420, "Harbor Line St"],
  [-300, "Foundry Blvd"],
  [-180, "HWY 1 \xB7 Coast Line"],
  [-60, "North Central St"],
  [60, "Plaza Grand Blvd"],
  [180, "Marquee Blvd"],
  [300, "Academic Row"],
  [420, "Ocean Drive"],
  [540, "Boardwalk Access"]
]);
function getDistrictAt(x, z) {
  if (z > 425)
    return "waterfront";
  const bx = Math.round(x / BLOCK_STEP) * BLOCK_STEP;
  const bz = Math.round(z / BLOCK_STEP) * BLOCK_STEP;
  if (bz >= 480)
    return "waterfront";
  if (bx >= 240 && bz === 360 || bx >= 360 && bz >= 240 && bz <= 360)
    return "university";
  if (bx >= -240 && bx <= 240 && bz >= 240 && bz <= 360)
    return "entertainment";
  if (bx >= 240 && bz >= -120 && bz <= 120)
    return "technology";
  if (bx >= -120 && bz <= -240)
    return "industrial";
  if (bx <= -240 && bz <= -240)
    return "suburbs";
  if (bx <= -240 && bz >= -120 && bz <= 360)
    return "residential";
  return "downtown";
}
function getStreetLabelAt(x, z) {
  if (x <= -575) {
    return x < -746 ? "Mega-Airport Runways" : "Mega-Airport Terminal Dr";
  }
  if (z > 550 && Math.abs(x - BAYVIEW_ISLAND_CENTER[0]) < 140) {
    return z > 720 ? "Bayview Key Overlook" : "Bayview Causeway Bridge";
  }
  let nearestX = ROAD_COORDS[0];
  let bestDx = Infinity;
  for (const rx of ROAD_COORDS) {
    const d = Math.abs(x - rx);
    if (d < bestDx) {
      bestDx = d;
      nearestX = rx;
    }
  }
  let nearestZ = ROAD_COORDS[0];
  let bestDz = Infinity;
  for (const rz of ROAD_COORDS) {
    const d = Math.abs(z - rz);
    if (d < bestDz) {
      bestDz = d;
      nearestZ = rz;
    }
  }
  const ns = NORTH_SOUTH_NAMES.get(nearestX) ?? "City Avenue";
  const ew = EAST_WEST_NAMES.get(nearestZ) ?? "Cross Street";
  if (bestDx < 18 && bestDz < 18)
    return `${ns} & ${ew}`;
  if (bestDx < 18)
    return ns;
  if (bestDz < 18)
    return ew;
  for (const dest of BUILDING_DESTINATIONS) {
    const dist = Math.hypot(x - dest.position[0], z - dest.position[2]);
    if (dist < 62)
      return `${dest.name} Plaza`;
  }
  return `Near ${ew}`;
}
var INITIAL_PARKED_VEHICLES = [
  {
    id: "car-downtown-apex",
    name: "Apex GT Coupe",
    vehicleClass: "sports",
    color: "#d93829",
    position: [-26, 0.04, 54],
    yaw: Math.PI / 2
  },
  {
    id: "car-downtown-viceroy",
    name: "Viceroy Executive",
    vehicleClass: "sedan",
    color: "#64748b",
    position: [28, 0.04, 54],
    yaw: -Math.PI / 2
  },
  {
    id: "car-downtown-police",
    name: "OCPD Interceptor",
    vehicleClass: "police",
    color: "#111827",
    position: [-54, 0.04, -22],
    yaw: 0
  },
  {
    id: "car-tech-suv",
    name: "Ridgeback 4x4",
    vehicleClass: "suv",
    color: "#2c5364",
    position: [306, 0.04, 24],
    yaw: 0
  },
  {
    id: "car-ent-bike",
    name: "Strider R1 Superbike",
    vehicleClass: "motorcycle",
    color: "#eab308",
    position: [-102, 0.04, 186],
    yaw: -Math.PI / 2
  },
  {
    id: "car-ent-sports",
    name: "Solaris V8 Spyder",
    vehicleClass: "sports",
    color: "#0ea5e9",
    position: [120, 0.04, 186],
    yaw: Math.PI / 2
  },
  {
    id: "car-uni-bus",
    name: "Transit Coach",
    vehicleClass: "bus",
    color: "#2563eb",
    position: [360, 0.04, 294],
    yaw: Math.PI / 2
  },
  {
    id: "car-ind-truck",
    name: "Hauler 600 Freight",
    vehicleClass: "truck",
    color: "#b45309",
    position: [120, 0.04, -306],
    yaw: -Math.PI / 2
  },
  {
    id: "car-waterfront-cruiser",
    name: "Viceroy Coastal",
    vehicleClass: "sports",
    color: "#f8fafc",
    position: [-270, 0.04, 414],
    yaw: Math.PI / 2
  },
  {
    id: "car-suburbs-suv",
    name: "Ridgeback Touring",
    vehicleClass: "suv",
    color: "#3f6212",
    position: [-360, 0.04, -294],
    yaw: Math.PI / 2
  },
  {
    id: "car-raceway-drift-1",
    name: "Kuroi RX-7 Drift Spec",
    vehicleClass: "drift",
    color: "#f97316",
    position: [645, 0.06, -80],
    yaw: Math.PI
  },
  {
    id: "car-raceway-drift-2",
    name: "Apex S15 Drift Pro",
    vehicleClass: "drift",
    color: "#06b6d4",
    position: [659, 0.06, -80],
    yaw: Math.PI
  },
  {
    id: "car-downtown-drift",
    name: "Solaris Drift Coupe",
    vehicleClass: "drift",
    color: "#a855f7",
    position: [54, 0.04, 148],
    yaw: 0
  },
  {
    id: "car-raceway-bike",
    name: "Apex GP-1000 Superbike",
    vehicleClass: "motorcycle",
    color: "#ef4444",
    position: [646, 0.06, -40],
    yaw: Math.PI
  },
  {
    id: "car-palmwood-bike",
    name: "Valkyrie 900R Moto",
    vehicleClass: "motorcycle",
    color: "#22d3ee",
    position: [-206, 0.04, -294],
    yaw: Math.PI / 2
  },
  {
    id: "car-downtown-cycle",
    name: "Trail Cycle",
    vehicleClass: "bicycle",
    color: "#10b981",
    position: [-74, 0.04, 54],
    yaw: Math.PI / 2
  },
  {
    id: "car-uni-cycle",
    name: "Campus Cruiser Cycle",
    vehicleClass: "bicycle",
    color: "#f59e0b",
    position: [294, 0.04, 326],
    yaw: 0
  },
  {
    id: "car-raceway-cycle",
    name: "Aero Track Cycle",
    vehicleClass: "bicycle",
    color: "#ec4899",
    position: [658, 0.06, -40],
    yaw: Math.PI
  },
  {
    id: "car-hospital-van-1",
    name: "FreeCity Medivac Van",
    vehicleClass: "ambulance",
    color: "#ffffff",
    position: [-450, 0.04, -424],
    yaw: Math.PI / 2
  },
  {
    id: "car-hospital-van-2",
    name: "Apex Trauma Hospital Van",
    vehicleClass: "ambulance",
    color: "#ffffff",
    position: [-54, 0.04, -120],
    yaw: 0
  },
  {
    id: "car-raceway-ambulance",
    name: "Trackside Medical Van",
    vehicleClass: "ambulance",
    color: "#ffffff",
    position: [700, 0.06, 100],
    yaw: Math.PI
  }
];

// src/config/cityPlacesData.ts
var CITY_FACILITIES = [
  {
    id: "fac-meridian-corporate",
    name: "Meridian Corporate Plaza",
    subType: "corporate-office",
    x: -141,
    z: -21,
    w: 32,
    d: 32,
    h: 92,
    facing: "north",
    isBuildingShell: true,
    color: "#52718f",
    trimColor: "#1e293b",
    description: "Headquarters tower housing legal, finance, and urban planning firms in Downtown Core."
  },
  {
    id: "fac-downtown-reserve-bank",
    name: "Downtown Reserve Bank & Vault",
    subType: "bank",
    x: -99,
    z: -21,
    w: 32,
    d: 32,
    h: 22,
    facing: "north",
    color: "#e6dfd1",
    trimColor: "#1e293b",
    description: "Central commercial banking branch with safe-deposit vaults and 24-hour ATM foyer."
  },
  {
    id: "fac-apex-financial",
    name: "Apex Financial Holdings",
    subType: "financial-institution",
    x: -141,
    z: 21,
    w: 32,
    d: 32,
    h: 76,
    facing: "south",
    isBuildingShell: true,
    color: "#3d5873",
    trimColor: "#0f172a",
    description: "Institutional wealth management, treasury services, and maritime trade credit."
  },
  {
    id: "fac-central-metro",
    name: "Central Plaza Train Station",
    subType: "railway-station",
    x: -99,
    z: 21,
    w: 32,
    d: 32,
    h: 11,
    facing: "east",
    color: "#1e293b",
    trimColor: "#22d3ee",
    description: "Primary downtown rapid-transit interchange linking East Meridian Ave and Waterfront."
  },
  {
    id: "fac-municipal-corp",
    name: "FreeCity Municipal Corporation",
    subType: "municipal-corporation",
    x: 99,
    z: -21,
    w: 32,
    d: 32,
    h: 26,
    facing: "north",
    color: "#e4ddd0",
    trimColor: "#334155",
    description: "City Hall civic administration, urban GIS office, and municipal council chambers."
  },
  {
    id: "fac-district-court",
    name: "Sector 01 District Court",
    subType: "court",
    x: 141,
    z: -21,
    w: 32,
    d: 32,
    h: 24,
    facing: "north",
    color: "#ded7c8",
    trimColor: "#3b4250",
    description: "Colonnaded civic courthouse handling civil, commercial, and municipal proceedings."
  },
  {
    id: "fac-police-hq",
    name: "FreeCity Police Headquarters",
    subType: "police-hq",
    x: 99,
    z: 21,
    w: 32,
    d: 32,
    h: 30,
    facing: "south",
    color: "#cfd6de",
    trimColor: "#1d4ed8",
    description: "Central command & dispatch center for OCPD citywide patrol and traffic units."
  },
  {
    id: "fac-central-post-office",
    name: "Central Post & Telegraph Office",
    subType: "post-office",
    x: 133,
    z: 21,
    w: 14,
    d: 32,
    h: 16,
    facing: "south",
    color: "#e5ddd0",
    trimColor: "#b91c1c",
    description: "Heritage postal hub providing Speed Post dispatch, parcel lockers, and civic banking."
  },
  {
    id: "fac-city-history-museum",
    name: "FreeCity Natural & Urban Museum",
    subType: "museum",
    x: 149,
    z: 21,
    w: 14,
    d: 32,
    h: 16,
    facing: "south",
    color: "#e9e0cf",
    trimColor: "#d97706",
    description: "Coastal maritime galleries, fossils, civic architecture models, and dome rotunda."
  },
  {
    id: "fac-apex-multispeciality",
    name: "Apex Multi-Speciality Hospital",
    subType: "multispeciality-hospital",
    x: -21,
    z: -141,
    w: 32,
    d: 32,
    h: 44,
    facing: "north",
    color: "#f1f5f9",
    trimColor: "#dc2626",
    description: "Tertiary care center with 24x7 trauma ICU, cardiology wing, and rooftop helipad."
  },
  {
    id: "fac-meridian-emergency",
    name: "Meridian Emergency Care Centre",
    subType: "emergency-care",
    x: 21,
    z: -141,
    w: 32,
    d: 32,
    h: 18,
    facing: "north",
    color: "#e2e8f0",
    trimColor: "#ef4444",
    description: "Dedicated urgent trauma triage unit with dual ambulance bay."
  },
  {
    id: "fac-passport-office",
    name: "Sector 01 Passport Seva Kendra",
    subType: "passport-office",
    x: -21,
    z: -99,
    w: 32,
    d: 32,
    h: 22,
    facing: "south",
    color: "#cbd5e1",
    trimColor: "#1d4ed8",
    description: "Citizen passport issuance, biometric verification, and travel documentation center."
  },
  {
    id: "fac-central-library",
    name: "Central Public Library",
    subType: "library",
    x: 21,
    z: -99,
    w: 32,
    d: 32,
    h: 18,
    facing: "south",
    color: "#dfd5c3",
    trimColor: "#6b4f3a",
    description: "Domed civic library with archival reading rooms, civic map room, and study decks."
  },
  {
    id: "fac-grand-meridian-complex",
    name: "Grand Meridian Shopping Complex",
    subType: "shopping-complex",
    x: 99,
    z: -141,
    w: 32,
    d: 32,
    h: 28,
    facing: "north",
    color: "#d8dee6",
    trimColor: "#ec4899",
    description: "Multi-level downtown retail gallery with flagship electronics, fashion, and cafe deck."
  },
  {
    id: "fac-hive-coworking",
    name: "The Hive Coworking Hub",
    subType: "coworking-space",
    x: 141,
    z: -141,
    w: 32,
    d: 32,
    h: 58,
    facing: "north",
    isBuildingShell: true,
    color: "#66829c",
    trimColor: "#38bdf8",
    description: "24x7 shared founder workspace, meeting studios, and rooftop demo terrace."
  },
  {
    id: "fac-meridian-departmental",
    name: "Meridian Departmental Store",
    subType: "departmental-store",
    x: 99,
    z: -99,
    w: 32,
    d: 32,
    h: 18,
    facing: "south",
    color: "#e5e7eb",
    trimColor: "#db2777",
    description: "Three-floor household, homeware, apparel, and daily goods department store."
  },
  {
    id: "fac-central-diagnostic",
    name: "Central Diagnostic Laboratory",
    subType: "diagnostic-lab",
    x: 141,
    z: -99,
    w: 32,
    d: 32,
    h: 14,
    facing: "south",
    color: "#eef2f7",
    trimColor: "#0284c7",
    description: "Automated pathology, MRI imaging, and clinical diagnostics center."
  },
  {
    id: "fac-plaza-food-court",
    name: "Plaza Grand Food Court",
    subType: "food-court",
    x: -21,
    z: 99,
    w: 32,
    d: 32,
    h: 14,
    facing: "north",
    color: "#e8d8c4",
    trimColor: "#f97316",
    description: "Airy glass-atrium dining hall featuring regional kitchens, grills, and dessert kiosks."
  },
  {
    id: "fac-sector-convention",
    name: "Sector 01 Convention Centre",
    subType: "convention-centre",
    x: 13,
    z: 99,
    w: 14,
    d: 32,
    h: 18,
    facing: "north",
    color: "#d4dce6",
    trimColor: "#a855f7",
    description: "Vaulted civic exhibition and tech summit auditorium on Plaza Grand Blvd."
  },
  {
    id: "fac-royal-theatre",
    name: "Grand Meridian Repertory Theatre",
    subType: "theatre",
    x: 29,
    z: 99,
    w: 14,
    d: 32,
    h: 17,
    facing: "north",
    color: "#431424",
    trimColor: "#fbbf24",
    description: "Live repertory drama house, acoustic concert hall, and orchestra box office."
  },
  {
    id: "fac-goldcrest-hotel",
    name: "Goldcrest Luxury Hotel",
    subType: "hotel",
    x: -21,
    z: 141,
    w: 32,
    d: 32,
    h: 64,
    facing: "south",
    isBuildingShell: true,
    color: "#d8cbb8",
    trimColor: "#f59e0b",
    description: "Upscale city-center hotel overlooking Central Plaza Park."
  },
  {
    id: "fac-meridian-gym",
    name: "Meridian Fitness & Gym Club",
    subType: "gym",
    x: 21,
    z: 141,
    w: 32,
    d: 32,
    h: 16,
    facing: "south",
    color: "#334155",
    trimColor: "#22d3ee",
    description: "Glass-fronted athletic club with free weights, turf track, and recovery studio."
  },
  {
    id: "fac-skyline-tower-a",
    name: "Skyline Residential Tower",
    subType: "residential-tower",
    x: 99,
    z: 99,
    w: 32,
    d: 32,
    h: 112,
    facing: "north",
    isBuildingShell: true,
    color: "#8f9aa6",
    trimColor: "#1e293b",
    description: "High-rise residential condominium tower with sky lounge and podium retail."
  },
  {
    id: "fac-east-meridian-complex",
    name: "East Meridian Entertainment Complex",
    subType: "entertainment-complex",
    x: 141,
    z: 99,
    w: 32,
    d: 32,
    h: 26,
    facing: "north",
    color: "#2e294e",
    trimColor: "#c084fc",
    description: "Bowling lanes, VR arcade, retail boutiques, and multi-screen entertainment hub."
  },
  {
    id: "fac-city-dental-hospital",
    name: "City Dental & Implant Hospital",
    subType: "dental-hospital",
    x: 99,
    z: 141,
    w: 32,
    d: 32,
    h: 14,
    facing: "south",
    color: "#f1f5f9",
    trimColor: "#06b6d4",
    description: "Specialized oral healthcare hospital with orthodontics and surgical suites."
  },
  {
    id: "fac-apex-electronics",
    name: "Apex Electronics Emporium",
    subType: "electronics-shop",
    x: 141,
    z: 141,
    w: 32,
    d: 32,
    h: 16,
    facing: "south",
    color: "#1e293b",
    trimColor: "#38bdf8",
    description: "Computers, audio gear, home automation, and device service bar."
  },
  {
    id: "fac-quantum-it-park",
    name: "Quantum Cloud IT Park",
    subType: "it-park",
    x: 219,
    z: -120,
    w: 32,
    d: 68,
    h: 72,
    facing: "west",
    color: "#5b829c",
    trimColor: "#0ea5e9",
    description: "Twin-wing cloud engineering campus connected by an elevated glass skybridge."
  },
  {
    id: "fac-vanguard-software",
    name: "Vanguard Software Labs",
    subType: "software-company",
    x: 261,
    z: -120,
    w: 32,
    d: 68,
    h: 54,
    facing: "east",
    color: "#7aa0b8",
    trimColor: "#2563eb",
    description: "Enterprise developer tools, distributed systems, and product engineering studio."
  },
  {
    id: "fac-east-engineering-college",
    name: "East Corridor Engineering College",
    subType: "engineering-college",
    x: 459,
    z: -141,
    w: 32,
    d: 32,
    h: 26,
    facing: "north",
    color: "#c9a67d",
    trimColor: "#7c2d12",
    description: "Robotics, aerospace, and computer engineering campus next to Tech Corridor."
  },
  {
    id: "fac-apex-training-centre",
    name: "Apex Skill & Coding Training Centre",
    subType: "training-centre",
    x: 501,
    z: -141,
    w: 32,
    d: 32,
    h: 20,
    facing: "north",
    color: "#94a3b8",
    trimColor: "#f59e0b",
    description: "Technical bootcamp, cloud certification workshops, and career lab."
  },
  {
    id: "fac-innovation-ev-hub",
    name: "Innovation Way EV Supercharging Hub",
    subType: "ev-charging",
    x: 459,
    z: -99,
    w: 32,
    d: 32,
    h: 8,
    facing: "south",
    color: "#e2e8f0",
    trimColor: "#10b981",
    description: "Solar-canopy high-speed DC electric vehicle charging station."
  },
  {
    id: "fac-tech-parking-deck",
    name: "Tech Park Multi-Level Parking",
    subType: "parking-building",
    x: 501,
    z: -99,
    w: 32,
    d: 32,
    h: 18,
    facing: "south",
    color: "#9ca3af",
    trimColor: "#2563eb",
    description: "Five-level commuter parking structure serving Tech Corridor campuses."
  },
  {
    id: "fac-st-jude-private-hospital",
    name: "St. Jude Private Hospital",
    subType: "private-hospital",
    x: 219,
    z: -21,
    w: 32,
    d: 32,
    h: 36,
    facing: "north",
    color: "#f8fafc",
    trimColor: "#dc2626",
    description: "Full-service private surgical hospital with maternity and pediatric wings."
  },
  {
    id: "fac-tech-clinic",
    name: "Tech Corridor Medical Clinic",
    subType: "clinic",
    x: 261,
    z: -21,
    w: 32,
    d: 32,
    h: 12,
    facing: "north",
    color: "#eef2f6",
    trimColor: "#0ea5e9",
    description: "Walk-in outpatient clinic, family medicine, and preventive care."
  },
  {
    id: "fac-careplus-pharmacy",
    name: "CarePlus 24x7 Pharmacy",
    subType: "pharmacy",
    x: 219,
    z: 21,
    w: 32,
    d: 32,
    h: 11,
    facing: "south",
    color: "#e2e8f0",
    trimColor: "#16a34a",
    description: "Round-the-clock pharmacy dispensing prescriptions and medical supplies."
  },
  {
    id: "fac-ambulance-station",
    name: "Rapid Response Ambulance Station",
    subType: "ambulance-station",
    x: 261,
    z: 21,
    w: 32,
    d: 32,
    h: 11,
    facing: "south",
    color: "#f1f5f9",
    trimColor: "#dc2626",
    description: "Emergency paramedic dispatch station serving Downtown and Tech Corridor."
  },
  {
    id: "fac-horizon-multiplex",
    name: "Horizon Multiplex Cinema",
    subType: "multiplex",
    x: 219,
    z: 99,
    w: 32,
    d: 32,
    h: 22,
    facing: "north",
    color: "#232946",
    trimColor: "#f43f5e",
    description: "Eight-screen IMAX and laser projection cinema complex."
  },
  {
    id: "fac-bytebite-fastfood",
    name: "ByteBite Fast-Food Outlet",
    subType: "fast-food",
    x: 261,
    z: 99,
    w: 32,
    d: 32,
    h: 10,
    facing: "north",
    color: "#f8fafc",
    trimColor: "#ea580c",
    description: "Quick-service wraps, burgers, and late-night takeaway counter."
  },
  {
    id: "fac-artisan-bakery",
    name: "Artisan Roast Bakery & Patisserie",
    subType: "bakery",
    x: 219,
    z: 141,
    w: 32,
    d: 32,
    h: 11,
    facing: "south",
    color: "#eadbc8",
    trimColor: "#b45309",
    description: "Wood-fired sourdough loaves, pastries, and specialty coffee counter."
  },
  {
    id: "fac-eastside-metro",
    name: "Eastside Tech Train Station",
    subType: "railway-station",
    x: 261,
    z: 141,
    w: 32,
    d: 32,
    h: 11,
    facing: "south",
    color: "#1e293b",
    trimColor: "#22d3ee",
    description: "Elevated rapid train station serving Innovation Way and Tech Corridor."
  },
  {
    id: "fac-meridian-arts-college",
    name: "Meridian Arts & Science College",
    subType: "arts-science-college",
    x: 339,
    z: 99,
    w: 32,
    d: 32,
    h: 22,
    facing: "north",
    color: "#d4b895",
    trimColor: "#78350f",
    description: "Undergraduate college of humanities, pure sciences, economics, and design."
  },
  {
    id: "fac-apex-coaching",
    name: "Apex Competitive Coaching Centre",
    subType: "coaching-centre",
    x: 381,
    z: 99,
    w: 32,
    d: 32,
    h: 16,
    facing: "north",
    color: "#e2e8f0",
    trimColor: "#d97706",
    description: "Engineering, medical, and civil service test preparation academy."
  },
  {
    id: "fac-campus-hostel",
    name: "Campus Crest Student Hostel",
    subType: "hostel",
    x: 339,
    z: 141,
    w: 32,
    d: 32,
    h: 24,
    facing: "south",
    color: "#cbbba2",
    trimColor: "#334155",
    description: "Residential student dormitory wing with dining mess and study courts."
  },
  {
    id: "fac-innovation-pg",
    name: "Innovation PG Accommodation",
    subType: "pg-accommodation",
    x: 381,
    z: 141,
    w: 32,
    d: 32,
    h: 18,
    facing: "south",
    color: "#d8c4a6",
    trimColor: "#16a34a",
    description: "Furnished paying-guest residence for interns, students, and young engineers."
  },
  {
    id: "fac-east-substation",
    name: "Eastside Electricity Substation",
    subType: "electricity-substation",
    x: 459,
    z: 99,
    w: 32,
    d: 32,
    h: 12,
    facing: "north",
    color: "#64748b",
    trimColor: "#eab308",
    description: "132/33 kV grid step-down transformer yard powering eastern city districts."
  },
  {
    id: "fac-rto-office",
    name: "Sector 01 RTO & Vehicle Licensing Office",
    subType: "rto-office",
    x: 501,
    z: 99,
    w: 32,
    d: 32,
    h: 14,
    facing: "north",
    color: "#e5e7eb",
    trimColor: "#1d4ed8",
    description: "Regional Transport Office for driving tests, licence issuance, and registration."
  },
  {
    id: "fac-east-car-service",
    name: "East Perimeter Car Service Centre",
    subType: "car-service",
    x: 459,
    z: 141,
    w: 32,
    d: 32,
    h: 12,
    facing: "south",
    color: "#94a3b8",
    trimColor: "#f97316",
    description: "Multi-bay mechanical service, wheel alignment, and EV battery diagnostics."
  },
  {
    id: "fac-apex-vehicle-showroom",
    name: "Apex Motors Vehicle Showroom",
    subType: "vehicle-showroom",
    x: 501,
    z: 141,
    w: 32,
    d: 32,
    h: 15,
    facing: "south",
    color: "#cbd5e1",
    trimColor: "#ef4444",
    description: "Glass-walled automotive dealership featuring sports coupes and electric SUVs."
  },
  {
    id: "fac-govt-hospital",
    name: "FreeCity Government Hospital",
    subType: "government-hospital",
    x: -501,
    z: -141,
    w: 32,
    d: 32,
    h: 34,
    facing: "north",
    color: "#e8eef5",
    trimColor: "#dc2626",
    description: "Public general hospital providing free emergency, surgical, and outpatient care."
  },
  {
    id: "fac-midtown-intl-school",
    name: "Midtown International School",
    subType: "international-school",
    x: -459,
    z: -141,
    w: 32,
    d: 32,
    h: 20,
    facing: "north",
    color: "#e9dcb8",
    trimColor: "#2563eb",
    description: "Accredited K-12 international school with STEM labs and turf play yard."
  },
  {
    id: "fac-west-vet-clinic",
    name: "Westside Veterinary Clinic",
    subType: "veterinary-clinic",
    x: -501,
    z: -99,
    w: 32,
    d: 32,
    h: 10,
    facing: "south",
    color: "#eef6f0",
    trimColor: "#10b981",
    description: "Neighborhood companion-animal clinic, immunizations, and pet care."
  },
  {
    id: "fac-cypress-community",
    name: "Cypress Community Centre",
    subType: "community-centre",
    x: -459,
    z: -99,
    w: 32,
    d: 32,
    h: 14,
    facing: "south",
    color: "#dfd4c0",
    trimColor: "#0284c7",
    description: "Civic auditorium, neighborhood meetings, library annex, and cultural classes."
  },
  {
    id: "fac-midtown-cultural-hall",
    name: "Midtown Public Cultural Hall",
    subType: "community-centre",
    x: -381,
    z: -141,
    w: 32,
    d: 32,
    h: 16,
    facing: "north",
    color: "#e5ddd0",
    trimColor: "#0284c7",
    description: "Neighborhood exhibition gallery, acoustic recital hall, and community plaza."
  },
  {
    id: "fac-midtown-family-clinic",
    name: "Midtown Family Wellness Clinic",
    subType: "clinic",
    x: -339,
    z: -141,
    w: 32,
    d: 32,
    h: 16,
    facing: "north",
    color: "#e8eef5",
    trimColor: "#ef4444",
    description: "Neighborhood family clinic offering outpatient diagnostics, pediatrics, and urgent walk-in care."
  },
  {
    id: "fac-midtown-digital-library",
    name: "West Midtown Public Reading Library",
    subType: "library",
    x: -381,
    z: -99,
    w: 32,
    d: 32,
    h: 18,
    facing: "south",
    color: "#e6dfd3",
    trimColor: "#f59e0b",
    description: "Rotunda library with study halls, digital archive stations, and quiet reading rooms."
  },
  {
    id: "fac-midtown-creator-cowork",
    name: "Westside Creator Coworking Studio",
    subType: "coworking-space",
    x: -339,
    z: -99,
    w: 32,
    d: 32,
    h: 18,
    facing: "south",
    color: "#e2e8f0",
    trimColor: "#38bdf8",
    description: "24x7 shared design desks, podcast booths, and startup studio lounges."
  },
  {
    id: "fac-artisan-clothing",
    name: "Artisan Avenue Clothing Store",
    subType: "clothing-store",
    x: -261,
    z: -141,
    w: 32,
    d: 32,
    h: 14,
    facing: "north",
    color: "#f0dfd5",
    trimColor: "#ec4899",
    description: "Boutique apparel, tailoring studio, and seasonal fashion house."
  },
  {
    id: "fac-cypress-furniture",
    name: "Cypress Home Furniture Store",
    subType: "furniture-store",
    x: -219,
    z: -141,
    w: 32,
    d: 32,
    h: 16,
    facing: "north",
    color: "#d9cbb8",
    trimColor: "#78350f",
    description: "Two-story timber furniture showroom and interior decor gallery."
  },
  {
    id: "fac-midtown-society",
    name: "Midtown Cooperative Housing Society",
    subType: "housing-society",
    x: -261,
    z: -99,
    w: 32,
    d: 32,
    h: 22,
    facing: "south",
    color: "#c8b89f",
    trimColor: "#2e5939",
    description: "Low-rise brick courtyard housing society with shared central greens."
  },
  {
    id: "fac-seva-ngo",
    name: "Seva Civic NGO & Relief Trust",
    subType: "ngo",
    x: -219,
    z: -99,
    w: 32,
    d: 32,
    h: 12,
    facing: "south",
    color: "#e5eee8",
    trimColor: "#059669",
    description: "Non-profit community welfare office running youth tutoring and food drives."
  },
  {
    id: "fac-west-animal-hospital",
    name: "Westside Animal Hospital",
    subType: "animal-hospital",
    x: -501,
    z: -21,
    w: 32,
    d: 32,
    h: 13,
    facing: "north",
    color: "#eef6f0",
    trimColor: "#16a34a",
    description: "24-hour veterinary surgical hospital and wildlife rehabilitation center."
  },
  {
    id: "fac-west-water-tank",
    name: "Westside Overhead Water Tank",
    subType: "water-tank",
    x: -459,
    z: -21,
    w: 32,
    d: 32,
    h: 28,
    facing: "north",
    color: "#cbd5e1",
    trimColor: "#0284c7",
    description: "Elevated municipal reservoir maintaining Midtown water pressure."
  },
  {
    id: "fac-cypress-apartments",
    name: "Cypress Brick Apartments",
    subType: "apartment",
    x: -501,
    z: 21,
    w: 32,
    d: 32,
    h: 28,
    facing: "south",
    isBuildingShell: true,
    color: "#c29979",
    trimColor: "#363b42",
    description: "Mid-rise neighborhood apartment block with street-level balconies."
  },
  {
    id: "fac-west-boulevard-bistro",
    name: "West Boulevard Espresso & Bistro",
    subType: "cafe",
    x: -459,
    z: 21,
    w: 32,
    d: 32,
    h: 14,
    facing: "south",
    color: "#f5e1bf",
    trimColor: "#fb923c",
    description: "Warm neighborhood cafe serving fresh pastries, espresso, and garden patio seating."
  },
  {
    id: "fac-midtown-local-market",
    name: "Midtown Open Local Market",
    subType: "local-market",
    x: -381,
    z: -21,
    w: 32,
    d: 32,
    h: 8,
    facing: "north",
    color: "#e7d5b8",
    trimColor: "#ea580c",
    description: "Bustling covered bazaar of fresh produce, spice stalls, flowers, and street goods."
  },
  {
    id: "fac-midtown-govt-service",
    name: "Midtown Citizen Service Centre",
    subType: "govt-service-centre",
    x: -339,
    z: -21,
    w: 32,
    d: 32,
    h: 14,
    facing: "north",
    color: "#e5e7eb",
    trimColor: "#2563eb",
    description: "Public e-governance kiosk for civic certificates, ID updates, and utilities."
  },
  {
    id: "fac-west-grocery-shop",
    name: "West Meridian Grocery Shop",
    subType: "grocery-shop",
    x: -381,
    z: 21,
    w: 32,
    d: 32,
    h: 10,
    facing: "south",
    color: "#dfd5c5",
    trimColor: "#16a34a",
    description: "Neighborhood grocery provisioning fresh produce, staples, and dairy."
  },
  {
    id: "fac-central-playground",
    name: "Central Children's Playground",
    subType: "playground",
    x: -339,
    z: 21,
    w: 32,
    d: 32,
    h: 6,
    facing: "south",
    solidCollider: false,
    color: "#4ade80",
    trimColor: "#f59e0b",
    description: "Community play park with slides, swing frames, and shaded parent benches."
  },
  {
    id: "fac-cypress-govt-office",
    name: "Cypress Grove Government Office",
    subType: "government-office",
    x: -261,
    z: -21,
    w: 32,
    d: 32,
    h: 18,
    facing: "north",
    color: "#d8d2c7",
    trimColor: "#1e3a8a",
    description: "District civil engineering, land registry, and municipal revenue office."
  },
  {
    id: "fac-artisan-bistro",
    name: "Artisan Bistro & Restaurant",
    subType: "restaurant",
    x: -219,
    z: -21,
    w: 32,
    d: 32,
    h: 11,
    facing: "north",
    color: "#dfc7b0",
    trimColor: "#b91c1c",
    description: "Neighborhood restaurant featuring open-air terrace tables and evening grill."
  },
  {
    id: "fac-westside-craft-showroom",
    name: "Midtown Design & Craft Gallery",
    subType: "showroom",
    x: -269,
    z: 21,
    w: 14,
    d: 32,
    h: 16,
    facing: "south",
    color: "#e2e8f0",
    trimColor: "#ec4899",
    description: "Modern ceramics, custom furniture, and architectural lighting exhibition hall."
  },
  {
    id: "fac-cypress-reading-hall",
    name: "Cypress Corner Reading Archive",
    subType: "library",
    x: -253,
    z: 21,
    w: 14,
    d: 32,
    h: 16,
    facing: "south",
    color: "#ede9fe",
    trimColor: "#f59e0b",
    description: "Community lending library with urban architecture collections and quiet study bays."
  },
  {
    id: "fac-midtown-showroom",
    name: "Midtown Design & Living Showroom",
    subType: "showroom",
    x: -219,
    z: 21,
    w: 32,
    d: 32,
    h: 15,
    facing: "south",
    color: "#e2e8f0",
    trimColor: "#ec4899",
    description: "Architectural lighting, tile, and kitchen design exhibition gallery."
  },
  {
    id: "fac-palmcrest-gated",
    name: "Palmcrest Gated Community",
    subType: "gated-community",
    x: -480,
    z: 120,
    w: 78,
    d: 78,
    h: 14,
    facing: "east",
    solidCollider: false,
    color: "#e8dfd1",
    trimColor: "#15803d",
    description: "Walled residential enclave with security gatehouse, clubhouse, and private villas."
  },
  {
    id: "fac-west-swimming-pool",
    name: "Westside Aquatic Swimming Pool",
    subType: "swimming-pool",
    x: -501,
    z: 219,
    w: 32,
    d: 32,
    h: 8,
    facing: "north",
    solidCollider: false,
    color: "#e2e8f0",
    trimColor: "#06b6d4",
    description: "Public 50-meter lap swimming pool, deck cabanas, and training lanes."
  },
  {
    id: "fac-west-sports-complex",
    name: "Westside Indoor Sports Complex",
    subType: "sports-complex",
    x: -459,
    z: 219,
    w: 32,
    d: 32,
    h: 18,
    facing: "north",
    color: "#cbd5e1",
    trimColor: "#a855f7",
    description: "Indoor badminton, basketball, squash courts, and athletics hall."
  },
  {
    id: "fac-west-metro",
    name: "Westside Bayview Train Station",
    subType: "railway-station",
    x: -501,
    z: 261,
    w: 32,
    d: 32,
    h: 11,
    facing: "south",
    color: "#1e293b",
    trimColor: "#22d3ee",
    description: "Western rapid-transit train terminal connecting Midtown and Oceanfront."
  },
  {
    id: "fac-west-residential-tower",
    name: "Westside Vista Residential Tower",
    subType: "residential-tower",
    x: -459,
    z: 261,
    w: 32,
    d: 32,
    h: 74,
    facing: "south",
    isBuildingShell: true,
    color: "#b8a993",
    trimColor: "#334155",
    description: "20-storey residential apartment tower overlooking Midtown Botanical Garden."
  },
  {
    id: "fac-west-bus-terminal",
    name: "Westside Intercity Bus Terminal",
    subType: "bus-terminal",
    x: -360,
    z: 219,
    w: 72,
    d: 32,
    h: 10,
    facing: "north",
    color: "#cbd5e1",
    trimColor: "#2563eb",
    description: "Multi-bay rail and intercity coach terminal with covered boarding concourse."
  },
  {
    id: "fac-west-auto-stand",
    name: "Westside Junction Auto Stand",
    subType: "auto-stand",
    x: -381,
    z: 261,
    w: 32,
    d: 32,
    h: 6,
    facing: "south",
    solidCollider: false,
    color: "#eab308",
    trimColor: "#15803d",
    description: "Prepaid three-wheeler auto-rickshaw stand serving Westside Bus Terminal."
  },
  {
    id: "fac-west-taxi-stand",
    name: "Westside Central Taxi Stand",
    subType: "taxi-stand",
    x: -339,
    z: 261,
    w: 32,
    d: 32,
    h: 6,
    facing: "south",
    solidCollider: false,
    color: "#facc15",
    trimColor: "#0f172a",
    description: "24-hour yellow cab queue shelter and dispatch bay."
  },
  {
    id: "fac-gis-research-inst",
    name: "Institute of Urban GIS Research",
    subType: "research-institution",
    x: 459,
    z: 219,
    w: 32,
    d: 32,
    h: 26,
    facing: "north",
    color: "#b8946e",
    trimColor: "#0ea5e9",
    description: "Geospatial mapping, smart-transit, and climate simulation research institute."
  },
  {
    id: "fac-academic-apartments",
    name: "Academic Row Faculty Apartments",
    subType: "apartment",
    x: 501,
    z: 219,
    w: 32,
    d: 32,
    h: 26,
    facing: "north",
    isBuildingShell: true,
    color: "#c9b393",
    trimColor: "#5c3c31",
    description: "University faculty residential suites adjacent to the stadium."
  },
  {
    id: "fac-scholars-hostel",
    name: "Scholars Block B Hostel",
    subType: "hostel",
    x: 459,
    z: 261,
    w: 32,
    d: 32,
    h: 22,
    facing: "south",
    color: "#c29979",
    trimColor: "#78350f",
    description: "On-campus undergraduate residence hall and shared dining commons."
  },
  {
    id: "fac-campus-gym",
    name: "Campus Athletics & Gym Pavilion",
    subType: "gym",
    x: 501,
    z: 261,
    w: 32,
    d: 32,
    h: 15,
    facing: "south",
    color: "#475569",
    trimColor: "#f59e0b",
    description: "University weight room, indoor track, and student wellness center."
  },
  {
    id: "fac-open-city-engineering",
    name: "FreeCity College of Engineering",
    subType: "engineering-college",
    x: 459,
    z: 339,
    w: 32,
    d: 32,
    h: 28,
    facing: "north",
    color: "#b58d6b",
    trimColor: "#d9cbb3",
    description: "Flagship engineering school featuring AI, civil, and robotics laboratories."
  },
  {
    id: "fac-campus-library",
    name: "Campus Press & Reference Library",
    subType: "library",
    x: 501,
    z: 339,
    w: 32,
    d: 32,
    h: 20,
    facing: "north",
    color: "#d4c3a3",
    trimColor: "#854d0e",
    description: "University archival reading rotunda and 24-hour thesis study hall."
  },
  {
    id: "fac-academic-cafe",
    name: "Academic Row Cafe & Tea House",
    subType: "cafe",
    x: 459,
    z: 381,
    w: 32,
    d: 32,
    h: 10,
    facing: "south",
    color: "#d9c6ab",
    trimColor: "#059669",
    description: "Campus espresso bar, filter coffee, and outdoor study patio."
  },
  {
    id: "fac-campus-clinic",
    name: "Campus Medical & Dental Clinic",
    subType: "clinic",
    x: 501,
    z: 381,
    w: 32,
    d: 32,
    h: 12,
    facing: "south",
    color: "#f1f5f9",
    trimColor: "#ef4444",
    description: "University student health dispensary, dental care, and pharmacy."
  },
  {
    id: "fac-neon-shopping-mall",
    name: "Neon Mile Shopping Mall",
    subType: "shopping-mall",
    x: 99,
    z: 339,
    w: 32,
    d: 32,
    h: 30,
    facing: "north",
    color: "#e2e8f0",
    trimColor: "#ec4899",
    description: "Upscale coastal shopping mall with skylight atrium and designer boutiques."
  },
  {
    id: "fac-marquee-multiplex",
    name: "Marquee Multiplex Theatre",
    subType: "multiplex",
    x: 141,
    z: 339,
    w: 32,
    d: 32,
    h: 24,
    facing: "north",
    color: "#2e2545",
    trimColor: "#f97316",
    description: "Art Deco neon multiplex with premieres, 4DX halls, and rooftop terrace."
  },
  {
    id: "fac-studio-showroom",
    name: "Studio Row Flagship Showroom",
    subType: "showroom",
    x: 99,
    z: 381,
    w: 32,
    d: 32,
    h: 18,
    facing: "south",
    color: "#cbd5e1",
    trimColor: "#a855f7",
    description: "Audio-visual hardware, home cinema, and luxury interiors showcase."
  },
  {
    id: "fac-neon-arcade",
    name: "Neon Arcade Gaming Lounge",
    subType: "gaming-centre",
    x: 133,
    z: 381,
    w: 14,
    d: 32,
    h: 16,
    facing: "south",
    color: "#1e1b4b",
    trimColor: "#8b5cf6",
    description: "Retro arcade cabinets, VR arenas, and late-night esports pods."
  },
  {
    id: "fac-skyline-nightclub",
    name: "Echelon Lounge & Night Club",
    subType: "club",
    x: 149,
    z: 381,
    w: 14,
    d: 32,
    h: 16,
    facing: "south",
    color: "#0f172a",
    trimColor: "#e879f9",
    description: "Live DJ rooftop deck, soundproof dance floor, and late-night lounge booths."
  },
  {
    id: "fac-oceanfront-metro",
    name: "Oceanfront Train Station",
    subType: "railway-station",
    x: -21,
    z: 339,
    w: 32,
    d: 32,
    h: 11,
    facing: "north",
    color: "#1e293b",
    trimColor: "#22d3ee",
    description: "Direct rapid train gate serving Neon Mile, Cinema, and Oceanfront Boardwalk."
  },
  {
    id: "fac-marquee-food-court",
    name: "Marquee Plaza Food Court",
    subType: "food-court",
    x: 21,
    z: 339,
    w: 32,
    d: 32,
    h: 14,
    facing: "north",
    color: "#ebd8c5",
    trimColor: "#fb923c",
    description: "Coastal street-market style indoor food court near the waterfront."
  },
  {
    id: "fac-marquee-parking",
    name: "Marquee Public Parking Building",
    subType: "parking-building",
    x: -21,
    z: 381,
    w: 32,
    d: 32,
    h: 18,
    facing: "south",
    color: "#9ca3af",
    trimColor: "#2563eb",
    description: "Multi-storey beachside parking garage with EV plug-in stalls."
  },
  {
    id: "fac-south-bank",
    name: "South Central Bank & FX",
    subType: "bank",
    x: 21,
    z: 381,
    w: 32,
    d: 32,
    h: 16,
    facing: "south",
    color: "#e5dfd1",
    trimColor: "#0ea5e9",
    description: "Retail banking, traveler foreign exchange, and 24-hour ATM vestibule."
  },
  {
    id: "fac-marquee-pg",
    name: "Marquee Co-Living PG",
    subType: "pg-accommodation",
    x: -141,
    z: 339,
    w: 32,
    d: 32,
    h: 20,
    facing: "north",
    color: "#f0d6c2",
    trimColor: "#16a34a",
    description: "Furnished urban co-living and PG studios steps from Neon Mile."
  },
  {
    id: "fac-south-pharmacy",
    name: "South Plaza Pharmacy",
    subType: "pharmacy",
    x: -99,
    z: 339,
    w: 32,
    d: 32,
    h: 10,
    facing: "north",
    color: "#f1f5f9",
    trimColor: "#16a34a",
    description: "Neighborhood pharmacy and wellness chemist."
  },
  {
    id: "fac-marquee-bakery",
    name: "Marquee Bakery & Gelato",
    subType: "bakery",
    x: -141,
    z: 381,
    w: 32,
    d: 32,
    h: 10,
    facing: "south",
    color: "#f2c6c2",
    trimColor: "#d97706",
    description: "Artisanal cakes, brioche, and coastal gelato bar."
  },
  {
    id: "fac-south-community-hall",
    name: "South Plaza Community Centre",
    subType: "community-centre",
    x: -107,
    z: 381,
    w: 14,
    d: 32,
    h: 14,
    facing: "south",
    color: "#e5ddd0",
    trimColor: "#0284c7",
    description: "Neighborhood cultural pavilion and senior recreation room."
  },
  {
    id: "fac-old-customs-heritage",
    name: "Old Harbor Customs Heritage Site",
    subType: "heritage-site",
    x: -91,
    z: 381,
    w: 14,
    d: 32,
    h: 15,
    facing: "south",
    color: "#e2d3ba",
    trimColor: "#b45309",
    description: "Preserved 19th-century stone port exchange and maritime heritage monument."
  },
  {
    id: "fac-causeway-garden",
    name: "Causeway Botanical Garden",
    subType: "garden",
    x: -240,
    z: 339,
    w: 74,
    d: 32,
    h: 6,
    facing: "north",
    solidCollider: false,
    color: "#3f7d45",
    trimColor: "#a3e635",
    description: "Landscaped coastal palm and orchid garden with stone pergolas and koi pond."
  },
  {
    id: "fac-causeway-playground",
    name: "Causeway Family Playground",
    subType: "playground",
    x: -259,
    z: 381,
    w: 34,
    d: 32,
    h: 6,
    facing: "south",
    solidCollider: false,
    color: "#4ade80",
    trimColor: "#fb923c",
    description: "Neighborhood children playfield with climbing tower, swings, and shaded benches."
  },
  {
    id: "fac-bayview-amusement-park",
    name: "Bayview WonderLand Amusement Park",
    subType: "amusement-park",
    x: -221,
    z: 381,
    w: 36,
    d: 32,
    h: 22,
    facing: "south",
    color: "#4c1d95",
    trimColor: "#f43f5e",
    description: "Coastal carnival theme park featuring observation wheel, carousel rides, and games."
  },
  {
    id: "fac-cypress-villa-1",
    name: "Cypress Grove Villa 1",
    subType: "villa",
    x: -381,
    z: 339,
    w: 28,
    d: 26,
    h: 11,
    facing: "north",
    color: "#f2e8dc",
    trimColor: "#7c2d12",
    description: "Two-storey coastal courtyard villa with terracotta hipped roof."
  },
  {
    id: "fac-cypress-villa-2",
    name: "Cypress Grove Villa 2",
    subType: "villa",
    x: -339,
    z: 339,
    w: 28,
    d: 26,
    h: 11,
    facing: "north",
    color: "#e7e1d3",
    trimColor: "#7c2d12",
    description: "Private veranda residence with shaded garden courtyard."
  },
  {
    id: "fac-cypress-house-1",
    name: "Cypress Street Residence 14",
    subType: "individual-house",
    x: -381,
    z: 381,
    w: 24,
    d: 22,
    h: 9,
    facing: "south",
    color: "#e8dfd1",
    trimColor: "#6b4f3a",
    description: "Detached family house with pitched roof and garden patio."
  },
  {
    id: "fac-cypress-house-2",
    name: "Cypress Street Residence 16",
    subType: "individual-house",
    x: -339,
    z: 381,
    w: 24,
    d: 22,
    h: 9,
    facing: "south",
    color: "#d9c3ae",
    trimColor: "#6b4f3a",
    description: "Single-family residential home overlooking Bayview Causeway approach."
  },
  {
    id: "fac-water-treatment-plant",
    name: "South Coast Water Treatment Plant",
    subType: "water-treatment",
    x: -480,
    z: 339,
    w: 76,
    d: 34,
    h: 10,
    facing: "north",
    color: "#94a3b8",
    trimColor: "#0ea5e9",
    description: "Municipal potable water purification facility with twin circular clarifier basins."
  },
  {
    id: "fac-serenity-cemetery",
    name: "West Coast Serenity Cemetery",
    subType: "cemetery",
    x: -480,
    z: 381,
    w: 76,
    d: 34,
    h: 8,
    facing: "south",
    solidCollider: false,
    color: "#3d5a40",
    trimColor: "#cbd5e1",
    description: "Peaceful walled memorial gardens with cypress walks and stone chapel."
  },
  {
    id: "fac-ocean-drive-resort",
    name: "Ocean Drive Luxury Beach Resort",
    subType: "resort",
    x: -480,
    z: 472,
    w: 72,
    d: 46,
    h: 22,
    facing: "north",
    color: "#f5efe6",
    trimColor: "#06b6d4",
    description: "Oceanfront palm resort featuring private lagoon pool deck and terrace suites."
  },
  {
    id: "fac-oceanfront-ev",
    name: "Oceanfront EV & Fuel Plaza",
    subType: "ev-charging",
    x: -381,
    z: 462,
    w: 32,
    d: 20,
    h: 8,
    facing: "north",
    color: "#e2e8f0",
    trimColor: "#10b981",
    description: "Coastal fast-charging plaza adjacent to Bayview Causeway."
  },
  {
    id: "fac-ocean-sunset-viewpoint",
    name: "Bayview Sunset Lookout Point",
    subType: "viewpoint",
    x: -381,
    z: 484,
    w: 32,
    d: 16,
    h: 7,
    facing: "south",
    solidCollider: false,
    color: "#92400e",
    trimColor: "#fcd34d",
    description: "Elevated oceanfront timber deck with panoramic telescopes over Bayview Causeway."
  },
  {
    id: "fac-causeway-taxi-stand",
    name: "Causeway Promenade Taxi Stand",
    subType: "taxi-stand",
    x: -339,
    z: 472,
    w: 32,
    d: 42,
    h: 6,
    facing: "north",
    solidCollider: false,
    color: "#facc15",
    trimColor: "#1e293b",
    description: "Beachfront cab rank serving Bayview Causeway and Skywatch Tower visitors."
  },
  {
    id: "fac-boardwalk-grand-hotel",
    name: "Boardwalk Oceanfront Grand Hotel",
    subType: "hotel",
    x: 0,
    z: 472,
    w: 64,
    d: 44,
    h: 46,
    facing: "north",
    isBuildingShell: true,
    color: "#f0d6c2",
    trimColor: "#f8fafc",
    description: "Iconic Art Deco beachfront hotel steps from Bayview Ferris Wheel."
  },
  {
    id: "fac-marina-convention",
    name: "Marina Convention & Expo Centre",
    subType: "convention-centre",
    x: 102,
    z: 472,
    w: 32,
    d: 44,
    h: 22,
    facing: "north",
    color: "#dbeafe",
    trimColor: "#6366f1",
    description: "Waterfront trade exposition hall and maritime summit auditorium."
  },
  {
    id: "fac-harbor-event-venue",
    name: "Harborfront Gala Event Venue",
    subType: "event-venue",
    x: 138,
    z: 472,
    w: 32,
    d: 44,
    h: 18,
    facing: "north",
    color: "#f5f3ff",
    trimColor: "#c026d3",
    description: "Waterfront concert lawn, banquet pavilions, and outdoor gala stage."
  },
  {
    id: "fac-east-beach-resort",
    name: "East Beach Coastal Resort & Spa",
    subType: "resort",
    x: 360,
    z: 472,
    w: 68,
    d: 46,
    h: 20,
    facing: "north",
    color: "#b9e2df",
    trimColor: "#0891b2",
    description: "Seaside resort with terraced balconies, spa pavilion, and ocean promenade."
  },
  {
    id: "fac-east-pier-attraction",
    name: "Boardwalk Coastal Aquarium & Tower",
    subType: "tourist-attraction",
    x: 469,
    z: 472,
    w: 20,
    d: 34,
    h: 22,
    facing: "north",
    color: "#bae6fd",
    trimColor: "#f59e0b",
    description: "Coastal scenic beacon tower, reef aquarium gallery, and oceanfront deck."
  },
  {
    id: "fac-east-pier-villa",
    name: "East Pier Oceanfront Villa",
    subType: "villa",
    x: 492,
    z: 472,
    w: 20,
    d: 34,
    h: 12,
    facing: "north",
    color: "#f5ede0",
    trimColor: "#0284c7",
    description: "Luxury waterfront estate with panoramic veranda overlooking the Pacific."
  },
  {
    id: "fac-bayview-island-villa",
    name: "Bayview Key Emerald Villa",
    subType: "villa",
    x: -338,
    z: 814,
    w: 24,
    d: 22,
    h: 11,
    facing: "east",
    color: "#f2eadc",
    trimColor: "#10b981",
    description: "Private island villa surrounded by coastal palms."
  },
  {
    id: "fac-bayview-island-resort",
    name: "Bayview Key Island Resort",
    subType: "resort",
    x: -260,
    z: 814,
    w: 28,
    d: 26,
    h: 15,
    facing: "west",
    color: "#f0d6c2",
    trimColor: "#06b6d4",
    description: "Boutique island resort with infinity pool and harbor yacht overlook."
  },
  {
    id: "fac-harbor-factory",
    name: "Harbor Heavy Manufacturing Factory",
    subType: "factory",
    x: 360,
    z: -360,
    w: 72,
    d: 64,
    h: 18,
    facing: "south",
    color: "#7c828a",
    trimColor: "#ea580c",
    description: "Sawtooth-roof precision manufacturing plant with twin exhaust stacks."
  },
  {
    id: "fac-waste-management",
    name: "Sector 01 Waste Management & Recycling",
    subType: "waste-management",
    x: 480,
    z: -360,
    w: 72,
    d: 62,
    h: 14,
    facing: "south",
    color: "#6b7280",
    trimColor: "#22c55e",
    description: "Automated material recovery depot, composting yard, and e-waste facility."
  },
  {
    id: "fac-north-petrol-pump",
    name: "North Freight Highway Petrol Pump",
    subType: "petrol-pump",
    x: -141,
    z: -360,
    w: 32,
    d: 62,
    h: 8,
    facing: "west",
    color: "#f1f5f9",
    trimColor: "#dc2626",
    description: "24x7 petrol, diesel, and heavy commercial fleet fueling plaza."
  },
  {
    id: "fac-north-car-service",
    name: "Foundry Fleet Car & Truck Service",
    subType: "car-service",
    x: -99,
    z: -360,
    w: 32,
    d: 62,
    h: 12,
    facing: "east",
    color: "#94a3b8",
    trimColor: "#f59e0b",
    description: "Commercial vehicle repair bays, tire service, and heavy diagnostics."
  },
  {
    id: "fac-palmwood-housing-society",
    name: "Palmwood Green Housing Society",
    subType: "housing-society",
    x: -240,
    z: -360,
    w: 74,
    d: 68,
    h: 18,
    facing: "south",
    solidCollider: false,
    color: "#d9cbb8",
    trimColor: "#15803d",
    description: "Suburban residential society with gated lawn courts and walking paths."
  },
  {
    id: "fac-palmwood-house-1",
    name: "Palmwood Villa Homestead A",
    subType: "individual-house",
    x: -501,
    z: -381,
    w: 22,
    d: 20,
    h: 9,
    facing: "north",
    color: "#e8dfd1",
    trimColor: "#6b4f3a",
    description: "Detached suburban home with front lawn and picket fence."
  },
  {
    id: "fac-palmwood-house-2",
    name: "Palmwood Villa Homestead B",
    subType: "individual-house",
    x: -459,
    z: -381,
    w: 22,
    d: 20,
    h: 9,
    facing: "north",
    color: "#c7d1c5",
    trimColor: "#6b4f3a",
    description: "Quiet neighborhood house along Westside Pkwy."
  },
  {
    id: "fac-palmwood-house-3",
    name: "Palmwood Villa Homestead C",
    subType: "individual-house",
    x: -501,
    z: -339,
    w: 22,
    d: 20,
    h: 9,
    facing: "south",
    color: "#cfd8e3",
    trimColor: "#6b4f3a",
    description: "Suburban detached house overlooking Palmwood Pond Park."
  },
  {
    id: "fac-palmwood-house-4",
    name: "Palmwood Villa Homestead D",
    subType: "individual-house",
    x: -459,
    z: -339,
    w: 22,
    d: 20,
    h: 9,
    facing: "south",
    color: "#e2d0ba",
    trimColor: "#6b4f3a",
    description: "Detached suburban residence with pitched roof and garden patio."
  },
  {
    id: "fac-central-plaza-park",
    name: "Central Plaza Fountain Park",
    subType: "park",
    x: -120,
    z: 120,
    w: 76,
    d: 76,
    h: 6,
    facing: "east",
    solidCollider: false,
    color: "#366b43",
    trimColor: "#22d3ee",
    description: "Landscaped downtown central park with marble fountain, benches, and shady palms."
  },
  {
    id: "fac-midtown-botanical-garden",
    name: "Midtown Botanical Pond Garden",
    subType: "garden",
    x: -360,
    z: 120,
    w: 76,
    d: 76,
    h: 6,
    facing: "east",
    solidCollider: false,
    color: "#366b43",
    trimColor: "#4ade80",
    description: "Tranquil botanical pond garden with stone promenade and mature oak canopy."
  },
  {
    id: "fac-university-quad-park",
    name: "Academic Quad Green Park",
    subType: "park",
    x: 240,
    z: 360,
    w: 76,
    d: 76,
    h: 6,
    facing: "north",
    solidCollider: false,
    color: "#366b43",
    trimColor: "#f59e0b",
    description: "Open University plaza park with ceremonial fountain and student benches."
  },
  {
    id: "fac-palmwood-pond-park",
    name: "Palmwood Lakeside Pond Park",
    subType: "park",
    x: -360,
    z: -360,
    w: 76,
    d: 76,
    h: 6,
    facing: "south",
    solidCollider: false,
    color: "#366b43",
    trimColor: "#38bdf8",
    description: "Suburban pond park surrounded by oaks and walking trails."
  },
  {
    id: "fac-university-stadium",
    name: "Open University Stadium",
    subType: "stadium",
    x: 360,
    z: 240,
    w: 76,
    d: 76,
    h: 16,
    facing: "west",
    solidCollider: false,
    color: "#337d46",
    trimColor: "#9e4b35",
    description: "Collegiate athletics track and stadium pitch with floodlit grandstands."
  },
  {
    id: "fac-harbor-warehouse",
    name: "Harbor Logistics Warehouse Terminal",
    subType: "warehouse",
    x: 0,
    z: -360,
    w: 72,
    d: 72,
    h: 14,
    facing: "south",
    solidCollider: false,
    color: "#64748b",
    trimColor: "#c2410c",
    description: "Automated intermodal container depot and freight distribution yard."
  },
  {
    id: "fac-east-industrial-estate",
    name: "East Harbor Industrial Estate",
    subType: "industrial-estate",
    x: 240,
    z: -360,
    w: 72,
    d: 72,
    h: 16,
    facing: "south",
    solidCollider: false,
    color: "#475569",
    trimColor: "#d97706",
    description: "Heavy crane container terminal and industrial logistics estate."
  },
  {
    id: "fac-grocery-atm",
    name: "City Grocery 24x7 ATM Kiosk",
    subType: "atm",
    x: -262,
    z: 151,
    w: 8,
    d: 8,
    h: 4.5,
    facing: "south",
    color: "#0f172a",
    trimColor: "#38bdf8"
  },
  {
    id: "fac-grocery-tea-stall",
    name: "Midtown Corner Chai & Tea Stall",
    subType: "tea-stall",
    x: -218,
    z: 151,
    w: 10,
    d: 8,
    h: 4.2,
    facing: "south",
    color: "#f5e8d0",
    trimColor: "#ea580c"
  },
  {
    id: "fac-hospital-pharmacy-kiosk",
    name: "Northgate Medical Pharmacy",
    subType: "pharmacy",
    x: -502,
    z: -449,
    w: 18,
    d: 14,
    h: 7,
    facing: "south",
    color: "#f1f5f9",
    trimColor: "#16a34a"
  },
  {
    id: "fac-hospital-juice-shop",
    name: "FreshPress Citrus Juice Shop",
    subType: "juice-shop",
    x: -458,
    z: -449,
    w: 10,
    d: 8,
    h: 4.2,
    facing: "south",
    color: "#fef3c7",
    trimColor: "#f97316"
  },
  {
    id: "fac-police-public-toilet",
    name: "North Civic Public Toilet",
    subType: "public-toilet",
    x: -382,
    z: -449,
    w: 12,
    d: 8,
    h: 4.5,
    facing: "south",
    color: "#e2e8f0",
    trimColor: "#0284c7"
  },
  {
    id: "fac-police-street-shop",
    name: "Stationery & Street Shop",
    subType: "street-shop",
    x: -338,
    z: -449,
    w: 10,
    d: 8,
    h: 4.2,
    facing: "south",
    color: "#e5e7eb",
    trimColor: "#ec4899"
  },
  {
    id: "fac-fire-street-food",
    name: "Harbor Line Street-Food Plaza",
    subType: "street-food",
    x: -142,
    z: -449,
    w: 14,
    d: 10,
    h: 4.5,
    facing: "south",
    color: "#fef08a",
    trimColor: "#dc2626"
  },
  {
    id: "fac-cafe-juice-bar",
    name: "Foundry Tropical Juice Bar",
    subType: "juice-shop",
    x: -22,
    z: -449,
    w: 10,
    d: 8,
    h: 4.2,
    facing: "south",
    color: "#ecfccb",
    trimColor: "#16a34a"
  },
  {
    id: "fac-cafe-tea-stall",
    name: "Harbor Line Tea Stall",
    subType: "tea-stall",
    x: 22,
    z: -449,
    w: 10,
    d: 8,
    h: 4.2,
    facing: "south",
    color: "#fde68a",
    trimColor: "#b45309"
  },
  {
    id: "fac-mall-atm",
    name: "Riverside Mall ATM Booth",
    subType: "atm",
    x: 98,
    z: -449,
    w: 8,
    d: 8,
    h: 4.5,
    facing: "south",
    color: "#0f172a",
    trimColor: "#38bdf8"
  },
  {
    id: "fac-mall-street-food",
    name: "Riverside Chaat & Grill Cart",
    subType: "street-food",
    x: 142,
    z: -449,
    w: 12,
    d: 9,
    h: 4.4,
    facing: "south",
    color: "#ffedd5",
    trimColor: "#ea580c"
  },
  {
    id: "fac-school-bus-stop",
    name: "Maple Street School Bus Stop",
    subType: "bus-stop",
    x: 240,
    z: -449,
    w: 14,
    d: 6,
    h: 4.2,
    facing: "south",
    solidCollider: false,
    color: "#334155",
    trimColor: "#22d3ee"
  },
  {
    id: "fac-bank-atm-hub",
    name: "First Civic 24x7 ATM Center",
    subType: "atm",
    x: -382,
    z: -209,
    w: 8,
    d: 8,
    h: 4.5,
    facing: "south",
    color: "#0f172a",
    trimColor: "#38bdf8"
  },
  {
    id: "fac-park-public-toilet",
    name: "Lakeside Park Public Toilet",
    subType: "public-toilet",
    x: -142,
    z: -209,
    w: 12,
    d: 8,
    h: 4.5,
    facing: "south",
    color: "#e2e8f0",
    trimColor: "#0284c7"
  },
  {
    id: "fac-park-tea-stall",
    name: "Lakeside Chai & Snacks Stall",
    subType: "tea-stall",
    x: -98,
    z: -209,
    w: 10,
    d: 8,
    h: 4.2,
    facing: "south",
    color: "#fef3c7",
    trimColor: "#d97706"
  },
  {
    id: "fac-bus-auto-stand",
    name: "Central Terminal Auto Stand",
    subType: "auto-stand",
    x: -22,
    z: -209,
    w: 18,
    d: 12,
    h: 5,
    facing: "south",
    solidCollider: false,
    color: "#eab308",
    trimColor: "#15803d"
  },
  {
    id: "fac-bus-taxi-stand",
    name: "Central Terminal Taxi Stand",
    subType: "taxi-stand",
    x: 22,
    z: -209,
    w: 18,
    d: 12,
    h: 5,
    facing: "south",
    solidCollider: false,
    color: "#facc15",
    trimColor: "#0f172a"
  },
  {
    id: "fac-rail-platform-yard",
    name: "Union Rail Station Platforms & Tracks",
    subType: "railway-station",
    x: 120,
    z: -209,
    w: 66,
    d: 16,
    h: 7.5,
    facing: "south",
    color: "#475569",
    trimColor: "#f59e0b",
    description: "Passenger rail platforms, twin broad-gauge tracks, and commuter coaches."
  },
  {
    id: "fac-eclipse-vip-plaza",
    name: "Eclipse VIP Lounge & Valet",
    subType: "club",
    x: 240,
    z: -209,
    w: 58,
    d: 16,
    h: 9,
    facing: "south",
    solidCollider: true,
    color: "#18181b",
    trimColor: "#ec4899",
    description: "Velvet-rope VIP arrival plaza, valet lounge, and open-air cocktail terrace for Eclipse Night Club."
  },
  {
    id: "fac-parking-street-shop",
    name: "Market Street Convenience Kiosk",
    subType: "street-shop",
    x: 360,
    z: -209,
    w: 12,
    d: 8,
    h: 4.5,
    facing: "south",
    color: "#e5e7eb",
    trimColor: "#ec4899"
  },
  {
    id: "fac-civic-disaster-centre",
    name: "Palmwood Disaster Management Centre",
    subType: "disaster-management",
    x: -262,
    z: -449,
    w: 18,
    d: 14,
    h: 9,
    facing: "south",
    color: "#cbd5e1",
    trimColor: "#f87171",
    description: "City emergency relief depot, flood rescue fleet command, and early-warning sirens."
  },
  {
    id: "fac-meridian-blood-bank",
    name: "Northside Red Cross Blood Bank",
    subType: "blood-bank",
    x: -218,
    z: -449,
    w: 18,
    d: 14,
    h: 8,
    facing: "south",
    color: "#fef2f2",
    trimColor: "#ef4444",
    description: "24x7 blood donor center, platelet cold storage, and emergency hospital supply."
  },
  {
    id: "fac-north-courier-office",
    name: "BlueDart Express Courier Office",
    subType: "courier-office",
    x: -98,
    z: -449,
    w: 16,
    d: 12,
    h: 7,
    facing: "south",
    color: "#f1f5f9",
    trimColor: "#0284c7",
    description: "Express air parcel dispatch, packaging counter, and same-day courier hub."
  },
  {
    id: "fac-maple-preschool",
    name: "Little Oaks Preschool & Montessori",
    subType: "preschool",
    x: 215,
    z: -449,
    w: 18,
    d: 14,
    h: 7,
    facing: "south",
    color: "#fef3c7",
    trimColor: "#f59e0b",
    description: "Early-childhood Montessori rooms, soft play garden, and daycare pavilion."
  },
  {
    id: "fac-maple-pet-shop",
    name: "Paws & Claws Pet Shop",
    subType: "pet-shop",
    x: 265,
    z: -449,
    w: 16,
    d: 12,
    h: 6,
    facing: "south",
    color: "#ecfdf5",
    trimColor: "#14b8a6",
    description: "Pet nutrition store, aquatics gallery, collars, and grooming accessories."
  },
  {
    id: "fac-oakwood-laundry",
    name: "Sparkle Dryclean & Laundry",
    subType: "laundry",
    x: 338,
    z: -449,
    w: 16,
    d: 12,
    h: 6,
    facing: "south",
    color: "#e0f2fe",
    trimColor: "#2dd4bf",
    description: "Express wash-and-fold service, steam press, and neighborhood linen drop."
  },
  {
    id: "fac-oakwood-salon",
    name: "Studio Luxe Hair & Beauty Salon",
    subType: "salon",
    x: 382,
    z: -449,
    w: 16,
    d: 12,
    h: 6.5,
    facing: "south",
    color: "#fdf2f8",
    trimColor: "#ec4899",
    description: "Modern hair styling studio, bridal salon, and unisex grooming parlor."
  },
  {
    id: "fac-coastview-spa",
    name: "Serenity Wellness & Ayurveda Spa",
    subType: "spa",
    x: 458,
    z: -449,
    w: 18,
    d: 12,
    h: 7,
    facing: "south",
    color: "#f0fdfa",
    trimColor: "#14b8a6",
    description: "Holistic massage suites, steam hydrotherapy rooms, and aromatherapy retreat."
  },
  {
    id: "fac-harbor-lodge",
    name: "Harbor Breeze Travellers Lodge",
    subType: "lodge",
    x: 502,
    z: -449,
    w: 18,
    d: 14,
    h: 11,
    facing: "south",
    color: "#e0e7ff",
    trimColor: "#818cf8",
    description: "Cozy harbor-side overnight lodge with luggage storage and early check-in."
  },
  {
    id: "fac-palmwood-guest-house",
    name: "Palmwood Maple Guest House",
    subType: "guest-house",
    x: -502,
    z: -209,
    w: 18,
    d: 14,
    h: 9,
    facing: "south",
    color: "#fef9c3",
    trimColor: "#6366f1",
    description: "Family-run garden guest house with private verandas and breakfast conservatory."
  },
  {
    id: "fac-founders-monument",
    name: "City Founders Heritage Monument",
    subType: "monument",
    x: -458,
    z: -209,
    w: 16,
    d: 14,
    h: 16,
    facing: "south",
    color: "#e7e5e4",
    trimColor: "#f59e0b",
    description: "Carved limestone obelisk and eternal bronze flame honoring Sector 01 pioneers."
  },
  {
    id: "fac-palmwood-garage",
    name: "Westside Wrench Auto Garage",
    subType: "garage",
    x: -338,
    z: -209,
    w: 16,
    d: 12,
    h: 7,
    facing: "south",
    color: "#d1d5db",
    trimColor: "#f97316",
    description: "All-make mechanical garage for brake repair, battery swap, and tire balancing."
  },
  {
    id: "fac-hwy1-car-wash",
    name: "HydroJet Automatic Car Wash",
    subType: "car-wash",
    x: -262,
    z: -209,
    w: 18,
    d: 14,
    h: 6.5,
    facing: "south",
    color: "#e0f2fe",
    trimColor: "#06b6d4",
    description: "Touchless automated gantry wash bay, ceramic foam sprayers, and vacuum lanes."
  },
  {
    id: "fac-hwy1-bike-showroom",
    name: "Apex Moto & Superbike Showroom",
    subType: "bike-showroom",
    x: -218,
    z: -209,
    w: 18,
    d: 14,
    h: 8.5,
    facing: "south",
    color: "#1e293b",
    trimColor: "#f97316",
    description: "Motorcycles, electric scooters, riding helmets, and test-ride paddock."
  },
  {
    id: "fac-harbor-car-showroom",
    name: "Meridian Motors Car Showroom",
    subType: "car-showroom",
    x: 334,
    z: -209,
    w: 22,
    d: 14,
    h: 9.5,
    facing: "south",
    color: "#f8fafc",
    trimColor: "#f97316",
    description: "Glass-front flagship automobile dealership for EVs, sedans, and SUVs."
  },
  {
    id: "fac-royal-palm-hotel-dining",
    name: "Royal Palm Hotel & Kitchen",
    subType: "restaurant",
    x: 386,
    z: -209,
    w: 18,
    d: 12,
    h: 7.5,
    facing: "south",
    color: "#fef3c7",
    trimColor: "#fb923c",
    description: "Signature hotel restaurant serving coastal seafood thalis, grills, and desserts."
  },
  {
    id: "fac-palmwood-street",
    name: "Palmwood Crest Residential Street",
    subType: "residential-street",
    x: -480,
    z: -360,
    w: 6,
    d: 6,
    h: 4,
    facing: "south",
    solidCollider: false,
    color: "#4ade80",
    trimColor: "#22c55e",
    description: "Tree-lined quiet residential lane serving Palmwood Sunset villas and homes."
  },
  {
    id: "fac-freecity-drift-circuit",
    name: "FreeCity Drift Raceway",
    subType: "race-track",
    x: 695,
    z: 30,
    w: 140,
    d: 280,
    h: 12,
    facing: "west",
    solidCollider: false,
    color: "#1c212b",
    trimColor: "#f97316",
    description: "Dedicated coastal tarmac drift circuit connected off East Blvd with starting grid, S-chicanes, grandstand, and pit medical van."
  },
  {
    id: "fac-freecity-intl-airport",
    name: "FreeCity International Mega-Airport",
    subType: "airport",
    x: -955,
    z: -60,
    w: 390,
    d: 760,
    h: 64,
    facing: "east",
    solidCollider: false,
    color: "#2e404e",
    trimColor: "#22d3ee",
    description: "Massive western international airport expansion with dual 780m parallel runways, wave-roof grand terminal, 6 jetbridge concourse gates, ATC tower, hangars, and active aircraft."
  },
  {
    id: "fac-grand-meridian-dining",
    name: "The Grand Meridian Fine Dining",
    subType: "restaurant",
    x: -160,
    z: -135,
    w: 20,
    d: 14,
    h: 10,
    facing: "south",
    color: "#1c1917",
    trimColor: "#d4af37",
    hours: "18:30 \u2013 23:30",
    services: ["Seven-course tasting menu", "Chef's table", "Private dining rooms", "Sommelier pairings"],
    description: "Multi-course fine dining with a glass chef\u2019s kitchen, two private rooms and a dedicated reservation counter."
  },
  {
    id: "fac-royal-spice-palace",
    name: "Royal Spice Palace",
    subType: "restaurant",
    x: -160,
    z: -95,
    w: 20,
    d: 14,
    h: 9,
    facing: "south",
    color: "#7c2d12",
    trimColor: "#f59e0b",
    hours: "11:30 \u2013 23:00",
    services: ["Traditional thali service", "Live tandoor kitchen", "Private family dining"],
    description: "Indian dining palace with a live kitchen, brass thali service and curtained family booths."
  },
  {
    id: "fac-seoul-korean-bbq",
    name: "Seoul Street Korean BBQ",
    subType: "restaurant",
    x: -125,
    z: -80,
    w: 20,
    d: 14,
    h: 9,
    facing: "south",
    color: "#111827",
    trimColor: "#ef4444",
    hours: "12:00 \u2013 00:30",
    services: ["Tabletop charcoal grills", "Hotpot tables", "Group dining"],
    description: "Korean barbecue hall with charcoal tabletop grills, hotpot bays and long group tables."
  },
  {
    id: "fac-imperial-buffet-house",
    name: "The Imperial Buffet House",
    subType: "restaurant",
    x: -85,
    z: -80,
    w: 20,
    d: 14,
    h: 10,
    facing: "south",
    color: "#3f2d1d",
    trimColor: "#eab308",
    hours: "11:00 \u2013 23:30",
    services: ["International buffet", "Live cooking counters", "Dessert station", "Private events"],
    description: "Grand international buffet with live cooking stations, a dessert carousel and event halls."
  },
  {
    id: "fac-sakura-japanese",
    name: "Sakura Japanese Kitchen",
    subType: "restaurant",
    x: -240,
    z: 440,
    w: 20,
    d: 14,
    h: 8,
    facing: "south",
    color: "#1f2937",
    trimColor: "#f9a8d4",
    hours: "12:00 \u2013 23:00",
    services: ["Sushi counter", "Ramen kitchen", "Teppanyaki tables", "Tatami rooms"],
    description: "Japanese kitchen with a sushi counter, ramen bar and two teppanyaki tables by the promenade."
  },
  {
    id: "fac-bella-italia",
    name: "Bella Italia Trattoria",
    subType: "restaurant",
    x: -160,
    z: 440,
    w: 18,
    d: 14,
    h: 8,
    facing: "south",
    color: "#fef3c7",
    trimColor: "#16a34a",
    hours: "11:30 \u2013 23:00",
    services: ["Wood-fired pizza oven", "Fresh pasta kitchen", "Italian desserts", "Outdoor seating"],
    description: "Trattoria with a domed wood-fired oven, pasta bench and terrace tables facing the boardwalk."
  },
  {
    id: "fac-skyline-rooftop",
    name: "Skyline Rooftop Restaurant",
    subType: "restaurant",
    x: 200,
    z: 440,
    w: 20,
    d: 14,
    h: 22,
    facing: "south",
    color: "#0f172a",
    trimColor: "#38bdf8",
    hours: "17:00 \u2013 23:30",
    services: ["Rooftop dining deck", "Panoramic city views", "Outdoor tables", "Evening service"],
    description: "Elevated rooftop restaurant with an open-air deck, skyline views and a cocktail service bar."
  },
  {
    id: "fac-ocean-pearl-seafood",
    name: "Ocean Pearl Seafood House",
    subType: "restaurant",
    x: 240,
    z: 440,
    w: 18,
    d: 14,
    h: 8,
    facing: "south",
    color: "#e0f2fe",
    trimColor: "#0284c7",
    hours: "12:00 \u2013 23:00",
    services: ["Fresh seafood display", "Fish preparation kitchen", "Aquarium", "Waterfront seating"],
    description: "Seafood house with an iced display counter, glass preparation kitchen and aquarium dining room."
  },
  {
    id: "fac-harbor-floating-restaurant",
    name: "Harbor Floating Restaurant",
    subType: "restaurant",
    x: -280,
    z: 480,
    w: 20,
    d: 14,
    h: 7,
    facing: "south",
    color: "#0c4a6e",
    trimColor: "#fbbf24",
    hours: "12:00 \u2013 23:00",
    services: ["Floating dining deck", "Seafood kitchen", "Boat access", "Waterfront views"],
    description: "Moored dining deck with a seafood galley, open upper deck and boat access along the bay."
  },
  {
    id: "fac-route-66-diner",
    name: "Route 66 American Diner",
    subType: "restaurant",
    x: 80,
    z: 200,
    w: 18,
    d: 13,
    h: 7,
    facing: "south",
    color: "#991b1b",
    trimColor: "#e5e7eb",
    hours: "07:00 \u2013 02:00",
    services: ["Burgers & milkshakes", "Vinyl booths", "Jukebox", "Open kitchen"],
    description: "Chrome-edged diner with red vinyl booths, a milkshake bar, jukebox and open burger kitchen."
  },
  {
    id: "fac-madras-heritage-meals",
    name: "Madras Heritage Meals",
    subType: "restaurant",
    x: -240,
    z: 155,
    w: 18,
    d: 13,
    h: 7,
    facing: "south",
    color: "#fffbeb",
    trimColor: "#ea580c",
    hours: "07:00 \u2013 22:30",
    services: ["South Indian meals", "Dosa station", "Filter coffee counter", "Traditional seating"],
    description: "Heritage tiffin hall with a live dosa griddle, banana-leaf meals and a filter coffee counter."
  },
  {
    id: "fac-sugarcraft-atelier",
    name: "SugarCraft Dessert Atelier",
    subType: "bakery",
    x: -80,
    z: -105,
    w: 16,
    d: 12,
    h: 7,
    facing: "south",
    color: "#fdf2f8",
    trimColor: "#db2777",
    hours: "10:00 \u2013 22:00",
    services: ["Chocolate workshop", "Dessert display", "Pastry counter", "Dessert-making classes"],
    description: "Dessert atelier with an open chocolate workshop, patisserie display and tasting bar."
  },
  {
    id: "fac-greenfork-vegetarian",
    name: "GreenFork Vegetarian Kitchen",
    subType: "restaurant",
    x: -360,
    z: -440,
    w: 18,
    d: 13,
    h: 7,
    facing: "south",
    color: "#ecfdf5",
    trimColor: "#059669",
    hours: "11:00 \u2013 22:00",
    services: ["Vegetarian buffet", "Salad bar", "Organic produce", "Garden seating"],
    description: "Plant-based kitchen with a produce market wall, salad bar and a glass garden room."
  },
  {
    id: "fac-neon-street-food-market",
    name: "Neon Street Food Market",
    subType: "food-court",
    x: -200,
    z: 440,
    w: 22,
    d: 16,
    h: 8,
    facing: "south",
    color: "#1e1b4b",
    trimColor: "#f472b6",
    hours: "17:00 \u2013 03:00",
    services: ["Food trucks", "Outdoor tables", "Live music stage", "Night stalls"],
    description: "After-dark market of food trucks and stalls with a small music stage and long communal tables."
  },
  {
    id: "fac-blackstone-roastery",
    name: "Blackstone Coffee Roastery",
    subType: "cafe",
    x: -280,
    z: 440,
    w: 16,
    d: 12,
    h: 7,
    facing: "south",
    color: "#292524",
    trimColor: "#d97706",
    hours: "06:30 \u2013 21:00",
    services: ["Coffee roasting machines", "Tasting counter", "Brewing laboratory", "Retail beans"],
    description: "Working roastery with a drum roaster, brew lab and tasting counter selling house beans."
  },
  {
    id: "fac-waffle-pancake-corner",
    name: "Waffle & Pancake Corner",
    subType: "cafe",
    x: 560,
    z: 155,
    w: 12,
    d: 10,
    h: 6,
    facing: "south",
    color: "#fffbeb",
    trimColor: "#f59e0b",
    hours: "08:00 \u2013 22:00",
    services: ["Belgian waffles", "Pancake stacks", "Coffee"],
    description: "Corner waffle house with a griddle counter and stacked pancake specials."
  },
  {
    id: "fac-mumbai-street-food",
    name: "Mumbai Street Food Junction",
    subType: "street-food",
    x: 80,
    z: 280,
    w: 12,
    d: 10,
    h: 6,
    facing: "south",
    color: "#fef2f2",
    trimColor: "#dc2626",
    hours: "16:00 \u2013 01:00",
    services: ["Chaat counter", "Vada pav griddle", "Pav bhaji"],
    description: "Bustling chaat junction with a griddle counter, pavement tables and late-night service."
  },
  {
    id: "fac-taco-street-kitchen",
    name: "Taco Bell Street Kitchen",
    subType: "fast-food",
    x: 480,
    z: -272,
    w: 12,
    d: 10,
    h: 6,
    facing: "north",
    color: "#4c1d95",
    trimColor: "#facc15",
    hours: "11:00 \u2013 02:00",
    services: ["Tacos & burritos", "Counter ordering", "Late-night menu"],
    description: "Street-front taco counter with a wrap station and late-night takeaway window."
  },
  {
    id: "fac-dumpling-house",
    name: "The Dumpling House",
    subType: "restaurant",
    x: -200,
    z: 200,
    w: 13,
    d: 10,
    h: 6.5,
    facing: "south",
    color: "#fef3c7",
    trimColor: "#b91c1c",
    hours: "11:30 \u2013 22:30",
    services: ["Hand-folded dumplings", "Steamer baskets", "Noodle soups"],
    description: "Dumpling kitchen with a folding bench and stacked bamboo steamers on display."
  },
  {
    id: "fac-fresh-farm-salad",
    name: "Fresh Farm Salad Bar",
    subType: "juice-shop",
    x: 560,
    z: 200,
    w: 11,
    d: 10,
    h: 5.5,
    facing: "south",
    color: "#ecfdf5",
    trimColor: "#16a34a",
    hours: "08:00 \u2013 21:00",
    services: ["Build-your-own salads", "Cold-pressed juice", "Produce wall"],
    description: "Salad counter with a produce wall, grain bowls and cold-pressed juice."
  },
  {
    id: "fac-coastal-coconut-kitchen",
    name: "Coastal Coconut Kitchen",
    subType: "restaurant",
    x: -120,
    z: 440,
    w: 14,
    d: 10,
    h: 6.5,
    facing: "west",
    color: "#f0fdf4",
    trimColor: "#0d9488",
    hours: "11:00 \u2013 22:00",
    services: ["Coconut curries", "Fresh seafood", "Coastal thali"],
    description: "Coastal kitchen built around coconut curries, grilled catch and open-air tables."
  },
  {
    id: "fac-midnight-biryani",
    name: "Midnight Biryani Express",
    subType: "fast-food",
    x: 518,
    z: -240,
    w: 10,
    d: 12,
    h: 6,
    facing: "east",
    color: "#422006",
    trimColor: "#f97316",
    hours: "18:00 \u2013 04:00",
    services: ["Dum biryani", "Takeaway counter", "Late-night delivery"],
    description: "Late-night biryani counter with sealed handi pots and a fast takeaway window."
  },
  {
    id: "fac-old-town-sweet-shop",
    name: "Old Town Sweet Shop",
    subType: "bakery",
    x: 0,
    z: -440,
    w: 12,
    d: 10,
    h: 6,
    facing: "south",
    color: "#fef9c3",
    trimColor: "#ca8a04",
    hours: "08:00 \u2013 21:30",
    services: ["Mithai counter", "Fresh sweets", "Gift boxes"],
    description: "Traditional sweet shop with brass trays of mithai and a gift-box counter."
  },
  {
    id: "fac-creambell-ice-cream",
    name: "CreamBell Ice Cream Parlour",
    subType: "cafe",
    x: 120,
    z: -440,
    w: 12,
    d: 10,
    h: 6,
    facing: "south",
    color: "#fdf2f8",
    trimColor: "#e879f9",
    hours: "11:00 \u2013 23:00",
    services: ["Ice cream tubs", "Sundaes", "Waffle cones"],
    description: "Bright parlour with a 12-flavour display freezer and sundae counter."
  },
  {
    id: "fac-breakfast-club",
    name: "The Breakfast Club",
    subType: "cafe",
    x: -560,
    z: 80,
    w: 12,
    d: 10,
    h: 6,
    facing: "south",
    color: "#fff7ed",
    trimColor: "#f97316",
    hours: "06:00 \u2013 15:00",
    services: ["All-day breakfast", "Egg station", "Filter coffee"],
    description: "Morning cafe with an egg station, breakfast boards and bottomless filter coffee."
  },
  {
    id: "fac-lakeside-barbecue",
    name: "Lakeside Barbecue Garden",
    subType: "restaurant",
    x: -80,
    z: -150,
    w: 16,
    d: 12,
    h: 6.5,
    facing: "south",
    color: "#14532d",
    trimColor: "#facc15",
    hours: "17:00 \u2013 23:30",
    services: ["Charcoal barbecue", "Garden tables", "Live grill counter"],
    description: "Garden barbecue with charcoal pits, picnic tables and a live grill counter."
  },
  {
    id: "fac-express-sandwich-wraps",
    name: "Express Sandwich & Wraps",
    subType: "fast-food",
    x: 360,
    z: -272,
    w: 11,
    d: 10,
    h: 5.5,
    facing: "north",
    color: "#f1f5f9",
    trimColor: "#0ea5e9",
    hours: "08:00 \u2013 23:00",
    services: ["Sandwiches", "Wraps", "Order counter"],
    description: "Compact sandwich bar with a prep counter and grab-and-go display."
  },
  {
    id: "fac-juice-factory",
    name: "The Juice Factory",
    subType: "juice-shop",
    x: 560,
    z: 250,
    w: 11,
    d: 10,
    h: 5.5,
    facing: "south",
    color: "#fef9c3",
    trimColor: "#84cc16",
    hours: "07:00 \u2013 22:00",
    services: ["Fresh juices", "Smoothies", "Fruit bowls"],
    description: "Juice bar with crates of fruit, a press line and smoothie blenders on the counter."
  },
  {
    id: "fac-harbor-fish-chips",
    name: "Harbor Fish & Chips",
    subType: "fast-food",
    x: -80,
    z: 440,
    w: 11,
    d: 10,
    h: 5.5,
    facing: "south",
    color: "#e0f2fe",
    trimColor: "#0369a1",
    hours: "11:00 \u2013 22:30",
    services: ["Battered fish", "Chips", "Takeaway window"],
    description: "Seafront chippy with a fryer range, paper-wrapped takeaway and promenade benches."
  },
  {
    id: "fac-central-market-meat",
    name: "Central Market Meat & Seafood Shop",
    subType: "grocery-shop",
    x: 197,
    z: -337,
    w: 13,
    d: 10,
    h: 6,
    facing: "south",
    color: "#fee2e2",
    trimColor: "#b91c1c",
    hours: "06:30 \u2013 20:00",
    services: ["Fresh meat counter", "Seafood display", "Butcher service"],
    description: "Market shop with a glass meat counter, iced seafood display and butcher block."
  },
  {
    id: "fac-airport-terminal-2",
    name: "FreeCity International Airport Terminal 2",
    subType: "airport",
    x: -714,
    z: 326,
    w: 66,
    d: 64,
    h: 20,
    facing: "east",
    color: "#33506b",
    trimColor: "#7dd3fc",
    hours: "24 hours",
    services: ["International departures", "Immigration & customs", "Baggage claim", "Airline lounges", "Duty-free"],
    description: "International Terminal 2 on the south concourse apron: wave-roof skylight hall, check-in islands, immigration, customs and duty-free gallery."
  },
  {
    id: "fac-meridian-rail-junction",
    name: "Meridian Central Railway Junction",
    subType: "railway-station",
    x: 150,
    z: -320,
    w: 30,
    d: 18,
    h: 12,
    facing: "south",
    color: "#e7e2d6",
    trimColor: "#0f766e",
    hours: "04:00 \u2013 01:00",
    services: ["Six platforms", "Ticketing hall", "Waiting rooms", "Railway offices", "Parcel services"],
    description: "Junction station joining the Union Rail corridor: six platforms, booking hall, waiting rooms and a parcel office."
  },
  {
    id: "fac-metro-interchange",
    name: "FreeCity Train Interchange",
    subType: "railway-station",
    x: -153,
    z: -156,
    w: 24,
    d: 18,
    h: 9,
    facing: "south",
    color: "#1e293b",
    trimColor: "#22d3ee",
    hours: "05:30 \u2013 23:30",
    services: ["Three connecting lines", "Escalators", "Underground passages", "Ticket machines"],
    description: "Downtown interchange where the Blue, Cyan and Circle lines meet, with escalators down to twin island platforms."
  },
  {
    id: "fac-intl-ferry-terminal",
    name: "FreeCity International Ferry Terminal",
    subType: "ferry-terminal",
    x: -210,
    z: 470,
    w: 40,
    d: 24,
    h: 10,
    facing: "south",
    color: "#0e7490",
    trimColor: "#f8fafc",
    hours: "05:30 \u2013 23:30",
    services: ["Passenger ferries", "Boarding gates", "Ticketing", "Customs", "Waterfront waiting areas"],
    description: "Waterfront ferry terminal with four boarding gates, a ticketing hall and a glazed waiting deck over the bay."
  },
  {
    id: "fac-vehicle-rental-centre",
    name: "FreeCity Vehicle Rental Center",
    subType: "vehicle-rental",
    x: 96,
    z: -320,
    w: 26,
    d: 20,
    h: 8,
    facing: "south",
    color: "#f1f5f9",
    trimColor: "#2563eb",
    hours: "07:00 \u2013 22:00",
    services: ["Car, SUV & van rentals", "Booking counters", "Collection bays", "Return inspection"],
    description: "Central rental depot with booking counters, a covered collection bay and a return inspection lane."
  },
  {
    id: "fac-atc-tower",
    name: "Airport Air Traffic Control Tower",
    subType: "air-traffic-control",
    x: -692,
    z: -222,
    w: 22,
    d: 22,
    h: 66,
    facing: "east",
    color: "#94a3b8",
    trimColor: "#22d3ee",
    hours: "24 hours",
    services: ["Radar & approach control", "Controller workstations", "Flight monitoring", "Weather briefing"],
    description: "Control tower rising from the north terminal apron with an elevated 360-degree glass cab, rotating surface radar, and 24-hour approach control."
  },
  {
    id: "fac-aviation-hangar",
    name: "Aviation Maintenance Hangar",
    subType: "aircraft-hangar",
    x: -725,
    z: -482,
    w: 66,
    d: 44,
    h: 22,
    facing: "east",
    color: "#cbd5e1",
    trimColor: "#334155",
    hours: "24 hours",
    services: ["Aircraft inspection", "Repair bays", "Ground equipment", "Parts store"],
    description: "Wide-body maintenance hangar on the north apron with arched steel trusses, twin inspection bays, engine stands and an avionics parts store."
  },
  {
    id: "fac-air-cargo-terminal",
    name: "Airport Cargo Terminal",
    subType: "air-cargo-terminal",
    x: -720,
    z: 120,
    w: 60,
    d: 42,
    h: 16,
    facing: "east",
    color: "#64748b",
    trimColor: "#f59e0b",
    hours: "24 hours",
    services: ["Cargo sorting", "Customs clearance", "Freight handling", "Cold storage"],
    description: "Air-freight terminal on the south apron with roller-deck sorting, customs inspection bays and a refrigerated cargo hall."
  },
  {
    id: "fac-interstate-bus-complex",
    name: "Meridian Interstate Bus Complex",
    subType: "interstate-bus-terminal",
    x: -269,
    z: 281,
    w: 30,
    d: 20,
    h: 9,
    facing: "south",
    color: "#f8fafc",
    trimColor: "#0ea5e9",
    hours: "04:30 \u2013 00:30",
    services: ["Long-distance coach bays", "Ticket offices", "Waiting lounges", "Parcel counters", "Driver rest rooms"],
    description: "Intercity coach complex with eight loading bays, ticket offices, lounges and a parcel counter."
  },
  {
    id: "fac-luxury-car-rental",
    name: "Meridian Luxury Car Rental",
    subType: "car-rental",
    x: -90,
    z: 44,
    w: 18,
    d: 14,
    h: 19,
    facing: "south",
    color: "#111827",
    trimColor: "#d4af37",
    hours: "08:00 \u2013 21:00",
    services: ["Premium car rental", "Chauffeur service", "Customer lounge", "Valet collection"],
    description: "Glass-fronted premium rental showroom with a marble lounge and a four-car valet collection bay."
  },
  {
    id: "fac-motorcycle-rental",
    name: "Central Motorcycle Rental Hub",
    subType: "motorcycle-rental",
    x: 34,
    z: -45,
    w: 16,
    d: 12,
    h: 6.5,
    facing: "west",
    color: "#1f2937",
    trimColor: "#f97316",
    hours: "08:00 \u2013 20:30",
    services: ["Motorcycle & scooter hire", "Helmet fitting", "Rider briefing", "Return bay"],
    description: "Scooter and motorcycle hire hub with a helmet fitting counter, rider briefing room and outdoor return bays."
  },
  {
    id: "fac-highway-rest-plaza",
    name: "Highway Rest & Travel Plaza",
    subType: "rest-plaza",
    x: -153,
    z: -401,
    w: 30,
    d: 20,
    h: 8,
    facing: "east",
    color: "#fef3c7",
    trimColor: "#f97316",
    hours: "24 hours",
    services: ["Restrooms & showers", "Restaurants", "Truck parking", "Travel information"],
    description: "Motorway service plaza with showers, a 24-hour restaurant, fuel forecourt and long-stay truck parking."
  },
  {
    id: "fac-east-harbor-truck-terminal",
    name: "East Harbor Truck Terminal",
    subType: "truck-terminal",
    x: 575,
    z: -270,
    w: 46,
    d: 30,
    h: 9,
    facing: "west",
    color: "#78716c",
    trimColor: "#facc15",
    hours: "24 hours",
    services: ["Truck parking", "Driver facilities", "Logistics bays", "Weighbridge"],
    description: "Freight truck terminal with weighbridge, 40 trailer bays, driver rest block and bonded logistics sheds."
  },
  {
    id: "fac-driving-test-centre",
    name: "FreeCity Driving Test Centre",
    subType: "driving-test-centre",
    x: 270,
    z: -567,
    w: 40,
    d: 28,
    h: 7,
    facing: "south",
    color: "#e5e7eb",
    trimColor: "#16a34a",
    hours: "08:00 \u2013 18:00",
    services: ["Examination tracks", "Licensing offices", "Theory rooms", "Vehicle bays"],
    description: "Licensing centre with a marked examination circuit, theory rooms and a practical test vehicle bay."
  },
  {
    id: "fac-inspection-centre",
    name: "Central Vehicle Inspection Centre",
    subType: "vehicle-inspection",
    x: 150,
    z: -400,
    w: 30,
    d: 22,
    h: 8,
    facing: "west",
    color: "#cbd5e1",
    trimColor: "#0ea5e9",
    hours: "07:30 \u2013 20:00",
    services: ["Inspection bays", "Emissions testing", "Brake & light checks", "Certificate desk"],
    description: "Four-lane inspection centre running emissions, brake and lighting tests with a same-day certificate desk."
  },
  {
    id: "fac-yacht-marina",
    name: "Meridian Yacht Marina",
    subType: "marina",
    x: 270,
    z: 470,
    w: 34,
    d: 20,
    h: 8,
    facing: "south",
    color: "#0c4a6e",
    trimColor: "#fbbf24",
    hours: "06:00 \u2013 22:00",
    services: ["Private moorings", "Yacht rental office", "Fuel dock", "Chandlery"],
    description: "Marina with 60 moorings, a yacht charter office, fuel dock and chandlery on the waterfront promenade."
  },
  {
    id: "fac-water-taxi-station",
    name: "Harbor Water Taxi Station",
    subType: "water-taxi",
    x: 80,
    z: 505,
    w: 22,
    d: 16,
    h: 6.5,
    facing: "south",
    color: "#0891b2",
    trimColor: "#f8fafc",
    hours: "06:30 \u2013 23:00",
    services: ["Passenger boats", "Ticket counters", "Boarding docks", "Life-jacket station"],
    description: "Water-taxi pier with two boarding floats, a ticket kiosk and covered waiting benches."
  },
  {
    id: "fac-metro-ops-depot",
    name: "Central Train Operations Depot",
    subType: "maintenance-depot",
    x: 269,
    z: 202,
    w: 34,
    d: 24,
    h: 11,
    facing: "south",
    color: "#334155",
    trimColor: "#22d3ee",
    hours: "24 hours",
    services: ["Train maintenance", "Operational control", "Stabling sidings", "Signalling workshop"],
    description: "Train depot with stabling sidings, a maintenance shed, signalling workshop and a 24-hour control room."
  },
  {
    id: "fac-bus-maintenance-depot",
    name: "Westside Bus Maintenance Depot",
    subType: "bus-depot",
    x: -575,
    z: 332,
    w: 40,
    d: 26,
    h: 9,
    facing: "east",
    color: "#d6d3d1",
    trimColor: "#dc2626",
    hours: "24 hours",
    services: ["Bus repair workshops", "Wash & fuelling bays", "Vehicle storage", "Driver briefing rooms"],
    description: "Bus garage with six repair pits, a wash gantry, fuelling bay and overnight parking for 40 buses."
  },
  {
    id: "fac-expressway-toll-plaza",
    name: "FreeCity Expressway Toll Plaza",
    subType: "toll-plaza",
    x: -480,
    z: -200,
    w: 24,
    d: 16,
    h: 6,
    facing: "east",
    color: "#e2e8f0",
    trimColor: "#f59e0b",
    hours: "24 hours",
    services: ["Electronic toll lanes", "Cash booths", "Toll administration", "Incident response"],
    description: "Expressway toll gantry with eight electronic lanes, two cash booths and a small administration block."
  },
  {
    id: "fac-airport-ground-ops",
    name: "Airport Ground Operations Center",
    subType: "airport-ground-ops",
    x: -720,
    z: 230,
    w: 54,
    d: 34,
    h: 11,
    facing: "east",
    color: "#475569",
    trimColor: "#facc15",
    hours: "24 hours",
    services: ["Ramp dispatch", "Baggage handling", "Fuel coordination", "Turnaround control"],
    description: "South apron operations centre coordinating ramp dispatch, baggage belts, fuelling and aircraft turnaround."
  },
  {
    id: "fac-thermal-power-station",
    name: "FreeCity Thermal Power Station",
    subType: "power-station",
    x: -250,
    z: -580,
    w: 70,
    d: 50,
    h: 30,
    facing: "south",
    color: "#8b8f96",
    trimColor: "#f59e0b",
    hours: "Shift-based \xB7 06:00 \u2013 22:00",
    services: ["Turbine hall", "Generator rooms", "Control centre", "Cooling systems", "Maintenance workshop"],
    description: "Coal-and-gas thermal plant with two turbine halls, a cooling tower row and a 24-hour dispatch control room. Site access is badge-controlled."
  },
  {
    id: "fac-meridian-solar-farm",
    name: "Meridian Solar Energy Farm",
    subType: "solar-farm",
    x: 366,
    z: -581,
    w: 80,
    d: 60,
    h: 6,
    facing: "south",
    color: "#1e3a5f",
    trimColor: "#38bdf8",
    hours: "Daylight operation \xB7 06:00 \u2013 20:00",
    services: ["Solar panel fields", "Inverter station", "Battery storage", "Energy monitoring centre"],
    description: "Forty-hectare photovoltaic field feeding the north grid through an inverter yard and a grid-scale battery hall."
  },
  {
    id: "fac-city-reservoir-dam",
    name: "FreeCity Reservoir & Dam",
    subType: "reservoir-dam",
    x: -475,
    z: -576,
    w: 90,
    d: 40,
    h: 34,
    facing: "south",
    color: "#9ca3af",
    trimColor: "#0ea5e9",
    hours: "Observation deck \xB7 07:00 \u2013 19:00",
    services: ["Dam control rooms", "Maintenance tunnels", "Observation platforms", "Reservoir spillway"],
    description: "Concrete gravity dam holding the city reservoir: spillway gates, a control gallery inside the wall and a public observation deck along the crest."
  },
  {
    id: "fac-central-sewage-treatment",
    name: "Central Sewage Treatment Facility",
    subType: "sewage-plant",
    x: 586,
    z: -133,
    w: 60,
    d: 44,
    h: 14,
    facing: "west",
    color: "#9aa79b",
    trimColor: "#65a30d",
    hours: "Shift-based \xB7 24 hours",
    services: ["Treatment tanks", "Filtration systems", "Laboratory", "Pumping station"],
    description: "Primary and secondary treatment works with settlement tanks, trickling filters, an effluent laboratory and the main influent pumping station."
  },
  {
    id: "fac-waste-to-energy",
    name: "FreeCity Waste-to-Energy Plant",
    subType: "waste-to-energy",
    x: 640,
    z: 200,
    w: 56,
    d: 40,
    h: 26,
    facing: "west",
    color: "#6b7280",
    trimColor: "#f97316",
    hours: "Shift-based \xB7 24 hours",
    services: ["Waste sorting", "Incineration facility", "Energy generation", "Control rooms"],
    description: "Waste sorting hall and incineration line that burns municipal refuse to raise steam for the east grid; ash is sent to the recycling depot."
  },
  {
    id: "fac-municipal-data-center",
    name: "Central Municipal Data & Network Center",
    subType: "data-center",
    x: 576,
    z: 100,
    w: 40,
    d: 30,
    h: 34,
    facing: "west",
    color: "#1f2937",
    trimColor: "#22d3ee",
    hours: "Staffed \xB7 24 hours",
    services: ["Server rooms", "Telecommunications equipment", "Monitoring", "Emergency backup power"],
    description: "Hardened municipal data centre housing city records, traffic systems and network core, with dual feeds and a diesel backup hall."
  },
  {
    id: "fac-grid-control-center",
    name: "Northside Electricity Grid Control Center",
    subType: "electricity-substation",
    x: -569,
    z: -322,
    w: 34,
    d: 24,
    h: 12,
    facing: "east",
    color: "#94a3b8",
    trimColor: "#facc15",
    hours: "Shift-based \xB7 24 hours",
    services: ["Power distribution", "Load monitoring", "Switchgear yard", "Emergency dispatch"],
    description: "Grid control centre and 132 kV switchyard balancing the northern substations; the control room is staffed around the clock."
  },
  {
    id: "fac-desalination-plant",
    name: "East Harbor Desalination Plant",
    subType: "desalination-plant",
    x: 383,
    z: 510,
    w: 50,
    d: 26,
    h: 16,
    facing: "south",
    color: "#0e7490",
    trimColor: "#e0f2fe",
    hours: "Shift-based \xB7 24 hours",
    services: ["Seawater intake", "Reverse-osmosis trains", "Brine outfall", "Water testing lab"],
    description: "Seawater reverse-osmosis plant on the harbour edge supplying the eastern districts; the intake and brine outfall run into the bay."
  },
  {
    id: "fac-water-pumping-station",
    name: "Central Water Pumping Station",
    subType: "water-treatment",
    x: -88,
    z: 463,
    w: 34,
    d: 24,
    h: 10,
    facing: "south",
    color: "#a5b4fc",
    trimColor: "#2563eb",
    hours: "Shift-based \xB7 24 hours",
    services: ["Distribution pumps", "Pressure control", "Chlorination room", "Telemetry"],
    description: "Booster pumping station pushing reservoir water into the downtown trunk mains, with chlorination and pressure telemetry."
  },
  {
    id: "fac-solar-charging-park",
    name: "Westside Solar Charging Park",
    subType: "ev-charging",
    x: 11,
    z: -568,
    w: 40,
    d: 30,
    h: 5,
    facing: "south",
    color: "#0f172a",
    trimColor: "#4ade80",
    hours: "24 hours",
    services: ["Solar canopy chargers", "Public EV bays", "Battery buffer", "Payment kiosk"],
    description: "Public charging park under solar canopies with twelve EV bays buffered by a battery container."
  },
  {
    id: "fac-gas-distribution-depot",
    name: "FreeCity Gas Distribution Depot",
    subType: "gas-depot",
    x: -573,
    z: -101,
    w: 40,
    d: 28,
    h: 10,
    facing: "east",
    color: "#d6d3d1",
    trimColor: "#dc2626",
    hours: "Shift-based \xB7 24 hours",
    services: ["Gas storage", "Pressure regulation", "Distribution mains", "Safety systems"],
    description: "Gas holder and pressure-reduction station feeding the western mains; the compound is fenced with a manned gatehouse."
  },
  {
    id: "fac-drainage-pump-house",
    name: "Central District Drainage Pump House",
    subType: "water-treatment",
    x: -272,
    z: 201,
    w: 30,
    d: 22,
    h: 8,
    facing: "south",
    color: "#a1a1aa",
    trimColor: "#38bdf8",
    hours: "Shift-based \xB7 24 hours",
    services: ["Stormwater pumps", "Trash screens", "Outfall control", "Level telemetry"],
    description: "Stormwater pump house lifting downtown runoff into the drainage outfall, with trash screens and level telemetry."
  },
  {
    id: "fac-flood-control-station",
    name: "Eastside Flood Control Station",
    subType: "water-treatment",
    x: 572,
    z: 350,
    w: 40,
    d: 26,
    h: 10,
    facing: "west",
    color: "#94a3b8",
    trimColor: "#0ea5e9",
    hours: "Shift-based \xB7 24 hours",
    services: ["Flood monitoring", "Tidal barriers", "Emergency pumps", "Operations room"],
    description: "Flood control station watching bay tide levels and driving the eastside barrier pumps during storm surges."
  },
  {
    id: "fac-telecom-exchange",
    name: "FreeCity Telecommunications Exchange",
    subType: "data-center",
    x: 142,
    z: 202,
    w: 30,
    d: 24,
    h: 18,
    facing: "east",
    color: "#e2e8f0",
    trimColor: "#7c3aed",
    hours: "Staffed \xB7 24 hours",
    services: ["Fibre termination", "Telecom racks", "Network operations", "Backup generators"],
    description: "Telephone and fibre exchange where the city trunk cables terminate, with a network operations floor and generator yard."
  },
  {
    id: "fac-civic-maintenance-depot",
    name: "North Civic Maintenance Depot",
    subType: "maintenance-depot",
    x: -576,
    z: 30,
    w: 40,
    d: 28,
    h: 10,
    facing: "east",
    color: "#cbd5e1",
    trimColor: "#f59e0b",
    hours: "Shift-based \xB7 06:00 \u2013 20:00",
    services: ["Municipal repair vehicles", "Workshops", "Parts store", "Stores yard"],
    description: "City works depot holding road crews, drain trucks and repair vehicles, with workshops and a materials yard."
  },
  {
    id: "fac-streetlight-control",
    name: "Central Streetlight Control Center",
    subType: "electricity-substation",
    x: 344,
    z: 41,
    w: 26,
    d: 20,
    h: 9,
    facing: "south",
    color: "#64748b",
    trimColor: "#fbbf24",
    hours: "Shift-based \xB7 24 hours",
    services: ["Lighting control", "Circuit monitoring", "Fault dispatch", "Festive lighting"],
    description: "Streetlight control centre switching the city lamp circuits, logging faults and running the festive lighting calendar."
  },
  {
    id: "fac-public-toilet-complex",
    name: "FreeCity Public Toilet Complex",
    subType: "public-toilet",
    x: -234,
    z: 201,
    w: 26,
    d: 18,
    h: 5,
    facing: "south",
    color: "#e5e7eb",
    trimColor: "#0891b2",
    hours: "05:00 \u2013 23:00",
    services: ["Accessible restrooms", "Baby changing", "Drinking water", "Attendant desk"],
    description: "Large attended public restroom block with accessible cubicles, baby changing and a drinking-water point."
  },
  {
    id: "fac-riverside-sanitation",
    name: "Riverside Public Sanitation Center",
    subType: "public-toilet",
    x: -640,
    z: 400,
    w: 30,
    d: 22,
    h: 7,
    facing: "east",
    color: "#f1f5f9",
    trimColor: "#0e7490",
    hours: "05:00 \u2013 22:00",
    services: ["Public washrooms", "Shower block", "Cleaning store", "Attendant office"],
    description: "Riverside sanitation block with washrooms, showers and the depot for the waterfront cleaning crew."
  },
  {
    id: "fac-recycling-depot",
    name: "Westside Recycling Collection Depot",
    subType: "waste-management",
    x: 448,
    z: -204,
    w: 36,
    d: 26,
    h: 9,
    facing: "west",
    color: "#84a98c",
    trimColor: "#16a34a",
    hours: "06:00 \u2013 20:00",
    services: ["Recyclable collection", "Sorting line", "Baling press", "Public drop-off"],
    description: "Recycling depot with a sorting line, baler and public drop-off bays for paper, glass, metal and plastics."
  },
  {
    id: "fac-composting-facility",
    name: "Central District Composting Facility",
    subType: "waste-management",
    x: 640,
    z: -450,
    w: 40,
    d: 30,
    h: 10,
    facing: "west",
    color: "#7c6f57",
    trimColor: "#65a30d",
    hours: "06:00 \u2013 18:00",
    services: ["Organic waste processing", "Windrow bays", "Screening", "Compost sales"],
    description: "Organic waste composting site with windrow bays, a screening plant and a compost yard for city parks."
  },
  {
    id: "fac-heritage-quarter",
    name: "Old Meridian Heritage Quarter",
    subType: "heritage-quarter",
    x: -115,
    z: 497,
    w: 50,
    d: 36,
    h: 12,
    facing: "south",
    color: "#d8c3a5",
    trimColor: "#8b5e34",
    hours: "Open all day \xB7 guided tours 09:00 \u2013 18:00",
    services: ["Historic streets", "Restored buildings", "Traditional shops", "Heritage homes", "Walking tours"],
    description: "Cobbled heritage district of restored townhouses, craft shops and a tour office running guided walks through the old streets."
  },
  {
    id: "fac-royal-botanical-gardens",
    name: "FreeCity Royal Botanical Gardens",
    subType: "botanical-garden",
    x: 250,
    z: 503,
    w: 80,
    d: 40,
    h: 9,
    facing: "south",
    color: "#166534",
    trimColor: "#fde68a",
    hours: "06:00 \u2013 21:00",
    services: ["Tropical gardens", "Glass greenhouse", "Flower exhibitions", "Lakes & walking paths", "Night fountain show"],
    description: "Landscaped botanical gardens with a Victorian glasshouse, tropical beds, a lily lake and an evening fountain-and-light show."
  },
  {
    id: "fac-royal-palace-museum",
    name: "Meridian Royal Palace Museum",
    subType: "museum",
    x: -579,
    z: 127,
    w: 60,
    d: 40,
    h: 22,
    facing: "east",
    color: "#e8dcc0",
    trimColor: "#b08968",
    hours: "10:00 \u2013 18:00 \xB7 closed Mondays",
    services: ["Palace rooms", "Royal collections", "Grand ballroom", "Courtyards"],
    description: "Former royal residence open as a museum: state rooms, the royal collection, a gilded ballroom and formal courtyards."
  },
  {
    id: "fac-golden-bay-promenade",
    name: "Golden Bay Coastal Promenade",
    subType: "promenade",
    x: 134,
    z: 511,
    w: 70,
    d: 24,
    h: 6,
    facing: "south",
    color: "#fcd34d",
    trimColor: "#f97316",
    hours: "Open all day",
    services: ["Beachfront paths", "Restaurants", "Street performers", "Public seating", "Sunset viewing"],
    description: "Golden Bay beachfront promenade with palm-lined paths, caf\xE9s, busker pitches and sunset terraces over the water."
  },
  {
    id: "fac-old-meridian-lighthouse",
    name: "Old Meridian Lighthouse",
    subType: "lighthouse",
    x: -384,
    z: 508,
    w: 26,
    d: 26,
    h: 46,
    facing: "south",
    color: "#f8fafc",
    trimColor: "#dc2626",
    hours: "09:00 \u2013 18:00",
    services: ["Climbable tower", "Maritime museum", "Historical exhibits", "Panoramic viewing platform"],
    description: "Restored 1890s lighthouse with a spiral stair to the lantern gallery, a small maritime museum and a panoramic platform."
  },
  {
    id: "fac-international-art-gallery",
    name: "FreeCity International Art Gallery",
    subType: "art-gallery",
    x: -574,
    z: -24,
    w: 40,
    d: 28,
    h: 14,
    facing: "east",
    color: "#f5f5f4",
    trimColor: "#111827",
    hours: "10:00 \u2013 19:00",
    services: ["Contemporary art", "Sculpture halls", "Photography exhibitions", "Creative workshops"],
    description: "White-cube art gallery with touring contemporary shows, a sculpture hall and weekend creative workshops."
  },
  {
    id: "fac-maritime-history-museum",
    name: "FreeCity Maritime History Museum",
    subType: "museum",
    x: -576,
    z: 382,
    w: 40,
    d: 30,
    h: 16,
    facing: "east",
    color: "#e2e8f0",
    trimColor: "#0e7490",
    hours: "10:00 \u2013 18:00",
    services: ["Shipbuilding history", "Harbor exhibits", "Model ships", "Dock archives"],
    description: "Harbourside museum tracing shipbuilding and dock work, with model ships, rigging displays and stevedore archives."
  },
  {
    id: "fac-railway-heritage-museum",
    name: "Meridian Railway Heritage Museum",
    subType: "museum",
    x: 122,
    z: -564,
    w: 40,
    d: 30,
    h: 16,
    facing: "south",
    color: "#7f1d1d",
    trimColor: "#facc15",
    hours: "10:00 \u2013 17:00",
    services: ["Historic locomotives", "Railway exhibits", "Signal box", "Carriage shed"],
    description: "Railway museum in the old engine shed: preserved locomotives, a working signal box and a row of restored carriages."
  },
  {
    id: "fac-aviation-heritage-gallery",
    name: "City Aviation Heritage Gallery",
    subType: "museum",
    x: -598,
    z: 220,
    w: 50,
    d: 34,
    h: 18,
    facing: "east",
    color: "#cbd5e1",
    trimColor: "#0ea5e9",
    hours: "10:00 \u2013 18:00",
    services: ["Historic aircraft", "Aviation exhibits", "Flight simulators", "Airport archive"],
    description: "Aviation gallery beside the airport with vintage airframes, a cutaway jet engine and an archive of the city airport."
  },
  {
    id: "fac-bayview-festival-grounds",
    name: "Bayview Beachfront Festival Grounds",
    subType: "festival-grounds",
    x: 464,
    z: 507,
    w: 70,
    d: 32,
    h: 8,
    facing: "south",
    color: "#fbbf24",
    trimColor: "#db2777",
    hours: "Event days \xB7 10:00 \u2013 23:00",
    services: ["Seasonal festivals", "Performance stages", "Market stalls", "Coastal events"],
    description: "Beachfront event ground for seasonal festivals: two stages, stall rows, food courts and a coastal fireworks line."
  },
  {
    id: "fac-cultural-heritage-village",
    name: "FreeCity Cultural Heritage Village",
    subType: "heritage-site",
    x: -600,
    z: 90,
    w: 50,
    d: 34,
    h: 10,
    facing: "east",
    color: "#d6bfa3",
    trimColor: "#92400e",
    hours: "09:00 \u2013 18:00",
    services: ["Traditional architecture", "Craft workshops", "Folk performances", "Village kitchens"],
    description: "Living-history village of traditional houses where artisans demonstrate weaving, pottery and woodwork."
  },
  {
    id: "fac-old-harbor-fishing-village",
    name: "Old Harbor Fishing Village",
    subType: "heritage-site",
    x: -573,
    z: 450,
    w: 44,
    d: 30,
    h: 9,
    facing: "east",
    color: "#0e7490",
    trimColor: "#f8fafc",
    hours: "Open all day",
    services: ["Traditional fishing community", "Fish market", "Net sheds", "Harbor kitchens"],
    description: "Working fishing hamlet of net sheds, painted boats and a morning fish market on the old harbour quay."
  },
  {
    id: "fac-meridian-clock-tower",
    name: "Meridian Historical Clock Tower",
    subType: "monument",
    x: 28,
    z: 201,
    w: 20,
    d: 20,
    h: 38,
    facing: "east",
    color: "#e7e5e4",
    trimColor: "#78716c",
    hours: "Open all day",
    services: ["Historic landmark", "Viewing platform", "Clock mechanism", "Plaque trail"],
    description: "Nineteenth-century civic clock tower with the original clock mechanism on display and a small viewing platform."
  },
  {
    id: "fac-memorial-reflection-garden",
    name: "FreeCity Memorial & Reflection Garden",
    subType: "garden",
    x: 219,
    z: 465,
    w: 44,
    d: 30,
    h: 6,
    facing: "south",
    color: "#3f6212",
    trimColor: "#a3a3a3",
    hours: "Open all day",
    services: ["Public memorial", "Reflection pools", "Quiet gardens", "Remembrance wall"],
    description: "Landscaped memorial garden with reflection pools, a remembrance wall and benches along a quiet gravel walk."
  },
  {
    id: "fac-bayview-nature-reserve",
    name: "Bayview Island Nature Reserve",
    subType: "park",
    x: 582,
    z: 484,
    w: 60,
    d: 40,
    h: 6,
    facing: "south",
    color: "#14532d",
    trimColor: "#84cc16",
    hours: "06:00 \u2013 20:00",
    services: ["Wildlife trails", "Bird hides", "Nature centre", "Boardwalks"],
    description: "Coastal nature reserve with dune boardwalks, bird hides and a small nature centre on Bayview Island."
  },
  {
    id: "fac-marine-observatory",
    name: "Oceanfront Marine Research Observatory",
    subType: "viewpoint",
    x: 568,
    z: 451,
    w: 36,
    d: 26,
    h: 12,
    facing: "west",
    color: "#0f172a",
    trimColor: "#22d3ee",
    hours: "09:00 \u2013 18:00",
    services: ["Marine exhibitions", "Observation deck", "Tide station", "Research talks"],
    description: "Marine research station with public exhibits, a tide station and an ocean-facing observation deck."
  },
  {
    id: "fac-grand-sculpture-park",
    name: "FreeCity Grand Sculpture Park",
    subType: "park",
    x: -250,
    z: 508,
    w: 56,
    d: 36,
    h: 5,
    facing: "south",
    color: "#1e293b",
    trimColor: "#f472b6",
    hours: "Open all day",
    services: ["Outdoor sculptures", "Installations", "Sculpture trail", "Open-air gallery"],
    description: "Open-air sculpture park with a signed trail past two dozen large contemporary installations on the island headland."
  },
  {
    id: "fac-archaeology-center",
    name: "Old Town Archaeological Discovery Center",
    subType: "museum",
    x: -625,
    z: 52,
    w: 36,
    d: 26,
    h: 14,
    facing: "east",
    color: "#a8a29e",
    trimColor: "#78350f",
    hours: "10:00 \u2013 18:00",
    services: ["Archaeological exhibits", "Dig archive", "Finds laboratory", "Site talks"],
    description: "Archaeology centre displaying finds from the old town dig, with a visible finds laboratory and Open Day site talks."
  },
  {
    id: "fac-riverfront-heritage-walk",
    name: "Meridian Riverfront Heritage Walk",
    subType: "heritage-quarter",
    x: -132,
    z: 457,
    w: 50,
    d: 20,
    h: 5,
    facing: "south",
    color: "#d6c7b0",
    trimColor: "#0369a1",
    hours: "Open all day \xB7 tours 09:00 & 16:00",
    services: ["Historic waterfront route", "Information boards", "Guided walks", "River viewpoints"],
    description: "Signed heritage route along the old riverfront quays, with information boards and twice-daily guided walks."
  },
  {
    id: "fac-cultural-pavilion",
    name: "FreeCity International Cultural Pavilion",
    subType: "tourist-attraction",
    x: 0,
    z: 516,
    w: 44,
    d: 30,
    h: 12,
    facing: "south",
    color: "#fef3c7",
    trimColor: "#c026d3",
    hours: "10:00 \u2013 20:00",
    services: ["International exhibitions", "Cultural programmes", "Performance hall", "Global caf\xE9"],
    description: "Cultural pavilion hosting rotating international exhibitions, a small performance hall and a global caf\xE9 on the promenade."
  }
];

// src/config/cityPlaces.ts
var LANDMARK_SUBTYPE_MAP = {
  "personal-hq": "villa",
  "youtube-studio": "entertainment-complex",
  "ai-research-center": "research-institution",
  "project-lab": "software-company",
  "tech-campus": "it-park",
  "gaming-center": "gaming-centre",
  "grand-cinema": "cinema",
  "social-hub": "coworking-space",
  soundstage: "convention-centre",
  "open-university": "university",
  "harbor-commerce": "warehouse"
};
var CIVIC_SUBTYPE_MAP = {
  supermarket: "supermarket",
  hospital: "government-hospital",
  "police-station": "police-station",
  "fire-station": "fire-station",
  restaurant: "restaurant",
  cafe: "cafe",
  "shopping-mall": "shopping-mall",
  school: "school",
  apartments: "apartment",
  hotel: "hotel",
  office: "corporate-office",
  bank: "bank",
  "petrol-station": "petrol-pump",
  park: "park",
  "bus-stop": "bus-stop",
  "railway-station": "railway-station",
  nightclub: "club",
  "parking-garage": "parking-building",
  industrial: "industrial-estate"
};
function computeFacilityEntrance(f) {
  if (f.id === "fac-freecity-intl-airport") {
    return [-674, -60];
  }
  const pad = 2;
  switch (f.facing) {
    case "north":
      return [f.x, f.z - f.d * 0.5 - pad];
    case "south":
      return [f.x, f.z + f.d * 0.5 + pad];
    case "west":
      return [f.x - f.w * 0.5 - pad, f.z];
    case "east":
      return [f.x + f.w * 0.5 + pad, f.z];
  }
}
function buildAllCityPlaces() {
  const out2 = [];
  for (const dest of BUILDING_DESTINATIONS) {
    const subType = LANDMARK_SUBTYPE_MAP[dest.id] ?? "corporate-office";
    const subMeta = SUBTYPE_META[subType];
    const catMeta = CATEGORY_MAP[subMeta.category];
    const x = dest.position[0];
    const z = dest.position[2];
    out2.push({
      id: dest.id,
      name: dest.name,
      category: subMeta.category,
      categoryLabel: catMeta.label,
      subType,
      subTypeLabel: subMeta.label,
      archKind: subMeta.archKind,
      district: dest.district,
      street: getStreetLabelAt(x, z),
      position: [x, dest.position[1], z],
      size: [dest.size[0], dest.size[1], dest.size[2]],
      entrance: [x + dest.entranceOffset[0], z + dest.entranceOffset[1]],
      geo: worldToGeo(x, z),
      hours: "Open 24 hours \xB7 Interactive Interior",
      services: dest.featuredItems,
      description: dest.description,
      accentColor: dest.accentColor,
      source: "landmark",
      solidCollider: true,
      landmarkDest: dest
    });
  }
  for (const lot of CIVIC_LOTS) {
    const subType = CIVIC_SUBTYPE_MAP[lot.kind];
    const subMeta = SUBTYPE_META[subType];
    const catMeta = CATEGORY_MAP[subMeta.category];
    const civicInfo = CIVIC_KIND_INFO[lot.kind];
    const [dx, dz] = civicLotDoorPoint(lot);
    out2.push({
      id: lot.id,
      name: lot.name,
      category: subMeta.category,
      categoryLabel: catMeta.label,
      subType,
      subTypeLabel: subMeta.label,
      archKind: subMeta.archKind,
      district: getDistrictAt(lot.blockX, lot.blockZ),
      street: getStreetLabelAt(lot.blockX, lot.blockZ),
      position: [lot.blockX, 0.2, lot.blockZ],
      size: [lot.width, 12, lot.depth],
      entrance: [dx, dz],
      geo: worldToGeo(lot.blockX, lot.blockZ),
      hours: civicInfo.hours,
      services: civicInfo.services,
      description: `${civicInfo.label} serving ${getStreetLabelAt(lot.blockX, lot.blockZ)} with ${civicInfo.services.slice(0, 2).join(" and ").toLowerCase()}.`,
      accentColor: catMeta.color,
      source: "civic",
      solidCollider: true,
      civicLotId: lot.id
    });
  }
  for (const fac of CITY_FACILITIES) {
    const subMeta = SUBTYPE_META[fac.subType];
    const catMeta = CATEGORY_MAP[subMeta.category];
    const district = getDistrictAt(fac.x, fac.z);
    const street = getStreetLabelAt(fac.x, fac.z);
    const services = fac.services ?? subMeta.defaultServices;
    out2.push({
      id: fac.id,
      name: fac.name,
      category: subMeta.category,
      categoryLabel: catMeta.label,
      subType: fac.subType,
      subTypeLabel: subMeta.label,
      archKind: subMeta.archKind,
      district,
      street,
      position: [fac.x, 0.2, fac.z],
      size: [fac.w, fac.h, fac.d],
      entrance: computeFacilityEntrance(fac),
      geo: worldToGeo(fac.x, fac.z),
      hours: fac.hours ?? subMeta.defaultHours,
      services,
      description: fac.description ?? `${subMeta.label} at ${street} offering ${services.slice(0, 3).join(", ").toLowerCase()}.`,
      accentColor: fac.trimColor ?? catMeta.color,
      source: "facility",
      solidCollider: fac.solidCollider !== false,
      facilitySpec: fac
    });
  }
  return out2;
}
var ALL_CITY_PLACES = buildAllCityPlaces();
var PLACE_BY_ID = new Map(ALL_CITY_PLACES.map((p) => [p.id, p]));

// src/freecity/geom.ts
function pointInPoly(x, z, poly2) {
  let inside = false;
  for (let i = 0, j = poly2.length - 1; i < poly2.length; j = i++) {
    const [xi, zi] = poly2[i];
    const [xj, zj] = poly2[j];
    if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function distPointSeg(px, pz, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz;
  let t = len2 === 0 ? 0 : ((px - a[0]) * dx + (pz - a[1]) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}
function distPointPolyline(px, pz, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) best = Math.min(best, distPointSeg(px, pz, line[i], line[i + 1]));
  return best;
}
function obbCorners(o, grow = 0) {
  const c = Math.cos(o.rot);
  const s = Math.sin(o.rot);
  const hw = o.w / 2 + grow;
  const hd = o.d / 2 + grow;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(
    ([lx, lz]) => [o.cx + lx * c - lz * s, o.cz + lx * s + lz * c]
  );
}
function projectRange(pts, ax, az) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of pts) {
    const v = p[0] * ax + p[1] * az;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}
function polysOverlap(a, b) {
  for (const poly2 of [a, b]) {
    for (let i = 0; i < poly2.length; i++) {
      const p = poly2[i];
      const q = poly2[(i + 1) % poly2.length];
      const ax = -(q[1] - p[1]);
      const az = q[0] - p[0];
      const [a0, a1] = projectRange(a, ax, az);
      const [b0, b1] = projectRange(b, ax, az);
      if (a1 <= b0 || b1 <= a0) return false;
    }
  }
  return true;
}
function obbOverlap(a, b, margin = 0) {
  return polysOverlap(obbCorners(a, margin / 2), obbCorners(b, margin / 2));
}

// scripts/plan-real-city-map.ts
var out = "docs/freecity";
fs.mkdirSync(out, { recursive: true });
var land = [[-1500, -520], [-1400, -880], [-1140, -1130], [-800, -1240], [-480, -1200], [-210, -1050], [120, -1160], [500, -1250], [820, -1120], [1160, -940], [1450, -650], [1580, -200], [1490, 270], [1210, 590], [880, 850], [500, 940], [160, 850], [-180, 1e3], [-530, 890], [-900, 800], [-1200, 620], [-1450, 300], [-1530, -100]];
var river = [[-1200, -1120], [-1030, -890], [-890, -680], [-660, -510], [-420, -400], [-220, -180], [-30, 60], [230, 200], [530, 160], [800, 280], [1100, 430], [1300, 650]];
var airportZone = { cx: -1820, cz: -70, w: 460, d: 880, rot: 0 };
var raceZone = { cx: 1320, cz: 700, w: 160, d: 300, rot: 0.28 };
var roads = [];
var xs = [-1410, -1140, -900, -650, -405, -160, 125, 410, 680, 970, 1260, 1480];
var zs = [-1050, -810, -575, -345, -100, 125, 365, 595, 815];
function warp(x, z) {
  return [x + 78 * Math.sin(z / 315 + x / 680) + 35 * Math.sin(z / 170), z + 64 * Math.sin(x / 340 + z / 690) + 20 * Math.cos(x / 125)];
}
function edge(a, b, kind, id) {
  const pts = Array.from({ length: 17 }, (_, i) => warp(a[0] + (b[0] - a[0]) * i / 16, a[1] + (b[1] - a[1]) * i / 16));
  if (!pts.every((p) => pointInPoly(p[0], p[1], land))) return;
  if (kind === "local" && pts.some((p) => distPointPolyline(p[0], p[1], river) < 37)) return;
  roads.push({ id, kind, width: kind === "arterial" ? 22 : kind === "collector" ? 15 : 10, pts });
}
for (let i = 0; i < xs.length; i++) for (let j = 0; j < zs.length; j++) {
  if (i < xs.length - 1) edge([xs[i], zs[j]], [xs[i + 1], zs[j]], j === 2 || j === 5 ? "arterial" : j === 1 || j === 7 ? "collector" : "local", `ew-${i}-${j}`);
  if (j < zs.length - 1) edge([xs[i], zs[j]], [xs[i], zs[j + 1]], i === 4 || i === 7 ? "arterial" : i === 2 || i === 9 ? "collector" : "local", `ns-${i}-${j}`);
}
for (const [a, b, i] of [[[xs[1], zs[2]], [xs[3], zs[4]], 0], [[xs[4], zs[4]], [xs[6], zs[2]], 1], [[xs[7], zs[5]], [xs[9], zs[7]], 2], [[xs[2], zs[6]], [xs[4], zs[7]], 3]]) edge(a, b, "collector", "diagonal-" + i);
var ring = [...land, land[0]].map(([x, z]) => [x * 0.9, z * 0.9]);
if (ring.every((p) => pointInPoly(p[0], p[1], land))) roads.push({ id: "coastal-scenic-loop", kind: "collector", width: 15, pts: ring });
var lineLength = (pts) => pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function sample(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= l || i === pts.length - 1) {
      const t = Math.min(1, s / (l || 1));
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    s -= l;
  }
  return { x: 0, z: 0, angle: 0 };
}
var slots = [];
for (const r of roads) {
  const len = lineLength(r.pts);
  for (let s = 28; s < len - 26; s += 36) {
    const p = sample(r.pts, s);
    for (const side of [-1, 1]) slots.push({ ...p, side, road: r });
  }
}
var centers = { downtown: [10, -120], technology: [680, -60], residential: [-850, 120], entertainment: [-160, 550], waterfront: [740, 690], university: [980, 330], industrial: [720, -750], suburbs: [-900, -700] };
var parcels = [];
var unplaced = [];
var specialIds = /* @__PURE__ */ new Set(["fac-freecity-intl-airport", "fac-freecity-drift-circuit"]);
for (const id of specialIds) {
  const p = ALL_CITY_PLACES.find((x) => x.id === id);
  const reserve = id.includes("airport") ? airportZone : raceZone;
  parcels.push({ ...reserve, w: p.size[0], d: p.size[2], id: p.id, name: p.name, subType: p.subType, district: p.district, height: p.size[1], road: "special reserve" });
}
var remaining = ALL_CITY_PLACES.filter((p) => !specialIds.has(p.id)).sort((a, b) => (b.source === "landmark" ? 1 : 0) - (a.source === "landmark" ? 1 : 0) || b.size[0] * b.size[2] - a.size[0] * a.size[2]);
for (const p of remaining) {
  const ar = p.id.includes("airport") || p.id.includes("air-cargo") || p.id.includes("air-traffic");
  const target = ar ? [-1260, -160] : centers[p.district] ?? [0, 0];
  const width = p.size[0], depth = p.size[2];
  const candidates = slots.map((s) => {
    const off = s.road.width / 2 + 7 + depth / 2;
    const b = { cx: s.x - Math.sin(s.angle) * s.side * off, cz: s.z + Math.cos(s.angle) * s.side * off, w: width, d: depth, rot: s.angle };
    return { b, s, score: Math.hypot(b.cx - target[0], b.cz - target[1]) + (p.source === "landmark" && s.road.kind === "local" ? 115 : 0) };
  }).sort((a, b) => a.score - b.score);
  let placed = false;
  for (const { b, s } of candidates) {
    const corners = obbCorners(b, 2);
    if (corners.some(([x, z]) => !pointInPoly(x, z, land) || distPointPolyline(x, z, river) < 35)) continue;
    if (obbOverlap(b, airportZone, 7) || obbOverlap(b, raceZone, 7) || parcels.some((q) => obbOverlap(b, q, 4))) continue;
    if (roads.some((r) => distPointPolyline(b.cx, b.cz, r.pts) < Math.hypot(width, depth) / 2 + r.width / 2 + 3 && obbCorners(b, 2).some(([x, z]) => distPointPolyline(x, z, r.pts) < r.width / 2 + 2))) continue;
    const cut = roads.some((r) => r.pts.some(([x, z]) => {
      const dx = x - b.cx, dz = z - b.cz, ca = Math.cos(b.rot), sa = Math.sin(b.rot);
      return Math.abs(dx * ca + dz * sa) < b.w / 2 + r.width / 2 + 1 && Math.abs(-dx * sa + dz * ca) < b.d / 2 + r.width / 2 + 1;
    }));
    if (cut) continue;
    parcels.push({ ...b, id: p.id, name: p.name, subType: p.subType, district: p.district, height: p.size[1], road: s.road.id });
    placed = true;
    break;
  }
  if (!placed) unplaced.push(p.id);
}
var infill = [];
for (let i = 0; i < slots.length; i++) {
  if (infill.length >= 1050) break;
  const s = slots[i];
  if (i % 7 === 0) continue;
  const w = 13 + i % 6 * 2.3, d = 15 + i % 5 * 2.7, off = s.road.width / 2 + 5 + d / 2;
  const q = { cx: s.x - Math.sin(s.angle) * s.side * off, cz: s.z + Math.cos(s.angle) * s.side * off, w, d, rot: s.angle };
  if (obbCorners(q, 1.5).some(([x, z]) => !pointInPoly(x, z, land) || distPointPolyline(x, z, river) < 36)) continue;
  if (obbOverlap(q, airportZone, 6) || obbOverlap(q, raceZone, 6) || parcels.some((p) => obbOverlap(q, p, 3)) || infill.some((p) => obbOverlap(q, p, 2))) continue;
  if (roads.some((r) => distPointPolyline(q.cx, q.cz, r.pts) < Math.hypot(w, d) / 2 + r.width / 2 + 2 && obbCorners(q, 1.5).some(([x, z]) => distPointPolyline(x, z, r.pts) < r.width / 2 + 2))) continue;
  if (roads.some((r) => r.pts.some(([x, z]) => {
    const dx = x - q.cx, dz = z - q.cz;
    return Math.abs(dx * Math.cos(q.rot) + dz * Math.sin(q.rot)) < q.w / 2 + r.width / 2 && Math.abs(-dx * Math.sin(q.rot) + dz * Math.cos(q.rot)) < q.d / 2 + r.width / 2;
  }))) continue;
  infill.push(q);
}
var greenPockets = [];
for (let x = -1200; x <= 1300; x += 170) for (let z = -930; z <= 790; z += 155) {
  const [wx, wz] = warp(x + 25, z + 30), r = 35 + Math.abs(Math.round((Math.sin(x * 0.13 + z * 0.19) + 1) * 14));
  if (!pointInPoly(wx, wz, land) || distPointPolyline(wx, wz, river) < r + 45 || roads.some((q) => distPointPolyline(wx, wz, q.pts) < r + q.width / 2 + 8)) continue;
  if ([...parcels, ...infill].some((q) => Math.hypot(q.cx - wx, q.cz - wz) < r + Math.hypot(q.w, q.d) / 2 + 7)) continue;
  greenPockets.push({ x: wx, z: wz, r });
}
var metroLines = [
  { name: "Blue Metro", color: "#1976a9", ids: ["fac-west-metro", "fac-central-metro", "fac-metro-interchange", "fac-meridian-rail-junction"] },
  { name: "Coastal Metro", color: "#b45279", ids: ["fac-central-metro", "fac-eastside-metro", "fac-oceanfront-metro", "fac-west-metro"] },
  { name: "Regional Rail", color: "#986739", ids: ["fac-meridian-rail-junction", "fac-rail-platform-yard", "fac-freecity-intl-airport"] }
];
var stationMap = new Map(parcels.map((p) => [p.id, p]));
var overlaps = [];
for (let i = 0; i < parcels.length; i++) for (let j = i + 1; j < parcels.length; j++) if (obbOverlap(parcels[i], parcels[j])) overlaps.push([parcels[i].id, parcels[j].id]);
var data = { status: "PROPOSED CITY MASTERPLAN \u2014 not current runtime coordinates", locations: ALL_CITY_PLACES.length, placed: parcels.length, unplaced, overlaps, land, river, roads, parcels, infill, greenPockets, metroLines };
fs.writeFileSync(out + "/proposed-real-city-masterplan.json", JSON.stringify(data, null, 2));
console.log(JSON.stringify({ places: parcels.length, unplaced, overlaps: overlaps.length, roads: roads.length, contextualInfill: infill.length }, null, 2));
var pt = (q) => q.join(",");
var poly = (a) => a.map(pt).join(" ");
function smoothClosed(pts) {
  const midpoint = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].join(",");
  return "M" + midpoint(pts[pts.length - 1], pts[0]) + pts.map((p, i) => " Q" + p.join(",") + " " + midpoint(p, pts[(i + 1) % pts.length])).join("") + " Z";
}
function smoothOpen(pts) {
  let path = "M" + pts[0].join(",");
  for (let i = 1; i < pts.length - 1; i++) {
    const next = pts[i + 1], p = pts[i];
    path += " Q" + p.join(",") + " " + [(p[0] + next[0]) / 2, (p[1] + next[1]) / 2].join(",");
  }
  return path + " L" + pts[pts.length - 1].join(",");
}
var esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
var tones = { downtown: "#8d9595", technology: "#8ca7aa", residential: "#b69c81", entertainment: "#b394a3", waterfront: "#c6b295", university: "#bca36f", industrial: "#9aa3a6", suburbs: "#b8ae93" };
var greens = /park|garden|playground|cemetery|stadium|zoo|viewpoint|promenade|botanical/;
var svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2250 -1430 4200 2700" width="2800" height="1800"><defs><pattern id="sea" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M0,32Q20,25 40,32T80,32" fill="none" stroke="#91c3ca" stroke-width="1" opacity=".3"/></pattern><pattern id="park" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="8" cy="10" r="4" fill="#84a47b"/><circle cx="23" cy="20" r="5" fill="#97b18a"/></pattern><filter id="sh"><feDropShadow dx="4" dy="6" stdDeviation="2" flood-color="#233a36" flood-opacity=".24"/></filter><clipPath id="land"><path d="${smoothClosed(land)}"/></clipPath></defs><rect x="-2250" y="-1430" width="4200" height="2700" fill="#a3ccd2"/><rect x="-2250" y="-1430" width="4200" height="2700" fill="url(#sea)"/><path d="${smoothClosed(land)}" fill="#e2dfcf" stroke="#f4ecd9" stroke-width="20" filter="url(#sh)"/>`;
svg += '<g clip-path="url(#land)">';
for (const [district, [x, z]] of Object.entries(centers)) {
  const c = tones[district];
  svg += `<ellipse cx="${x}" cy="${z}" rx="390" ry="240" fill="${c}" opacity=".16"/>`;
}
svg += `<path d="${smoothOpen(river)}" fill="none" stroke="#91ac88" stroke-width="90" stroke-linecap="round" stroke-linejoin="round"/><path d="${smoothOpen(river)}" fill="none" stroke="#8dbdc6" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>`;
for (const p of greenPockets) {
  svg += `<g transform="translate(${p.x.toFixed(1)} ${p.z.toFixed(1)})"><path d="M${-p.r} 0 Q${-p.r * 0.8} ${-p.r} 0 ${-p.r * 0.85}T${p.r} 0 Q${p.r * 0.8} ${p.r} 0 ${p.r * 0.8}T${-p.r} 0Z" fill="#b5c8a0" stroke="#a1b68b" stroke-width="2"/><path d="M${-p.r * 0.72} ${p.r * 0.3}Q0 ${-p.r * 0.65} ${p.r * 0.73} ${p.r * 0.28}" stroke="#e7e4cd" stroke-width="4" fill="none"/><g fill="#7e9f70">`;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    svg += `<circle cx="${Math.cos(a) * p.r * 0.59}" cy="${Math.sin(a) * p.r * 0.56}" r="${5 + i % 3}"/>`;
  }
  svg += "</g></g>";
}
for (const road of roads) {
  svg += `<polyline points="${poly(road.pts)}" fill="none" stroke="#b6b4ac" stroke-width="${road.width + 5}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
for (const road of roads) {
  svg += `<polyline points="${poly(road.pts)}" fill="none" stroke="${road.kind === "arterial" ? "#f3d69e" : road.kind === "collector" ? "#faf7ee" : "#f1efea"}" stroke-width="${road.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
svg += "</g>";
svg += '<g transform="translate(-1820 -70)"><rect x="-245" y="-455" width="490" height="910" rx="55" fill="#c3c7b8" stroke="#f3e8d3" stroke-width="14"/><rect x="-90" y="-377" width="44" height="754" rx="3" fill="#657573"/><path d="M-68 -352V352" stroke="#f3f4ee" stroke-dasharray="23 20" stroke-width="2"/><rect x="12" y="-265" width="130" height="550" rx="4" fill="#a3afa9"/><rect x="45" y="-155" width="110" height="310" rx="9" fill="#85999b"/><path d="M155 0H365" stroke="#ede8d6" stroke-width="17"/><g fill="#f6f4e8" stroke="#536c70" stroke-width="1.7">';
for (let y = -245; y <= 245; y += 70) svg += `<path d="M-20 ${y}l8 -22 5 0 3 17 20 7 0 4 -20 -3 -3 14 -5 0 -8 -12z"/>`;
svg += "</g></g>";
for (const [i, p] of infill.entries()) {
  const roof = ["#c8c7b8", "#bdbcb0", "#b8b5a6", "#c5bcac", "#aeb6ae"][i % 5];
  svg += `<g transform="translate(${p.cx.toFixed(1)} ${p.cz.toFixed(1)}) rotate(${p.rot * 180 / Math.PI})"><rect x="${-p.w / 2 - 2}" y="${-p.d / 2 - 2}" width="${p.w + 4}" height="${p.d + 4}" fill="#c6cbb9" rx="3"/><rect x="${-p.w / 2}" y="${-p.d / 2}" width="${p.w}" height="${p.d}" rx="1.5" fill="${roof}" stroke="#9d9f92" stroke-width=".7"/><path d="M${-p.w * 0.4} 0H${p.w * 0.4}" stroke="#ece9df" stroke-width="1" opacity=".75"/></g>`;
}
for (const p of parcels) {
  if (specialIds.has(p.id)) continue;
  const fill = greens.test(p.subType) ? "#aec39b" : tones[p.district] ?? "#aaa89e";
  svg += `<g transform="translate(${p.cx.toFixed(2)} ${p.cz.toFixed(2)}) rotate(${p.rot * 180 / Math.PI})"><rect x="${-p.w / 2 - 3}" y="${-p.d / 2 - 3}" width="${p.w + 6}" height="${p.d + 6}" rx="4" fill="#d0cbb9" stroke="#c6c3b2" stroke-width="1"/><rect x="${-p.w / 2}" y="${-p.d / 2}" width="${p.w}" height="${p.d}" rx="${greens.test(p.subType) ? 6 : 1.8}" fill="${fill}" stroke="#747e75" stroke-width="1.2" ${greens.test(p.subType) ? "" : 'filter="url(#sh)"'}/>`;
  if (greens.test(p.subType)) svg += `<rect x="${-p.w / 2 + 3}" y="${-p.d / 2 + 3}" width="${Math.max(1, p.w - 6)}" height="${Math.max(1, p.d - 6)}" rx="4" fill="url(#park)"/>`;
  else if (p.height > 30) svg += `<rect x="${-p.w * 0.24}" y="${-p.d * 0.23}" width="${p.w * 0.48}" height="${p.d * 0.46}" fill="#d4d5cd" opacity=".64"/>`;
  svg += "</g>";
}
var race = stationMap.get("fac-freecity-drift-circuit");
svg += "<path d='M1195 624Q1280 630 1320 700' fill='none' stroke='#b8b7ad' stroke-width='19'/><path d='M1195 624Q1280 630 1320 700' fill='none' stroke='#f5f2e8' stroke-width='13'/>";
svg += `<g transform="translate(${race.cx} ${race.cz}) rotate(16)"><rect x="-80" y="-150" width="160" height="300" rx="60" fill="#8eaf82" stroke="#f4eedb" stroke-width="10"/><path d="M-45 -100Q40 -135 56 -60T22 18Q-45 68 20 105T-45 120Q-65 30 -45 -20T-45 -100Z" fill="none" stroke="#6d7470" stroke-width="18"/><path d="M-45 -100Q40 -135 56 -60T22 18Q-45 68 20 105T-45 120Q-65 30 -45 -20T-45 -100Z" fill="none" stroke="#e9dfbd" stroke-width="1.8" stroke-dasharray="9 6"/></g>`;
for (const line of metroLines) {
  const points = line.ids.map((id) => stationMap.get(id)).filter(Boolean);
  if (points.length < 2) continue;
  let path = `M${points[0].cx},${points[0].cz}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    path += ` Q${(a.cx + b.cx) / 2 + 80},${(a.cz + b.cz) / 2 - 70} ${b.cx},${b.cz}`;
  }
  svg += `<path d="${path}" stroke="#fff" stroke-width="13" fill="none" opacity=".7"/><path d="${path}" stroke="${line.color}" stroke-width="7" stroke-dasharray="${line.name.includes("Metro") ? "15 8" : "0"}" fill="none" stroke-linecap="round"/>`;
  for (const p of points) svg += `<circle cx="${p.cx}" cy="${p.cz}" r="12" fill="#fbf8f1" stroke="${line.color}" stroke-width="5"/>`;
}
var districts = { downtown: "DOWNTOWN CORE", technology: "TECH DISTRICT", residential: "MIDTOWN", entertainment: "NEON & ARTS", waterfront: "OCEANFRONT", university: "UNIVERSITY QUARTER", industrial: "HARBOR INDUSTRIAL", suburbs: "PALMWOOD" };
for (const [key, [x, z]] of Object.entries(centers)) {
  svg += `<text x="${x}" y="${z - 170}" font-family="Arial" font-size="25" font-weight="800" letter-spacing="3" text-anchor="middle" fill="#40554c" stroke="#e9e7da" stroke-width="5" paint-order="stroke">${esc(districts[key])}</text>`;
}
for (const p of parcels.filter((p2) => ALL_CITY_PLACES.find((x) => x.id === p2.id)?.source === "landmark")) {
  const short = p.name.replace("Developer ", "").replace("Innovation ", "").replace("Commerce Center", "Commerce");
  svg += `<circle cx="${p.cx}" cy="${p.cz}" r="9" fill="#31564c" stroke="#fff" stroke-width="2"/><text x="${p.cx + 14}" y="${p.cz - 12}" font-family="Arial" font-size="18" font-weight="700" fill="#283e35" stroke="#f5f0e3" stroke-width="4" paint-order="stroke">${esc(short)}</text>`;
}
svg += `<g font-family="Arial" fill="#24473f"><rect x="-2220" y="-1400" width="1420" height="230" rx="12" fill="#f6f4ec" opacity=".96" stroke="#aeb7a6"/><text x="-2170" y="-1325" font-size="65" font-weight="800" letter-spacing="4">FREECITY</text><text x="-2165" y="-1275" font-size="25" font-weight="600" letter-spacing="3">ORGANIC URBAN MASTERPLAN \xB7 DESIGN PROPOSAL</text><text x="-2165" y="-1225" font-size="22">${parcels.length} / 300 named locations \xB7 ${roads.length} road segments \xB7 2 metro lines \xB7 regional rail \xB7 ${infill.length} planned background buildings</text><text x="-1820" y="430" font-size="26" font-weight="800" text-anchor="middle">INTERNATIONAL AIRPORT</text><text x="1320" y="900" font-size="23" font-weight="800" text-anchor="middle">DRIFT RACEWAY</text><text x="-100" y="1185" font-size="34" font-style="italic" letter-spacing="12" text-anchor="middle" fill="#588c96">PACIFIC OCEAN</text><text x="1800" y="-1170" font-weight="800" font-size="30" text-anchor="middle">N</text><path d="M1800 -1140l-18 45 18 -10 18 10z" fill="#24473f"/><rect x="1230" y="970" width="660" height="245" rx="10" fill="#f6f4ec" opacity=".96" stroke="#aeb7a6"/><text x="1260" y="1010" font-size="22" font-weight="800" letter-spacing="2">TRANSPORT &amp; LAND USE</text><path d="M1260 1045h80" stroke="#f3d69e" stroke-width="12"/><text x="1360" y="1053" font-size="20">Arterial boulevard</text><path d="M1260 1083h80" stroke="#1976a9" stroke-width="7" stroke-dasharray="15 8"/><text x="1360" y="1091" font-size="20">Underground metro</text><path d="M1260 1120h80" stroke="#986739" stroke-width="7"/><text x="1360" y="1128" font-size="20">Regional rail</text><rect x="1260" y="1145" width="80" height="18" fill="#aec39b"/><text x="1360" y="1163" font-size="20">Public park / greenway</text><text x="-2160" y="1170" font-size="23" font-weight="700">0                                 500 m</text><path d="M-2160 1190h500" stroke="#24473f" stroke-width="5"/><text x="-2160" y="1230" font-size="18">Concept only \u2014 registered locations and planned background scenery; not live game geography.</text></g></svg>`;
fs.writeFileSync(out + "/FreeCity_Organic_Masterplan.svg", svg);
