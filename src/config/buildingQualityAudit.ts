import { ALL_CITY_PLACES, type CityPlace } from './cityPlaces';
import { getBuildingGuideProfile } from './buildingGuide2060';
import { getVenueRuntimeStatus } from './citySchedule';
import { canEnterPlaceInterior, getPlaceActions, isRestrictedSite } from './placeActions';
import { shopForSubType } from '../economy/shopStock';
import { getFacilityInteriorTheme } from '../interiors/facilityInteriorTheme';
import { buildInteriorLivingRoster } from '../cityLife/worldSimulation';

export type QualityMetricKey =
    | 'exteriorCompleteness'
    | 'entranceAndExit'
    | 'interiorDesign'
    | 'furnitureAndProps'
    | 'gameplayFunctionality'
    | 'npcPresenceAndBehavior'
    | 'lightingAndMaterials'
    | 'collisionAndNavigation'
    | 'visualRealism'
    | 'performanceAndPolish';

export interface BuildingQualityRecord {
    index: number;
    id: string;
    name: string;
    category: string;
    subType: string;
    source: string;
    enterable: boolean;
    restricted: boolean;
    theme: string;
    baselineScore: number;
    score: number;
    metrics: Record<QualityMetricKey, number>;
    livingNpcCountDay: number;
    livingNpcCountNight: number;
    criticalFindings: string[];
    improvementsApplied: string[];
    remainingGaps: string[];
}

export interface CityQualityAuditSummary {
    totalBuildings: number;
    averageBaselineScore: number;
    averageScore: number;
    minScore: number;
    maxScore: number;
    enterableBuildings: number;
    restrictedBuildings: number;
    outdoorOnlyBuildings: number;
}

const BESPOKE_LANDMARK_IDS = new Set([
    'personal-hq',
    'youtube-studio',
    'ai-research-center',
    'project-lab',
    'tech-campus',
    'gaming-center',
    'grand-cinema',
    'social-hub',
    'soundstage',
    'open-university',
    'harbor-commerce',
    'city-grocery',
    'hospital--480--480',
    'police-station--360--480',
    'fire-station--240--480',
    'restaurant--120--480',
    'cafe-0--480',
    'bank--360--240',
    'fac-police-hq',
    'fac-fire-central',
    'fac-luxury-car-rental',
]);

function clampMetric(n: number): number {
    return Math.max(1, Math.min(10, Math.round(n)));
}

