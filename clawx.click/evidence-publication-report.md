# CAIN-42 evidence publication & preservation report

**Overall status: PUBLISHED BUT NOT FULLY VERIFIED**

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

- records: **110** · sealed: **108** · negative or partial: **19** · unsealed/pilot: **2** · externally reviewed: **0**
- registry SHA-256: `18706b84049aa07797e0eced17831cc00be37ddf219aa24f37f3a39e5d074f7e`
- registry identical across live hosts: **True** (cainstudio, mcpgate, clawx, HF)
- live checks: **16/20** (audit mirror unreachable)

| # | deliverable | status | path | detail |
|---|---|---|---|---|
| 1 | Complete evidence inventory | COMPLETED AND VERIFIED | `artifacts/rsi-audit/EVIDENCE_GRAPH.json; artifacts/evidence-registry/MASTER_INDEX.json` | 110 deduplicated records across 17 families |
| 2 | Historical evidence preservation archive | PARTIALLY COMPLETED | `/root/cain-studio-platform/artifacts/evidence-registry/backup-20261201T033807Z.tar.gz` | sha256 e0a403ec1ad66b4d…; restore tested ok=True; local disk only, no off-host replica |
| 3 | Canonical machine-readable registry | COMPLETED AND VERIFIED | `artifacts/evidence-registry/REGISTRY.json + REGISTRY.jsonl + REGISTRY.csv` | registry sha256 18706b84049aa07797e0eced17831cc00be37ddf219aa24f37f3a39e5d074f7e |
| 4 | Experiment metadata schema | COMPLETED AND VERIFIED | `artifacts/evidence-registry/SCHEMA.json` | 34 observed fields; required set; missing = null or NOT_RECORDED |
| 5 | Artifact integrity manifests | COMPLETED AND VERIFIED | `each bundle MANIFEST.json + MERKLE_ROOT.txt` | merkle root + seal recorded per sealed record |
| 6 | Verification reports | COMPLETED AND VERIFIED | `bundle VERIFICATION_RESULTS.json; artifacts/evidence-registry/CONSISTENCY.json` | 16/20 live checks; registry identical across 4 live hosts |
| 7 | Human-readable research reports | COMPLETED AND VERIFIED | `evidence-registry.html; research-changelog.html; rsi-final-report.html; rsi-audit.html` | served on 3 domains + HF |
| 8 | Reproduction packages | PARTIALLY COMPLETED | `bundle/verify_*.py in each sealed bundle` | standalone verifiers shipped; engine source withheld by IP policy |
| 9 | CAIN Studio publication updates | COMPLETED AND VERIFIED | `https://cainstudio.online/evidence-registry.html` | HTTP 200 |
| 10 | MCPGate publication updates | COMPLETED AND VERIFIED | `https://mcpgate.online/evidence-registry.html` | HTTP 200 |
| 11 | ClawX publication updates | COMPLETED AND VERIFIED | `https://clawx.click/evidence-registry.html` | HTTP 200 |
| 12 | Audit mirror synchronization | BLOCKED | `https://audit.cainstudio.online/` | host does not resolve from this host (HTTP 000); local audit pages published instead |
| 13 | Hugging Face research updates | COMPLETED AND VERIFIED | `https://vicentenoriega-cain-42.static.hf.space/evidence-registry.html` | HTTP 200; JSON byte-identical; HTML body identical (HF injects a script/meta) |
| 14 | Public master evidence index | COMPLETED AND VERIFIED | `/evidence-registry.html + /evidence-registry.json` | identical registry sha256 on all 4 live hosts |
| 15 | Unified research changelog | COMPLETED AND VERIFIED | `/research-changelog.html + .json` | 8 entries: 7 sealed studies + 1 unsealed OEL-4 pilot |
| 16 | Automated publication pipeline | PARTIALLY COMPLETED | `scripts/evidence/build_registry.py + cron 06:15 UTC` | idempotent build over all roots incl. HF staging; no automated HF/audit push |
| 17 | Cross-platform consistency checker | COMPLETED AND VERIFIED | `artifacts/evidence-registry/CONSISTENCY.json` | 5 destinations x 4 pages; 16/20 pass; audit mirror unreachable |
| 18 | Backup and recovery documentation | PARTIALLY COMPLETED | `artifacts/evidence-registry/BACKUP.json` | /root/cain-studio-platform/artifacts/evidence-registry/backup-20261201T033807Z.tar.gz; restore_ok=True; retention = local disk |
| 19 | Public accessibility audit | COMPLETED AND VERIFIED | `artifacts/evidence-registry/CONSISTENCY.json` | 4 destinations x 4 pages = 16 x 200; audit mirror failure reported |
| 20 | Complete publication status report | COMPLETED AND VERIFIED | `artifacts/evidence-registry/PUBLICATION_REPORT.json + .md` | this report |

## Honesty

- 0 external reproductions; 0 independent scientific reviews (classes E and F are NONE OBTAINED)
- clean-copy reproduction by the same team is class D and is not external reproduction
- audit.cainstudio.online was checked and does not resolve from this host; not claimed as synchronized
- backup is local disk only; restore was tested but no off-host replica exists
- a seal certifies re-verification at sealing time, not the truth of the claim
- HF serves the same registry JSON byte-for-byte; its HTML has HF-injected script/meta tags

## Remaining gaps

- `audit.cainstudio.online` does not resolve: the audit mirror is **BLOCKED**, not synchronized.
- No off-host backup replica; the tested restore is from a local tarball.
- No external reproduction or independent scientific review (0 attestations).
- The registry is not yet OMEGA-sealed as a publication; it is served with a published SHA-256 and a daily rebuild.
- Automated publish covers the three domains and HF staging; HF upload is a manual scripted step.
