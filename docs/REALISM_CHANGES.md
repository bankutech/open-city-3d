# Realism changes

## Vehicle performance (src/vehicles/vehicleDynamics.ts)
- Stats are in real units: m/s for speed, m/s² for acceleration and braking.
- Targets: family sedan 0-100 km/h in about 8-11 s; sports car 3.8-5.5 s; superbike 2.5-4 s;
  buses and trucks slow (governed to 90 km/h). Bicycles top out at 30 km/h.
- Braking uses tyre-limited decelerations (about 8.5 m/s² for cars). Handbrake uses a constant decel.
- Coasting uses rolling resistance plus aero drag, not an exponential slowdown.
- Reverse acceleration and reverse top speed are per class; motorcycles can barely reverse.
- Tests: src/__tests__/vehicleRealism.test.ts (12 checks).

## Vehicle body sizes (src/vehicles/VehicleModels.tsx)
- City bus 11.5 m long (was 9.6). Sedan 1.84 m wide (was 1.94). Drift and SUV widths trimmed.

## Not changed (see notes)
- Nitro boost still multiplies speed (gameplay feature).
- Visual art style is stylized low-poly by design.
