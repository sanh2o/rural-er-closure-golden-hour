# Rural ER Closure Detour & Golden-Hour Clock · BC

Interactive audit pairing **archived Northern Health BC ER status snapshots** with winter mountain highway diversion times, illustrative cardiac/stroke/trauma survival decay curves, and locum physician vs. air-ambulance medevac economics.

**Live app:** https://sanh2o.github.io/rural-er-closure-golden-hour/

## Run Locally
```bash
python3 scripts/build_data.py
node --test tests/model.test.mjs
node scripts/results.mjs
python3 scripts/qa_domain.py
```

## License
MIT (see `LICENSE`).
