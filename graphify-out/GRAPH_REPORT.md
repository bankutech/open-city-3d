# Graph Report - open-city-3d-project  (2026-12-02)

## Corpus Check
- 454 files · ~498,034 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .glb 17, (none) 3, .css 1)

## Summary
- 3586 nodes · 11782 edges · 148 communities (141 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 64 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- expressService.ts
- stuntScoring.ts
- vitest
- FacilityInteriors.tsx
- mapRenderer.ts
- PersonalHQInterior.tsx
- three
- useGameStore
- IntroCinematic.tsx
- raceSim.test.ts
- routineWalkers.ts
- useGameStore.ts
- npcState.ts
- cityLayout.ts
- buildingVisitors.ts
- useServicesStore.ts
- worldSpec.ts
- surfaces.ts
- worldSimulation.ts
- spaLayout.ts
- UniversityRooms.tsx
- pedestrianVisits.ts
- cityLayout.ts
- SpecializedInteriors.tsx
- cinemaLayout.ts
- RoutineWalkers
- worldQuery.ts
- dreamHouse.test.tsx
- coreNetwork.ts
- InteriorScene.tsx
- PedestrianSystem.tsx
- assetRegistry.ts
- useGameStore
- ProceduralAudioEngine
- ProceduralCity.tsx
- universityConfig.ts
- cityPlaces.ts
- FacilityInteriors.tsx
- CivicKinds.tsx
- AirportLivingSystem.tsx
- elevatorPhysics.ts
- conversationDirector.ts
- resident.ts
- CityFacilities.tsx
- buildingGuide2060.ts
- useMeridianRental.ts
- trackCatalog.ts
- useBusinessStore.ts
- FireStationInterior.tsx
- walkways.test.ts
- useWardrobeStore.ts
- TerrainAndRoads.tsx
- httpHandler.d.ts
- cityCollision.ts
- geom.ts
- npcShopping.ts
- wallet.ts
- npcShopping.ts
- landmarkPrograms.ts
- InteriorLivingNPCs.tsx
- worldFeatures.ts
- npcRoutines.ts
- destinations.ts
- generate-project-status.mjs
- buildingQualityAudit.ts
- airportLayout.ts
- SocialHubInterior.tsx
- Blocker
- ModalDialog
- compilerOptions
- seating.ts
- TrafficControls.tsx
- carModels.ts
- security.js
- PedestrianVisitManager
- civicLots.ts
- socialHubStations.ts
- dependencies
- OpenCityDatabase
- TrafficSystem.tsx
- foodServiceConfigs.ts
- compilerOptions
- TimesSquareDistrict.tsx
- steps
- package.json
- emergencyDispatch.ts
- OpenCityDatabase
- towerClimb.ts
- transportServices.ts
- persistence.test.ts
- EmergencyDispatchSystem.tsx
- policeUpperFloors.ts
- persona.ts
- buildingFloors.ts
- policeStationLayout.ts
- Open City 3D
- raceCircuit.ts
- elevatorAndFloors.test.ts
- SagnikHologram.tsx
- fireStation.test.ts
- vehicleDynamics.ts
- res
- SpeechBubbles.tsx
- vite.config.ts
- furniture.tsx
- PlaceInspectorCard.tsx
- JsonFileStore
- storage.js
- PlayerController.tsx
- PlayerAvatar.tsx
- vercel.json
- serverlessParity.test.ts
- DynamicQueueManager
- PoliceStationExterior.tsx
- PlaceDetailsPanel.tsx
- UniversityGeometry.tsx
- expressRuntime.ts
- CityGltfModels.tsx
- UpstashKvStore
- freecityRemediation.test.tsx
- fireStationLayout.ts
- CityPlace
- placeActions.ts
- foodServicePlan.ts
- pbrDetail.ts
- AudioEngine.ts
- ref_node_path
- ServerlessResponse
- settingsSlice.ts
- CinemaSeats.tsx
- riverProfile.ts
- elevatorRide.ts
- AirplaneMesh.tsx
- main.tsx
- scripts
- SignBoard.tsx
- PolicePursuitSystem.tsx
- FreeCity — Asset Sourcing and Licence Policy
- buildings001to100.test.ts
- FreeCity — Complete Building Asset Audit
- PlazaFoodCourtScene.tsx
- validation.d.ts
- FreeCity 3D Game & Realistic Asset Production Workflow
- relay.d.ts
- AGENTS.md
- useRecreationStore.ts

## God Nodes (most connected - your core abstractions)
1. `useGameStore` - 186 edges
2. `vitest` - 117 edges
3. `Blocker()` - 108 edges
4. `SignBoard()` - 108 edges
5. `react` - 105 edges
6. `three` - 89 edges
7. `screenTexture()` - 88 edges
8. `RoomShell()` - 79 edges
9. `Plant()` - 70 edges
10. `CityPlace` - 69 edges

## Surprising Connections (you probably didn't know these)
- `Core Gameplay Systems` --references--> `DynamicQueueManager`  [INFERRED]
  README.md → src/cityLife/worldSimulation.ts
- `runServerlessEndpoint()` --calls--> `handleApiRoute()`  [EXTRACTED]
  api/_handler.js → server/core/httpHandler.js
- `runServerlessEndpoint()` --calls--> `parseAllowedOrigins()`  [EXTRACTED]
  api/_handler.js → server/core/security.js
- `bootTestServer()` --calls--> `createOpenCityApp()`  [EXTRACTED]
  src/__tests__/backend.test.ts → server/app.ts
- `bootTestServer()` --calls--> `SlidingWindowRateLimiter`  [EXTRACTED]
  src/__tests__/backend.test.ts → server/core/security.js

## Import Cycles
- 3-file cycle: `src/economy/wallet.ts -> src/store/useGameStore.ts -> src/store/slices/progressionSlice.ts -> src/economy/wallet.ts`

## Communities (148 total, 7 thin omitted)

### Community 0 - "expressService.ts"
Cohesion: 0.12
Nodes (28): PLATFORM_LENGTH_M, PLATFORM_OFFSET_M, platformPlacements(), arcPositionOf(), buildExpressFromCore(), buildExpressSchedule(), canBoardOrAlight(), dwellPhase() (+20 more)

### Community 1 - "stuntScoring.ts"
Cohesion: 0.16
Nodes (26): endStuntRun(), liveStunt, raise(), STUNT_CALLOUT_MS, StuntCallout, tickStunt(), visibleCallout(), BANK_MIN_SEC (+18 more)

### Community 2 - "vitest"
Cohesion: 0.13
Nodes (35): addToBasket(), Basket, buildReceipt(), checkout(), CheckoutResult, DEFAULT_PRODUCT_STOCK, Inventory, MAX_LINE_QUANTITY (+27 more)

### Community 3 - "FacilityInteriors.tsx"
Cohesion: 0.33
Nodes (39): RoomShell(), BankInterior(), CivicOfficeInterior(), FacilityInteriorScene(), RetailShowroomInterior(), Desk(), Monitor(), ReceptionDesk() (+31 more)

### Community 4 - "mapRenderer.ts"
Cohesion: 0.08
Nodes (49): OFFSHORE_ISLETS, filterCityPlaces(), BUILDING_DESTINATIONS, isPersonalDestination(), LANDMARK_LAYOUT, LandmarkId, LandmarkLayoutEntry, LandUse (+41 more)

### Community 5 - "PersonalHQInterior.tsx"
Cohesion: 0.19
Nodes (39): clampDreamHouseFloor(), Blocker(), ContactShadow(), Wall(), CertificateWallStand(), CompetitionTrophyPedestal(), getPlaqueTexture(), ProjectDioramaPedestal() (+31 more)

### Community 6 - "three"
Cohesion: 0.15
Nodes (25): @react-three/fiber, three, SIDEWALK_HEIGHT, BuildingDestination, clampHelicopterAirspace(), createArchitecturalBoxGeometry(), BEACON_ANGLES, CHEVRON_ROTATIONS (+17 more)

### Community 7 - "useGameStore"
Cohesion: 0.07
Nodes (37): App(), CityWorldScene(), DreamHouseInspector, FramePacer(), FullMapModal, HighQualityGuard(), SettingsMenu, ViewportSync() (+29 more)

### Community 8 - "IntroCinematic.tsx"
Cohesion: 0.24
Nodes (11): formatIntroTime(), getShotCueSnapshot(), IntroCameraRig(), IntroCinematicOverlay(), LANDING_STATIONS, publishShotCue(), shotListeners, subscribeShotCue() (+3 more)

### Community 9 - "raceSim.test.ts"
Cohesion: 0.11
Nodes (24): AI_PROFILES, AiCarState, AiProfile, CentrelineInfo, difficultyProfile(), prepareCentreline(), sampleAt(), stepAi() (+16 more)

### Community 10 - "routineWalkers.ts"
Cohesion: 0.11
Nodes (24): getFoodVisitTargets(), accessibleCityPlaces(), buildPlaceAccess(), attach(), Attachment, blockKey(), buildSidewalkNetwork(), componentCache (+16 more)

### Community 11 - "useGameStore.ts"
Cohesion: 0.11
Nodes (29): TrackLevel, ParkedVehicleSpec, GymWorkoutKind, rideTimeline, clearedLocomotionFlags(), createInteriorSlice(), createPlayerSlice(), ActiveWorkoutState (+21 more)

### Community 12 - "npcState.ts"
Cohesion: 0.10
Nodes (47): DistrictMeta, DistrictId, activeConversationCount(), setPinnedDialogueSpeaker(), speakToPlayer(), advanceNpcDialogue(), applyMood(), createNpcDialogue() (+39 more)

### Community 13 - "cityLayout.ts"
Cohesion: 0.20
Nodes (17): WATER_START_Z, BEACH_SWIM_TUBES, BEACH_WATER_PARK_POS, clampOceanSwimPos(), findNearestSwimTube(), isInOceanSwimZone(), liveSwimState, LiveSwimTubeState (+9 more)

### Community 14 - "buildingVisitors.ts"
Cohesion: 0.07
Nodes (30): advanceVisitor(), COUNTER_TRANSITIONS, createVisitor(), finish(), LIVE_STATES, SeatAllocator, step(), TABLE_TRANSITIONS (+22 more)

### Community 15 - "useServicesStore.ts"
Cohesion: 0.14
Nodes (21): ALL_CITY_PLACES, ADMISSION_WELLBEING_GAIN, EXTRA_SERVICES, fuelCostDollars(), METRES_PER_CONDITION_POINT, METRES_PER_DIRT_POINT, METRES_PER_FUEL_PERCENT, NETWORK_SUBTYPES (+13 more)

### Community 16 - "worldSpec.ts"
Cohesion: 0.12
Nodes (32): CoreRoad, buildLayoutJson(), r1(), polyArea(), polylineLength(), Pt, Issue, SurfaceLine (+24 more)

### Community 17 - "surfaces.ts"
Cohesion: 0.11
Nodes (35): react, @react-three/drei, DOOR_WIDTH, ROOM_HALF, RoomShellProps, UNIT_BOX, WallProps, WallSpec (+27 more)

### Community 18 - "worldSimulation.ts"
Cohesion: 0.08
Nodes (36): AmbientInteriorActor, CarWashBayState, CarWashStage, createCarWashBayState(), createGrocerySimulation(), getCarWashBay(), GROCERY_AISLE_SPOTS, GroceryCheckoutCallbackResult (+28 more)

### Community 19 - "spaLayout.ts"
Cohesion: 0.09
Nodes (30): SUBTYPE_META, clamp(), InteriorBlocker, interiorBlockers, resolveInteriorCollision(), wallLayout(), WallPiece, SPA_DOOR_TOP (+22 more)

### Community 20 - "UniversityRooms.tsx"
Cohesion: 0.22
Nodes (23): OpenUniversityBuilding(), getUniversityQualityProfile(), isUniversityRoomVisible(), RoomConfig, CampusWallClock(), FireExtinguisherMount(), UniversityGeometryProps, UniversityLighting() (+15 more)

### Community 21 - "pedestrianVisits.ts"
Cohesion: 0.07
Nodes (40): VisitorState, approachRoute(), DEFAULT_VISIT_CONFIG, Footprint, footprintOf(), routeLength(), segmentCrossesRect(), VisitCandidate (+32 more)

### Community 22 - "cityLayout.ts"
Cohesion: 0.11
Nodes (23): EAST_WEST_NAMES, HIGHWAY_Z, INITIAL_PARKED_VEHICLES, NORTH_SOUTH_NAMES, OPEN_CITY_COAST_CTRL, PARCEL_HALF, RACEWAY_ACCESS_LINK, RACEWAY_CENTER (+15 more)

### Community 23 - "SpecializedInteriors.tsx"
Cohesion: 0.26
Nodes (21): CeilingPanel(), LedWall(), Plant(), ArcadeCabinet(), GroceryStoreEquipment(), AiResearch(), CameraRig(), CityGroceryRoom() (+13 more)

### Community 24 - "cinemaLayout.ts"
Cohesion: 0.08
Nodes (40): applySeatedCinemaCamera(), CINEMA_MAX_FOV, CINEMA_MIN_FOV, CINEMA_SEATED_FOV, CINEMA_STANDARD_FOV, CINEMA_STEP_TRIM_LAYER, clampCinemaFov(), computeSeatedCinemaPose() (+32 more)

### Community 25 - "RoutineWalkers"
Cohesion: 0.07
Nodes (30): perimeterState, crossingAllowed(), crossingClear(), CrossingOccupancy, DEPARTURE_LEAD_HOURS, Mode, PlaceAccess, PLAN_RETRY_SEC (+22 more)

### Community 26 - "worldQuery.ts"
Cohesion: 0.13
Nodes (30): pointInPoly(), Poly, buildReclaimGrid(), RECLAIM_CELL_M, ReclaimGrid, buildTerrainChunks(), CELL_M, CHUNK_SIZE_M (+22 more)

### Community 27 - "dreamHouse.test.tsx"
Cohesion: 0.13
Nodes (24): AchievementAwardConfig, CertificationExhibitConfig, DREAM_HOUSE_AWARDS, DREAM_HOUSE_CERTIFICATIONS, DREAM_HOUSE_FOOTPRINT, DREAM_HOUSE_PROJECTS, DREAM_HOUSE_ROOMS, DreamHouseRoomId (+16 more)

### Community 28 - "coreNetwork.ts"
Cohesion: 0.21
Nodes (16): buildCoreNetwork(), buildCoreStations(), coreComponents(), CoreIssue, CoreRoadClass, CoreStation, inCoreSafe(), mulberry32() (+8 more)

### Community 29 - "InteriorScene.tsx"
Cohesion: 0.11
Nodes (32): createMuseumSimulation(), getGrocerySim(), getMuseumExhibits(), getMuseumSim(), joinPlayerGroceryQueue(), resolveMuseumTheme(), getBuildingGuideProfile(), getTransitHub() (+24 more)

### Community 30 - "PedestrianSystem.tsx"
Cohesion: 0.08
Nodes (33): ARM_L, ARM_R, BAG_REL, createRng(), EW_ROADS, EYE_L_REL, EYE_R_REL, GRID_BLOCKS (+25 more)

### Community 31 - "assetRegistry.ts"
Cohesion: 0.06
Nodes (60): failures, buildMarkdown(), exteriorDescription(), interiorDescription(), main(), OUT_DIR, testedDescription(), ASSET_BY_ID (+52 more)

### Community 32 - "useGameStore"
Cohesion: 0.14
Nodes (27): lucide-react, getStationMeta(), getDreamHouseFloorMeta(), computePlaceExitPose(), getCityPlaceById(), ConversationHistoryEntry, getConversationHistory(), createNavigationSlice() (+19 more)

### Community 33 - "ProceduralAudioEngine"
Cohesion: 0.12
Nodes (3): finiteOr(), ProceduralAudioEngine, MusicStationId

### Community 34 - "ProceduralCity.tsx"
Cohesion: 0.14
Nodes (23): buildMergedVertexColorGeo(), createBenchGeometry(), createForkedTrunkGeometry(), createGableRoofGeometry(), createHydrantGeometry(), createOakCanopyGeometry(), createPalmCanopyGeometry(), createStreetLampPoleGeometry() (+15 more)

### Community 35 - "universityConfig.ts"
Cohesion: 0.16
Nodes (17): buildUniversityColliders(), ClassroomLayoutData, getClassroomLayout(), getRoomAtPosition(), getUniversityFloorY(), LECTURE_HALL_TIERS, LECTURE_ROW_OFFSETS_X, resolveUniversityCollision() (+9 more)

### Community 36 - "cityPlaces.ts"
Cohesion: 0.10
Nodes (28): ALL_PLACE_SUBTYPES, CATEGORY_MAP, FacilityArchKind, GeoCoord, PLACE_CATEGORIES, PlaceCategoryMeta, PlaceSubType, SubTypeMeta (+20 more)

### Community 37 - "FacilityInteriors.tsx"
Cohesion: 0.14
Nodes (26): CeilingGrid(), DiningInterior(), DiningStaff(), DOOR, GymBench(), GymInterior(), GymMachine(), isOpenNow() (+18 more)

### Community 38 - "CivicKinds.tsx"
Cohesion: 0.10
Nodes (33): CivicLot, civicLotDoorPoint(), CivicBuildings(), CivicLotScene(), GroceryStoreShell(), makeSignTexture(), useShopProximity(), Apron() (+25 more)

### Community 39 - "AirportLivingSystem.tsx"
Cohesion: 0.07
Nodes (42): AgentMeshRefs, airportHumanMatCache, AirportInteriorConcourseLife(), AirportLivingSystem(), ArticulatedAirportPerson(), badgeTextureCache, _bodyDummy, _bodyWorldMat (+34 more)

### Community 40 - "elevatorPhysics.ts"
Cohesion: 0.19
Nodes (17): STOREY_HEIGHT_M, CABIN_ACCEL_MPS2, CABIN_CAPACITY, CABIN_MAX_SPEED_MPS, cabinHeightAt(), CabinMotion, cabinMotionAt(), CallRequest (+9 more)

### Community 41 - "conversationDirector.ts"
Cohesion: 0.11
Nodes (32): active, addStandaloneLine(), advance(), BubbleView, buildSnapshot(), cooldown, distanceToPlayer(), duration() (+24 more)

### Community 42 - "resident.ts"
Cohesion: 0.16
Nodes (17): EVENING, FIRST, greetingFor(), hydrateResidentMemory(), MORNING, pick(), readMemory(), REGULAR (+9 more)

### Community 43 - "CityFacilities.tsx"
Cohesion: 0.14
Nodes (35): AirTrafficRadarHead(), CityFacilities(), FacilityArchitecture(), FacilitySign(), facingYaw(), getSignTex(), shouldRenderFacilityAtDistance(), signTexCache (+27 more)

### Community 44 - "buildingGuide2060.ts"
Cohesion: 0.17
Nodes (20): AcousticLevel, BuildingGuideProfile, buildProfileForPlace(), buildValidatedRoomsAndObjects(), defaultZonesForPlace(), getAllBuildingGuideProfiles(), inferAcousticLevel(), InteriorZoneRoom (+12 more)

### Community 45 - "useMeridianRental.ts"
Cohesion: 0.09
Nodes (42): TrafficCarAgent, VehicleClass, bookingReference(), elapsedGameHours(), formatMoney(), MERIDIAN_FLEET, quoteRental(), RENTAL_CATEGORIES (+34 more)

### Community 46 - "trackCatalog.ts"
Cohesion: 0.09
Nodes (21): ACTIVE_SPORT_SUBTYPES, CLUB_PLAYLIST, OPEN_ROAD_SUBTYPES, RACE_SUBTYPES, resolveTrack(), resolveTrackPlaylist(), timeBucket, TITLES (+13 more)

### Community 47 - "useBusinessStore.ts"
Cohesion: 0.15
Nodes (23): businessById(), openingLabel(), BusinessTotals, createLedger(), dayKeyOf(), daySummary, LedgerState, MAX_RECENT_SALES (+15 more)

### Community 48 - "FireStationInterior.tsx"
Cohesion: 0.13
Nodes (33): BuildingGuideZonesLayer(), Appliance(), Box(), Bunk(), CEILING_LIGHTS, FirePlaqueSign(), FireStationInterior(), GroundFurnishings() (+25 more)

### Community 49 - "walkways.test.ts"
Cohesion: 0.13
Nodes (21): ARCH_CAUSEWAY_END_Z, ARCH_CAUSEWAY_X, ARCH_DECK_LAND_Z, ARCH_RAIL_CLEAR_HALF, archCausewayHeight(), SIDEWALK_OUTER, ISLAND_RING_RADIUS, Point (+13 more)

### Community 50 - "useWardrobeStore.ts"
Cohesion: 0.21
Nodes (21): describeRejection(), buyGarment(), BuyResult, BY_ID, equipGarment(), Garment, garmentColor(), GarmentSlot (+13 more)

### Community 51 - "TerrainAndRoads.tsx"
Cohesion: 0.09
Nodes (34): BAYVIEW_ISLAND_RADIUS, BEACH_START_Z, BLOCK_STEP, getRacewayLoopPoints(), HIGHWAY_HEIGHT, sampleSmoothCoastline(), WEST_AIRPORT_BRIDGES, AIRPORT_ANNEX_CENTER (+26 more)

### Community 52 - "httpHandler.d.ts"
Cohesion: 0.17
Nodes (5): ApiHandlerContext, HttpPayloadError, isOutboundRelayConfigured(), relayInquiryNotification(), SlidingWindowRateLimiter

### Community 53 - "cityCollision.ts"
Cohesion: 0.08
Nodes (38): cannon-es, vitest, ARCH_CAUSEWAY_START_Z, BAYVIEW_ISLAND_CENTER, BoxCollider, cellKey(), clampCameraSpringArm(), ensureCollisionGrid() (+30 more)

### Community 54 - "geom.ts"
Cohesion: 0.12
Nodes (29): buildCorePlan(), buildCorePlots(), KIND_SIZES, lineLength(), mulberry32(), PlotIssue, PlotKind, pointAlong() (+21 more)

### Community 55 - "npcShopping.ts"
Cohesion: 0.12
Nodes (24): GroceryNpcAgent, BY_ID, GARMENT_STYLES, Shopper, shopperById(), SHOPPERS, ShopperStyle, chooseBasket() (+16 more)

### Community 56 - "wallet.ts"
Cohesion: 0.14
Nodes (28): GROCERY_CASH_MIGRATION, readDone(), readLegacyGroceryCents(), runEconomyMigrations(), npcClothingVisit(), AccountRef, balanceCentsOf(), charge() (+20 more)

### Community 57 - "npcShopping.ts"
Cohesion: 0.16
Nodes (18): zustand, BusinessDef, BUSINESSES, BY_ID, CLOTHING_STORE_NAME, DELIVERY_DELAY_MS, isBusinessOpen(), isOpenAtHour() (+10 more)

### Community 58 - "landmarkPrograms.ts"
Cohesion: 0.17
Nodes (19): LANDMARK_FLOOR_INFO, LANDMARK_FLOOR_SLOTS, LANDMARK_FLOOR_SPAWNS, LANDMARK_PROGRAMS, LandmarkFloor, LandmarkProgram, POD_BACK_X, POD_HALF_Z (+11 more)

### Community 59 - "InteriorLivingNPCs.tsx"
Cohesion: 0.23
Nodes (17): buildInteriorLivingRoster(), CarryItemKind, shopForSubType(), ambientSpeechForActor(), applyRigMotion(), ArticulatedIndoorHuman(), ArticulatedIndoorHumanProps, groceryLineForStage() (+9 more)

### Community 60 - "worldFeatures.ts"
Cohesion: 0.12
Nodes (19): RACEWAY_PENINSULA_BOUNDS, WEST_AIRPORT_BOUNDS, AirportElement, CorePlot, Obb, CIRCLE_FEATURES, CircleFeature, clearOfAllFeatures() (+11 more)

### Community 61 - "npcRoutines.ts"
Cohesion: 0.09
Nodes (28): ROUTINE_MAX_TRIP_M, buildRoster(), roleAt(), STAFF_ROLES_BY_CATEGORY, STATIONS_BY_CATEGORY, stationsFor(), buildRoutines(), distanceM() (+20 more)

### Community 62 - "destinations.ts"
Cohesion: 0.13
Nodes (25): AI_EXPERIMENTS, CINEMA_SHOWREELS, DESTINATIONS_URLS, FEATURED_CINEMA_MOVIE, GAMING_LIBRARY, GITHUB_PROJECTS, InteriorId, PERSONAL_DESTINATION_IDS (+17 more)

### Community 63 - "generate-project-status.mjs"
Cohesion: 0.20
Nodes (10): apiFiles, endpoints, readText(), root, srcFiles, srcLines, storeFiles, testFiles (+2 more)

### Community 64 - "buildingQualityAudit.ts"
Cohesion: 0.14
Nodes (18): auditBuildingQuality(), BESPOKE_LANDMARK_IDS, BuildingQualityRecord, CityQualityAuditSummary, clampMetric(), evaluateAllCityBuildings(), QualityMetricKey, summarizeCityAudit() (+10 more)

### Community 65 - "airportLayout.ts"
Cohesion: 0.19
Nodes (15): AIRPORT_ELEMENTS, AirportElementKind, airportElementsOfKind(), airportIsConnected(), AirportIssue, axisBox(), insidePlatform(), runwayElements (+7 more)

### Community 66 - "SocialHubInterior.tsx"
Cohesion: 0.20
Nodes (17): CeilingGlow(), directoryTexture(), Divider(), Doorway(), FLOOR_ROOMS, HubPerson(), HubRoom, LobbyFloor() (+9 more)

### Community 67 - "Blocker"
Cohesion: 0.13
Nodes (37): Architecture(), BarShelving(), BarZone(), CeilingScheme(), CocktailTable(), Cove(), DANCE, DanceFloor() (+29 more)

### Community 68 - "ModalDialog"
Cohesion: 0.23
Nodes (13): FOCUSABLE_SELECTOR, getFocusableElements(), ModalDialog(), ModalDialogProps, Account, CATEGORIES, CATEGORY_OPTIONS, categoryOf() (+5 more)

### Community 69 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+10 more)

### Community 70 - "seating.ts"
Cohesion: 0.22
Nodes (15): isPatronOccupiedSeat(), addCouchSpots(), FACILITY_EXIT_DOOR_Z, FacilityInteriorTheme, getFacilityInteriorTheme(), getFacilityThemeSeats(), spot(), buildUniversitySeats() (+7 more)

### Community 71 - "TrafficControls.tsx"
Cohesion: 0.06
Nodes (41): STREET_CORRIDOR_WIDTH, { ewRoads }, layout, layout, { nsRoads, ewRoads }, buildRoadMarkingLayout(), EDGE_LINE_WIDTH, MARKING_Y (+33 more)

### Community 72 - "carModels.ts"
Cohesion: 0.10
Nodes (29): ALL_CAR_MODEL_FILES, animateCarModel(), AXIS_Z, CAR_MODEL_BY_CLASS, CAR_MODEL_BY_VEHICLE_ID, CAR_MODEL_VARIANTS_BY_CLASS, CarInstance, CarModelEntry (+21 more)

### Community 73 - "security.js"
Cohesion: 0.13
Nodes (27): CreateAppOptions, createOpenCityApp(), MIME_TYPES, SENSITIVE_EXTS, tryServeStatic(), handleApiRoute(), HttpPayloadError, mergeProfileCookieBackup() (+19 more)

### Community 74 - "PedestrianVisitManager"
Cohesion: 0.16
Nodes (4): BuildingVisitRegistry, isVisitorLive(), VisitorEvent, PedestrianVisitManager

### Community 75 - "civicLots.ts"
Cohesion: 0.11
Nodes (16): hasLandmarkOnBlock(), CIVIC_KIND_INFO, CIVIC_LOTS, CivicKind, CivicKindInfo, getCivicLot(), hasCivicLotOnBlock(), TRANSIT_HUBS (+8 more)

### Community 76 - "socialHubStations.ts"
Cohesion: 0.19
Nodes (12): SOCIAL_HUB_ACCENT, SOCIAL_HUB_DEPARTMENTS, SOCIAL_HUB_FLOOR_INFO, SOCIAL_HUB_SPAWNS, SocialHubDepartment, SocialHubFloor, getSocialHubStations(), lift() (+4 more)

### Community 77 - "dependencies"
Cohesion: 0.17
Nodes (12): dependencies, cannon-es@^0.20.0, lucide-react@^0.577.0, postprocessing@^6.38.0, react@^19.3.1, @react-three/drei@^10.7.9, @react-three/fiber@^9.8.2, @react-three/postprocessing@^3.2.2 (+4 more)

### Community 78 - "OpenCityDatabase"
Cohesion: 0.09
Nodes (10): OpenCityDatabase, cwd, db, distDir, port, runtimeDataDir, server, sessionSecret (+2 more)

### Community 79 - "TrafficSystem.tsx"
Cohesion: 0.25
Nodes (15): computePedestrianHazardOffset(), computeSafeFollowDist(), evaluateEmergencyYield(), isIntersectionOccupied(), isTrafficHeadlightsActive(), shouldStopForSignal(), getTrafficSignalPhase(), SIGNAL_CYCLE_DURATION (+7 more)

### Community 80 - "foodServiceConfigs.ts"
Cohesion: 0.08
Nodes (26): CAFE_PLAQUES, CORNER_COFFEE_PLACE_ID, DANCE_FLOOR, DINING_GUEST_WC_ITEMS, DINING_GUEST_WC_WALLS, DJ_BOOTH, ECHELON_PLACE_ID, ECHELON_PLAN (+18 more)

### Community 81 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleDetection, moduleResolution, noEmit (+6 more)

### Community 82 - "TimesSquareDistrict.tsx"
Cohesion: 0.13
Nodes (20): AtmosphereSystem(), CAM_DIR, computeSunDirection(), getAtmospherePalette(), LIGHT_DIR, LIGHTNING_TINT, liveAtmosphere, SKY_KEYFRAMES (+12 more)

### Community 83 - "steps"
Cohesion: 0.14
Nodes (13): jobs, verify, name, on, pull_request, push, run, uses (+5 more)

### Community 84 - "package.json"
Cohesion: 0.10
Nodes (26): devDependencies, jsdom@^31.0.1, tailwindcss@^4.3.5, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/node@^26.6.11, @types/react@^19.1.0, @types/react-dom@^19.1.0 (+18 more)

### Community 85 - "emergencyDispatch.ts"
Cohesion: 0.11
Nodes (26): AMBULANCE_ON_SCENE_SEC, AMBULANCE_SPEED_MS, DispatchEvent, DispatchIncident, DispatchKind, DispatchStation, DispatchUnit, DispatchWorld (+18 more)

### Community 86 - "OpenCityDatabase"
Cohesion: 0.08
Nodes (5): LandmarkVisitStat, OpenCityDatabase, OpenCityStore, StoredDbInquiry, StoredDbProfile

### Community 87 - "towerClimb.ts"
Cohesion: 0.08
Nodes (38): runUntil(), LiveActiveVehicleMotion, LiveEmergencySiren, liveFerrisWheel, LivePlayerMotion, LiveTrafficAgentPose, liveTrafficPoses, MAX_LIVE_PEDESTRIANS (+30 more)

### Community 88 - "transportServices.ts"
Cohesion: 0.09
Nodes (28): BUS_CAPACITY, BUS_DWELL_SEC, BUS_HEADWAY_SEC, BUS_SPAWN_PER_HOUR, BusState, CHARGE_ARRIVAL_PER_HOUR, CHARGE_SESSION_SEC, CHARGER_BAYS_PER_HUB (+20 more)

### Community 89 - "persistence.test.ts"
Cohesion: 0.16
Nodes (24): ContactInquiryForm(), ContactInquiryFormProps, BackendHealthStatus, canUseBrowserFetch(), deleteServerInquiry(), fetchApiHealth(), fetchLandmarkStats(), fetchServerInquiries() (+16 more)

### Community 90 - "EmergencyDispatchSystem.tsx"
Cohesion: 0.29
Nodes (9): createDispatchWorld(), createRng(), DISPATCH_COLORS, EmergencyDispatchSystem(), INCIDENT_SITES, pickIncidentPoint(), readStations(), STATION_SUBTYPES (+1 more)

### Community 91 - "policeUpperFloors.ts"
Cohesion: 0.14
Nodes (15): FIRE_STAIR_STATION_POSITIONS, PoliceGap, PoliceRoom, FLOOR3_FURNITURE, FLOOR3_PLAQUES, FLOOR4_FURNITURE, FLOOR4_PLAQUES, POLICE_UPPER_BLOCKERS (+7 more)

### Community 92 - "persona.ts"
Cohesion: 0.12
Nodes (18): Conversation, cache, CLOSE, CLOSE_REPLY, composeTurn(), GREET, GREET_REPLY, MOODS (+10 more)

### Community 93 - "buildingFloors.ts"
Cohesion: 0.15
Nodes (15): BuildingFloorDirectory, DREAM_HOUSE_FLOOR_LIST, DREAM_HOUSE_MAX_FLOOR, DREAM_HOUSE_MIN_FLOOR, DreamHouseFloorMeta, EXACT_FLOOR_COUNTS_BY_ID, EXPLICIT_NAME_OVERRIDES, getAllFloorDirectories() (+7 more)

### Community 94 - "policeStationLayout.ts"
Cohesion: 0.15
Nodes (20): POLICE_BLOCKERS, POLICE_DOOR_HEIGHT, POLICE_EXIT_POINT, POLICE_FURNITURE, POLICE_PLAQUES, POLICE_ROOM_HALF, POLICE_ROOMS, POLICE_SPAWN (+12 more)

### Community 95 - "Open City 3D"
Cohesion: 0.18
Nodes (10): API Endpoints, Architecture & Directory Layout, Asset pipeline and licence, Controls, Core Gameplay Systems, FreeCity, Licence, Quick Start (+2 more)

### Community 96 - "raceCircuit.ts"
Cohesion: 0.21
Nodes (13): chaikinClosed(), circuitCentreline(), insideRaceBounds(), longestStraight(), loopLength(), minTurnRadius(), RACE_BOUNDS, RACE_CIRCUIT_CONTROL (+5 more)

### Community 97 - "elevatorAndFloors.test.ts"
Cohesion: 0.23
Nodes (13): clampFloor(), createElevator(), DOOR_TIME_S, doorsOpen(), ElevatorPhase, ElevatorState, isValidFloor(), MIN_TRAVEL_S (+5 more)

### Community 98 - "SagnikHologram.tsx"
Cohesion: 0.20
Nodes (13): createHoloCardTexture(), createLensTexture(), drawFittedHoloText(), EMITTER_ANGLES, HoloCard(), HologramPaletteSpec, MODE_SPECS, PARTICLE_SEEDS (+5 more)

### Community 99 - "fireStation.test.ts"
Cohesion: 0.24
Nodes (9): FIRE_GROUND_PROBES, FIRE_UPPER_PROBES, Box, freeAt(), reachable(), FIRE_CLEAR_OBJECTS, FIRE_CLEAR_ZONE, FIRE_DOOR_POINT (+1 more)

### Community 100 - "vehicleDynamics.ts"
Cohesion: 0.21
Nodes (14): conditionSpeedFactor(), brakingDistance(), launchPedestriansHitBy(), DrivableVehicleEntity(), VehicleController(), COAST_AERO, COAST_ROLLING, decelToward() (+6 more)

### Community 101 - "res"
Cohesion: 0.22
Nodes (3): handler, mockRes(), res

### Community 102 - "SpeechBubbles.tsx"
Cohesion: 0.21
Nodes (15): getConversationSnapshot(), subscribeConversations(), getIndoorSpeechSnapshot(), subscribeIndoorSpeech(), BubbleDisplayItem, bubbleNodes, BubbleRefs, InteriorSpeechBubbles() (+7 more)

### Community 103 - "vite.config.ts"
Cohesion: 0.17
Nodes (7): @tailwindcss/vite@^4.2.1, vite@^7.3.8, @vitejs/plugin-react@^5.0.0, @tailwindcss/vite, vite, @vitejs/plugin-react, jsdomFiles

### Community 104 - "furniture.tsx"
Cohesion: 0.12
Nodes (25): AtmMachine(), BarCounter(), BarStool(), CinemaSeat(), emissive(), FireStairDoor(), matCache, Pedestal() (+17 more)

### Community 105 - "PlaceInspectorCard.tsx"
Cohesion: 0.33
Nodes (8): ADJ, buildRoadGraph(), computeCityRoute(), findNearestNode(), GraphNode, nodeId(), NODES, RouteTarget

### Community 107 - "storage.js"
Cohesion: 0.19
Nodes (8): loadDatabaseSyncClass(), require, resetSharedServerlessStoreForTests(), isValidLandmarkId(), sanitizeControlText(), VALID_LANDMARK_IDS, validateInquiryPayload(), validateProfilePayload()

### Community 108 - "PlayerController.tsx"
Cohesion: 0.16
Nodes (20): computeStereoPan(), distanceToFacilityEntrance(), boardingOpportunity, exitPointOn(), PlatformPlacement, pushOutOfCircle(), activateFacilityPrompt(), aerialForward (+12 more)

### Community 109 - "PlayerAvatar.tsx"
Cohesion: 0.40
Nodes (9): ladderPose, PlayerAvatar(), PlayerAvatarProps, writeLadderLimbPose(), CafeCupMesh(), HandCarryProp(), ShoppingBagMesh(), ShoppingBasketMesh() (+1 more)

### Community 110 - "vercel.json"
Cohesion: 0.29
Nodes (6): buildCommand, framework, headers, installCommand, outputDirectory, rewrites

### Community 111 - "serverlessParity.test.ts"
Cohesion: 0.13
Nodes (17): runServerlessEndpoint(), serverlessRateLimiter, handler(), handler(), handler(), handler(), handler(), handler() (+9 more)

### Community 113 - "PoliceStationExterior.tsx"
Cohesion: 0.35
Nodes (10): Box(), Column(), createMaterials(), Glass(), makeSignTexture(), PoliceCar(), PoliceMaterials, PoliceStationExterior() (+2 more)

### Community 114 - "PlaceDetailsPanel.tsx"
Cohesion: 0.22
Nodes (12): placeToRouteTarget(), nearestVehicleId(), rideDestinations(), ticketIsUsable(), todayIso(), useServicesStore, openWardrobeFor(), openPanel() (+4 more)

### Community 115 - "UniversityGeometry.tsx"
Cohesion: 0.22
Nodes (18): WALL_THICKNESS, DoorSpec, FloorMaterialKind, InstancedLockers(), InstancedTrofferLights(), SwingingDoorProps, SwingingDoorUnit(), UniversityGeometry() (+10 more)

### Community 116 - "expressRuntime.ts"
Cohesion: 0.18
Nodes (15): exitPlatformFor(), PLATFORM_WIDTH_M, carCentreAt(), devTimeWarp(), EXPRESS, EXPRESS_PLATFORMS, expressStateAt(), PLATFORM_TOP_Y (+7 more)

### Community 117 - "CityGltfModels.tsx"
Cohesion: 0.16
Nodes (17): CachedTemplate, CityGltfAsset(), CityGltfInstanceProps, configureTemplateMaterials(), EvChargingKioskModel(), HERO_BUILDING_GLB_SPECS, HERO_PROP_GLB_SPECS, lastUrlSyncTime (+9 more)

### Community 119 - "freecityRemediation.test.tsx"
Cohesion: 0.21
Nodes (11): derivePlayerMode(), MODE_BADGE_LABELS, MODE_CONTROL_HINTS, ModeControlHint, PlayerLocomotionMode, PlayerModeInputs, GAME_STATE_VERSION, migratePersistedGameState() (+3 more)

### Community 120 - "fireStationLayout.ts"
Cohesion: 0.16
Nodes (15): FIRE_DOOR_HEIGHT, FIRE_GROUND_PLAQUES, FIRE_H, FIRE_UPPER_PLAQUES, FIRE_WALL_HEIGHT, fireGroundBlockers(), FirePlaque, fireUpperBlockers() (+7 more)

### Community 121 - "CityPlace"
Cohesion: 0.30
Nodes (10): CityPlace, FireStairOptions, getFireStairStations(), getPlayableFloorDirectory(), FireStationStationOptions, FoodPlan, FoodStationOptions, InteriorStation (+2 more)

### Community 122 - "placeActions.ts"
Cohesion: 0.29
Nodes (11): getCivicKindInfo(), BANK_SERVICE_SUBTYPES, canEnterPlaceInterior(), getPlaceActions(), OUTDOOR_ONLY_SUBTYPES, PlaceActionId, RESTRICTED_SITE_SUBTYPES, ROBBABLE_SUBTYPES (+3 more)

### Community 123 - "foodServicePlan.ts"
Cohesion: 0.15
Nodes (13): FOOD_BACK_OF_HOUSE, FOOD_DOOR_H, FOOD_H, FOOD_UPPER_PLAN_FRAME, FOOD_UPPER_PROBES, FOOD_WALL_H, foodFloorBlockers(), FoodItem (+5 more)

### Community 124 - "pbrDetail.ts"
Cohesion: 0.40
Nodes (12): applySurfaceDetail(), concreteDetail(), finalize(), getSurfaceDetail(), glassDetail(), heightToNormal(), makeCanvas(), metalDetail() (+4 more)

### Community 125 - "AudioEngine.ts"
Cohesion: 0.11
Nodes (20): audioEngine, DrumTriggers, midiToFreq(), MUSIC_STATION_ORDER, MUSIC_STATIONS, MusicStationMeta, planStationStep(), ScheduledStepPlan (+12 more)

### Community 126 - "ref_node_path"
Cohesion: 0.24
Nodes (3): loadOrCreateSessionSecret(), rotateSessionSecret(), SECRET

### Community 127 - "ServerlessResponse"
Cohesion: 0.20
Nodes (3): ServerlessHandler, ServerlessRequest, ServerlessResponse

### Community 128 - "settingsSlice.ts"
Cohesion: 0.27
Nodes (10): getNextStation(), isTrackLevel(), clampFinite(), createSettingsSlice(), DEFAULT_SETTINGS_STATE, readBoolean(), readStringArray(), sanitizePersistedSettings() (+2 more)

### Community 129 - "CinemaSeats.tsx"
Cohesion: 0.24
Nodes (10): CINEMA_OCCUPIED_PATRONS, CINEMA_ROWS, CinemaPatrons(), CinemaSeats(), composeLocal(), RED_UPHOLSTERY_SHADES, SeatPlacement, VIP_UPHOLSTERY_SHADES (+2 more)

### Community 130 - "riverProfile.ts"
Cohesion: 0.33
Nodes (8): catmullRom(), distanceToRiver(), mulberry32(), riverBankHeight(), riverCentreline(), RiverSample, WATERCOURSES, centre

### Community 131 - "elevatorRide.ts"
Cohesion: 0.31
Nodes (8): DOOR_MOVE_MS, floorY(), frame(), MAX_RIDE_MS, RideFrame, rideFrameAt(), RidePhase, PHASE_TEXT

### Community 132 - "AirplaneMesh.tsx"
Cohesion: 0.24
Nodes (9): airplaneGeoCache, AirplaneGeoSet, AirplaneModel(), getAirplaneGeos(), getMergedAirplaneGeos(), MERGED_PLANE_EMISSIVE_MAT, MERGED_PLANE_SOLID_MAT, mergedAirplaneGeoCache (+1 more)

### Community 135 - "main.tsx"
Cohesion: 0.22
Nodes (7): @fontsource/jetbrains-mono@^5.3.0, @fontsource/oswald@^5.3.0, react-dom@^19.3.1, @fontsource/jetbrains-mono, @fontsource/oswald, react-dom, nativeWarn

### Community 136 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, dev, preview, server, start, status, test (+1 more)

### Community 137 - "SignBoard.tsx"
Cohesion: 0.18
Nodes (16): AnimatedTrain(), ArrivalBoard(), CeilingGrid(), DirectionSign(), DOOR, Platform(), SOUTH, TrackSegment() (+8 more)

### Community 138 - "PolicePursuitSystem.tsx"
Cohesion: 0.31
Nodes (7): liveEmergencySirens, CruiserState, OfficerState, PoliceOfficerMesh(), PolicePursuitSystem(), choosePursuitHeading(), VehicleLiveAnim

### Community 139 - "FreeCity — Asset Sourcing and Licence Policy"
Cohesion: 0.25
Nodes (7): 1. What this workspace can actually do, 2. Licence findings that shaped the decision, 3. Decision, 4. Pipeline the registry enforces, 5. Adding a licensed model later, 6. Licence register, FreeCity — Asset Sourcing and Licence Policy

### Community 140 - "buildings001to100.test.ts"
Cohesion: 0.29
Nodes (6): FIRE_STATION_PLACE_ID, CAFE_PLAN, HARBOR_PLAN, LANDMARK_IDS, TRACKED_100, TRACKED_300

### Community 141 - "FreeCity — Complete Building Asset Audit"
Cohesion: 0.33
Nodes (5): Audit, FreeCity — Complete Building Asset Audit, Known gaps (read before claiming completion), Quality rubric, Scope

### Community 142 - "PlazaFoodCourtScene.tsx"
Cohesion: 0.53
Nodes (5): makeCanvasTexture(), PlazaFoodCourtScene(), StaffRefs, WAITER_CALLOUT_TEXT, WelcomingWaiter()

### Community 143 - "validation.d.ts"
Cohesion: 0.50
Nodes (3): ProfilePayload, RejectedInquiryInput, ValidatedInquiryInput

### Community 144 - "FreeCity 3D Game & Realistic Asset Production Workflow"
Cohesion: 0.40
Nodes (4): 1. Architecture & Scale Conventions, 2. Blender -> GLB Asset Pipeline, 3. FreeCity Integration & Verification, FreeCity 3D Game & Realistic Asset Production Workflow

### Community 147 - "useRecreationStore.ts"
Cohesion: 0.26
Nodes (15): ActiveSession, ACTIVITIES_BY_SUBTYPE, activitiesForSubType(), applyActivity(), EMPTY_PROGRESS, findActivity(), RECREATION_SUBTYPES, RecreationActivity (+7 more)

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `cityCollision.ts` to `expressService.ts`, `stuntScoring.ts`, `vitest`, `riverProfile.ts`, `mapRenderer.ts`, `useGameStore`, `raceSim.test.ts`, `routineWalkers.ts`, `useGameStore.ts`, `buildings001to100.test.ts`, `cityLayout.ts`, `buildingVisitors.ts`, `useServicesStore.ts`, `worldSpec.ts`, `npcState.ts`, `worldSimulation.ts`, `spaLayout.ts`, `useRecreationStore.ts`, `pedestrianVisits.ts`, `cityLayout.ts`, `cinemaLayout.ts`, `RoutineWalkers`, `worldQuery.ts`, `dreamHouse.test.tsx`, `coreNetwork.ts`, `InteriorScene.tsx`, `assetRegistry.ts`, `universityConfig.ts`, `cityPlaces.ts`, `elevatorPhysics.ts`, `conversationDirector.ts`, `resident.ts`, `buildingGuide2060.ts`, `useMeridianRental.ts`, `trackCatalog.ts`, `walkways.test.ts`, `TerrainAndRoads.tsx`, `geom.ts`, `npcShopping.ts`, `wallet.ts`, `npcShopping.ts`, `landmarkPrograms.ts`, `worldFeatures.ts`, `npcRoutines.ts`, `airportLayout.ts`, `seating.ts`, `TrafficControls.tsx`, `carModels.ts`, `civicLots.ts`, `TrafficSystem.tsx`, `foodServiceConfigs.ts`, `package.json`, `emergencyDispatch.ts`, `towerClimb.ts`, `transportServices.ts`, `persistence.test.ts`, `policeUpperFloors.ts`, `buildingFloors.ts`, `policeStationLayout.ts`, `raceCircuit.ts`, `elevatorAndFloors.test.ts`, `fireStation.test.ts`, `res`, `vite.config.ts`, `serverlessParity.test.ts`, `PlaceDetailsPanel.tsx`, `expressRuntime.ts`, `freecityRemediation.test.tsx`, `CityPlace`, `placeActions.ts`, `AudioEngine.ts`, `ref_node_path`?**
  _High betweenness centrality (0.185) - this node is a cross-community bridge._
- **Should `expressService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11931818181818182 - nodes in this community are weakly interconnected._
- **Why does `useGameStore` connect `useGameStore` to `settingsSlice.ts`, `CinemaSeats.tsx`, `vitest`, `FacilityInteriors.tsx`, `mapRenderer.ts`, `PersonalHQInterior.tsx`, `elevatorRide.ts`, `useGameStore`, `IntroCinematic.tsx`, `three`, `PolicePursuitSystem.tsx`, `useGameStore.ts`, `npcState.ts`, `cityLayout.ts`, `PlazaFoodCourtScene.tsx`, `useServicesStore.ts`, `surfaces.ts`, `worldSimulation.ts`, `useRecreationStore.ts`, `UniversityRooms.tsx`, `cinemaLayout.ts`, `dreamHouse.test.tsx`, `InteriorScene.tsx`, `PedestrianSystem.tsx`, `assetRegistry.ts`, `ProceduralCity.tsx`, `universityConfig.ts`, `cityPlaces.ts`, `FacilityInteriors.tsx`, `AirportLivingSystem.tsx`, `CityFacilities.tsx`, `useMeridianRental.ts`, `trackCatalog.ts`, `useBusinessStore.ts`, `FireStationInterior.tsx`, `useWardrobeStore.ts`, `TerrainAndRoads.tsx`, `npcShopping.ts`, `wallet.ts`, `npcShopping.ts`, `landmarkPrograms.ts`, `InteriorLivingNPCs.tsx`, `destinations.ts`, `SocialHubInterior.tsx`, `seating.ts`, `socialHubStations.ts`, `TrafficSystem.tsx`, `TimesSquareDistrict.tsx`, `towerClimb.ts`, `transportServices.ts`, `persistence.test.ts`, `EmergencyDispatchSystem.tsx`, `SagnikHologram.tsx`, `vehicleDynamics.ts`, `SpeechBubbles.tsx`, `PlayerController.tsx`, `PlayerAvatar.tsx`, `PlaceDetailsPanel.tsx`, `UniversityGeometry.tsx`, `freecityRemediation.test.tsx`, `CityPlace`, `placeActions.ts`, `AudioEngine.ts`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Should `vitest` be split into smaller, more focused modules?**
  _Cohesion score 0.1323671497584541 - nodes in this community are weakly interconnected._
- **Why does `three` connect `three` to `expressService.ts`, `CinemaSeats.tsx`, `AirplaneMesh.tsx`, `PersonalHQInterior.tsx`, `useGameStore`, `IntroCinematic.tsx`, `SignBoard.tsx`, `PolicePursuitSystem.tsx`, `cityLayout.ts`, `PlazaFoodCourtScene.tsx`, `surfaces.ts`, `worldSimulation.ts`, `UniversityRooms.tsx`, `cityLayout.ts`, `SpecializedInteriors.tsx`, `cinemaLayout.ts`, `worldQuery.ts`, `dreamHouse.test.tsx`, `InteriorScene.tsx`, `PedestrianSystem.tsx`, `assetRegistry.ts`, `useGameStore`, `ProceduralCity.tsx`, `cityPlaces.ts`, `FacilityInteriors.tsx`, `CivicKinds.tsx`, `AirportLivingSystem.tsx`, `CityFacilities.tsx`, `FireStationInterior.tsx`, `walkways.test.ts`, `TerrainAndRoads.tsx`, `cityCollision.ts`, `InteriorLivingNPCs.tsx`, `SocialHubInterior.tsx`, `Blocker`, `TrafficControls.tsx`, `carModels.ts`, `dependencies`, `TrafficSystem.tsx`, `TimesSquareDistrict.tsx`, `package.json`, `towerClimb.ts`, `transportServices.ts`, `EmergencyDispatchSystem.tsx`, `SagnikHologram.tsx`, `vehicleDynamics.ts`, `SpeechBubbles.tsx`, `furniture.tsx`, `PlayerController.tsx`, `PlayerAvatar.tsx`, `PoliceStationExterior.tsx`, `UniversityGeometry.tsx`, `CityGltfModels.tsx`, `freecityRemediation.test.tsx`, `pbrDetail.ts`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `mapRenderer.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08311688311688312 - nodes in this community are weakly interconnected._
- **Should `useGameStore` be split into smaller, more focused modules?**
  _Cohesion score 0.07058823529411765 - nodes in this community are weakly interconnected._