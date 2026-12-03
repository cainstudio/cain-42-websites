# CFS Limitations

- Constructed 60-candidate experiment microcosm; outcomes are deterministic Bernoulli draws from the committed salt, not LLM agents.
- Cell effects are designed to be learnable; the held-out candidate of each cell is never run.
- The forecast is a signed claim about an experiment, never an authorization.
- The insider is a declared weak adversary: 12 forged successes each on the eight weakest candidates.
- At this budget the forecast does NOT beat a careful empirical screen (regret within 0.02, not lower); its value is held-out calibration, the refusal bound and the poison boundary.
- Two salts on one host; external reviewer NOT OBTAINED; not general RSI, not AGI.

- **The forecast does not beat a careful empirical screen.** Its point choice is within 0.02 regret
  of the screen; the calibrated number's value here is the bound and the poison boundary, not a
  better winner.
- The held-out set is 12 candidates (one per cell); the calibration is an average over 768 held-out
  predictions per salt across 64 worlds, not a per-candidate guarantee.
- Cell effects are designed to be learnable, and the cell prior is shrunk to the global mean with a
  fixed constant. Other priors, budgets and cell geometries are not tested.
- The forged claim is a declared weak adversary: 12 successes each on the eight weakest candidates.
  A claim that matches the observed rate is accepted **and re-sampled**, never trusted as written.
- Two salts on one host; the examiner is a program, not an independent reviewer.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**