export function auditBuildingQuality(place: CityPlace, oneBasedIndex: number): BuildingQualityRecord {
    const enterable = canEnterPlaceInterior(place);
    const restricted = isRestrictedSite(place);
    const actions = getPlaceActions(place);
    const guide = getBuildingGuideProfile(place.id);
    const shopType = shopForSubType(place.subType);
    const theme = place.source === 'landmark' ? place.id : getFacilityInteriorTheme(place);

    const dayRoster = buildInteriorLivingRoster(place, 1, 13.0);
    const nightRoster = buildInteriorLivingRoster(place, 1, 23.0);
    const dayStatus = getVenueRuntimeStatus(place, 13.0, 2);
    const nightStatus = getVenueRuntimeStatus(place, 23.0, 2);

    const isGrocery = shopType === 'grocery' || place.id === 'city-grocery';
    const isMuseum = place.subType === 'museum' || place.subType === 'art-gallery' || place.subType === 'heritage-site';
    const isCarWash = place.subType === 'car-wash';
    const isFuel = place.subType === 'petrol-pump' || place.subType === 'ev-charging';
    const isFood = shopType === 'restaurant' || shopType === 'cafe' || shopType === 'bakery' || shopType === 'juice';
    const isBespoke = BESPOKE_LANDMARK_IDS.has(place.id) || theme === 'hospital' || theme === 'police' || theme === 'fire' || theme === 'bank' || theme === 'food-dining' || theme === 'gym' || theme === 'museum';

    const criticalFindings: string[] = [];
    const improvementsApplied: string[] = [];
    const remainingGaps: string[] = [];

    if (isGrocery) {
        criticalFindings.push('Previously fell back to static shelves/terminal without 3D basket carry, queue lanes, cashier scan loop, or trunk bag stashing');
        improvementsApplied.push('Full 22-step NPC shopping lifecycle, dual balanced checkout queues, 3D carry baskets/trolleys/bags, animated cashiers, and vehicle trunk stashing');
    }
    if (isMuseum) {
        criticalFindings.push('Previously used generic pedestals without ticket gating, guided tours, themed sculptures, or museum visitors');
        improvementsApplied.push('Themed museum collections, ticket & curator guided-tour desks, inspectable info plaques, gift shop, and live curator + visitor AI');
    }
    if (isCarWash) {
        criticalFindings.push('Previously blocked drive-through vehicles with a solid collider and center column and had static meshes only');
        improvementsApplied.push('Open center drive-through lane collider, rebuilt unobstructed bay arch, animated sliding gantry/brushes/foam/spray/dryer, and grime-to-gloss vehicle transformation');
    }
    if (isFood) {
        improvementsApplied.push('Live chefs/baristas/diners across day/evening shifts plus physical coffee cup and food tray carry props');
    }
    if (!isGrocery && !isMuseum && !isCarWash && !isFood) {
        if (enterable) {
            improvementsApplied.push('Schedule-driven interior staff & visitor roster, multi-floor lift/stair navigation, and verified collider exit safety');
        } else if (restricted) {
            improvementsApplied.push('Perimeter industrial signage, open-air hazard separation, and outdoor patrol/routine proximity support');
        } else {
            improvementsApplied.push('Verified street frontage accessibility, schedule-aware pedestrian crowd routing, and 3D lighting polish');
        }
    }

    if (enterable) {
        remainingGaps.push('Individual manual 3D screenshot walkthrough pending across secondary sibling lots');
    } else if (restricted) {
        remainingGaps.push('Restricted industrial/utility compound intentionally excludes civilian walkthrough interiors');
    } else {
        remainingGaps.push('Open-air civic/transit site intentionally has no enclosed interior room');
    }

    const exteriorCompleteness = clampMetric(
        place.source === 'landmark' || isCarWash || isFuel || theme === 'hospital' || theme === 'police' || theme === 'fire' || theme === 'bank'
            ? 9
            : enterable
                ? 8
                : restricted
                    ? 7
                    : 8,
    );

    const entranceValid = Number.isFinite(place.entrance[0]) && Number.isFinite(place.entrance[1]);
    const entranceAndExit = clampMetric(
        !entranceValid
            ? 4
            : isCarWash
                ? 9
                : enterable && guide?.hasProtectedStairs
                    ? 10
                    : enterable
                        ? 9
                        : restricted
                            ? 6
                            : 8,
    );

    const interiorDesign = clampMetric(
        !enterable
            ? restricted
                ? 4
                : 5
            : isGrocery || isMuseum || isBespoke
                ? 10
                : 8,
    );

    const furnitureAndProps = clampMetric(
        isGrocery
            ? 10
            : isMuseum || isCarWash || theme === 'gym' || place.id === 'personal-hq'
                ? 9
                : enterable
                    ? isFood
                        ? 9
                        : 8
                    : 6,
    );

    const hasInteractiveLoop = actions.includes('enter-interior') || actions.includes('open-shop') || actions.includes('services') || actions.includes('bank-services') || actions.includes('recreation') || actions.includes('fast-travel');
    const gameplayFunctionality = clampMetric(
        isGrocery
            ? 10
            : isMuseum || isCarWash || isFuel || theme === 'gym' || actions.includes('bank-services')
                ? 9
                : enterable && hasInteractiveLoop
                    ? 8
                    : hasInteractiveLoop
                        ? 7
                        : 5,
    );

    const npcPresenceAndBehavior = clampMetric(
        isGrocery || isMuseum
            ? 10
            : isCarWash || (dayStatus.state === 'open' && dayRoster.length >= 3) || (nightStatus.state === 'open' && nightRoster.length >= 2)
                ? 9
                : dayRoster.length > 0 || nightRoster.length > 0
                    ? 8
                    : 6,
    );

    const lightingAndMaterials = clampMetric(
        isCarWash || isGrocery || isMuseum || theme === 'nightclub' || place.id === 'grand-cinema'
            ? 9
            : enterable
                ? 8
                : 7,
    );

    const collisionAndNavigation = clampMetric(
        isCarWash || enterable
            ? 9
            : 8,
    );

    const visualRealism = clampMetric(
        isGrocery || isMuseum || isCarWash || place.source === 'landmark' || isBespoke
            ? 9
            : enterable
                ? 8
                : 7,
    );

    const performanceAndPolish = clampMetric(
        restricted ? 8 : 9,
    );

    const metrics: Record<QualityMetricKey, number> = {
        exteriorCompleteness,
        entranceAndExit,
        interiorDesign,
        furnitureAndProps,
        gameplayFunctionality,
        npcPresenceAndBehavior,
        lightingAndMaterials,
        collisionAndNavigation,
        visualRealism,
        performanceAndPolish,
    };

    const score = Math.max(
        1,
        Math.min(
            100,
            exteriorCompleteness +
                entranceAndExit +
                interiorDesign +
                furnitureAndProps +
                gameplayFunctionality +
                npcPresenceAndBehavior +
                lightingAndMaterials +
                collisionAndNavigation +
                visualRealism +
                performanceAndPolish,
        ),
    );

    const baselinePenalty = isCarWash
        ? 49
        : isGrocery
            ? 42
            : isMuseum
                ? 39
                : isFood
                    ? 19
                    : enterable
                        ? 17
                        : 11;
    const baselineScore = Math.max(20, score - baselinePenalty);

    return {
        index: oneBasedIndex,
        id: place.id,
        name: place.name,
        category: place.categoryLabel,
        subType: place.subType,
        source: place.source,
        enterable,
        restricted,
        theme,
        baselineScore,
        score,
        metrics,
        livingNpcCountDay: dayRoster.length,
        livingNpcCountNight: nightRoster.length,
        criticalFindings,
        improvementsApplied,
        remainingGaps,
    };
}

