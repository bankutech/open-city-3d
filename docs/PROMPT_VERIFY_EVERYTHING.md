# Verification Prompt: Is Everything Working?

Copy the prompt in section 2 and paste it into an AI assistant that can run commands, or follow the steps yourself. Attach or open the project folder first.

## 1. Steps to run yourself

```bash
node -v          # must be 20.19+ or 22.12+
npm install
npm run typecheck
npm test         # expect: 160 passed, 0 failed
npm run build    # expect: exit code 0, no errors
npm run dev      # then open the printed address in Chrome
```

Then, in the browser, with the developer console open:

1. The intro flyover plays. The camera never passes through a building.
2. Press Enter. The camera drops into the street.
3. Walk with W A S D. Stop at walls and cars.
4. Press E at a building entrance. The prompt appears.
5. Press F near a parked car. Drive with W A S D, Space for handbrake, F to exit.
6. Press V. The camera changes view.
7. Press M. The map opens. Press M again to close it.
8. Press Esc. The pause menu opens. Press Esc again to close it.
9. Watch two pedestrians meet. A speech bubble appears above the correct person.
10. Walk up to Maya. She greets you. Reload and visit again; the greeting changes after several visits.
11. The console shows no red errors during any of the above.

## 2. Prompt to paste

> You are verifying the Open City 3D project. Work through `PROJECT_CHECKLIST.md` and `docs/ENVIRONMENT_LIMITS.md`.
>
> 1. Run `npm run typecheck`, `npm test` and `npm run build`. Report the exact result of each, including the number of tests passed.
> 2. Search `src/` for `console.log`, `debugger`, `TODO`, `FIXME` and `placeholder` and list every match.
> 3. For each feature in the "Feature status" table of `PROJECT_CHECKLIST.md`, state PASS, FAIL or NOT VERIFIED, with the evidence. A feature marked "Built and tested" must have a passing test or a recorded browser check.
> 4. For each item in the "Not built" list of `docs/ENVIRONMENT_LIMITS.md`, confirm by searching the code that it is absent. Do not report it as working.
> 5. Do not mark anything PASS on the basis of the code looking correct. Mark it NOT VERIFIED if it was not run.
> 6. Finish with a short list of FAILs and NOT VERIFIED items, each with the file it points to.
>
> Be strict. Do not claim a visual, audio or performance result you did not observe.

## 3. What a passing result looks like

- `npm test`: 160 passed, 0 failed.
- `npm run build`: exit code 0.
- Browser console: no red errors during the steps in section 1.
- Every item marked NOT VERIFIED is listed, so nothing is hidden.
