# Backend scripts

Small operational helpers. Run them from the `backend/` directory with the
project virtualenv active:

```bash
python scripts/check_db.py      # tables and columns of the local sqlite file
python scripts/dump_db.py       # every row, as JSON lines per table
python scripts/smoke_scan.py    # score one scam and one legitimate message
```

`check_db.py` and `dump_db.py` read the database path from `app.config`
(`DATABASE_URL`), so they follow `.env` instead of assuming the current
directory.

## Model training (offline, optional)

`generate_and_score.py`, `quick_train.py`, `train_v2_realistic.py` and
`train_v2b_balance.py` rebuild `backend/ml_model.joblib`. They are research
scripts, not part of the running app or the test suite:

- they need `pandas` on top of the pinned requirements;
- they are slow and full of randomness (synthetic data generation);
- running them overwrites the shipped model file.

The shipped `ml_model.joblib` is what the classifier loads in production and
in tests, so do not retrain unless you mean to replace it.