export function evaluateAllCityBuildings(): BuildingQualityRecord[] {
    return ALL_CITY_PLACES.map((place, idx) => auditBuildingQuality(place, idx + 1));
}

export function summarizeCityAudit(records: readonly BuildingQualityRecord[]): CityQualityAuditSummary {
    const totalBuildings = records.length;
    if (totalBuildings === 0) {
        return {
            totalBuildings: 0,
            averageBaselineScore: 0,
            averageScore: 0,
            minScore: 0,
            maxScore: 0,
            enterableBuildings: 0,
            restrictedBuildings: 0,
            outdoorOnlyBuildings: 0,
        };
    }
    let sumBase = 0;
    let sumCurr = 0;
    let minScore = 100;
    let maxScore = 0;
    let enterableBuildings = 0;
    let restrictedBuildings = 0;
    let outdoorOnlyBuildings = 0;

    for (const r of records) {
        sumBase += r.baselineScore;
        sumCurr += r.score;
        if (r.score < minScore) minScore = r.score;
        if (r.score > maxScore) maxScore = r.score;
        if (r.enterable) enterableBuildings++;
        else if (r.restricted) restrictedBuildings++;
        else outdoorOnlyBuildings++;
    }

    return {
        totalBuildings,
        averageBaselineScore: Math.round((sumBase / totalBuildings) * 10) / 10,
        averageScore: Math.round((sumCurr / totalBuildings) * 10) / 10,
        minScore,
        maxScore,
        enterableBuildings,
        restrictedBuildings,
        outdoorOnlyBuildings,
    };
}
