# SHIRUNOERA — approved-feed partition rollout (design only)

## Verified baseline
PR #106 deployed subject-scoped browser HTML. PR #108 read-only probe on 6,878 published rows reconciled all raw cells, canonical questions, global IDs and original order. Original CSV: 3,189,324 UTF-8 bytes and 1,777,023 UTF-16 units. Subject partitions: Japanese 681,516 B; math 465,291 B; English 738,010 B; science 522,966 B; social studies 979,574 B. All below the current 4 Mi UTF-16 unit guard.

## Non-negotiable contract
The existing approved publication sheet remains the only source for this experiment. Never read MASTER/review sheets into a public feed. Preserve exact IDs, metadata, existing routes and local learning records. Never serve a stale snapshot after a committed unpublish. Do not infer permission from the presence of a row in a private sheet.

## Candidate publication protocol
1. Inspect the actual writer (including GAS, manual approvals, direct sheet writes and any automation). Establish one authoritative revision mechanism that cannot be bypassed by any publication mutation. If this cannot be established, retain the current full CSV route.
2. Before an approved dataset mutation can become effective, mark its revision pending; readers using the new protocol must fail closed while pending. Use a monotonically increasing revision and a trusted authority, not a TTL or an eventually consistent cache as proof of current authorization.
3. Build immutable subject partitions from one validated source revision, reconcile all rows, global IDs, ordering and counts, and create a manifest with schema, revision, source hash, partition hash, count and size. Reject unknown subjects and over-limit partitions.
4. Publish only after verification, using an atomic compare-and-set against the still-current authoritative revision. Never allow a delayed writer to reactivate an older version.
5. Reader: consult current authority on each request; only read the matching generation, check partition integrity and reject missing, inconsistent or pending data. Define concurrency semantics at the authority read; recheck the revision before responding. Keep all-subject catalog and legacy routes consistent with the same generation. Catalog counts alone are not authorization.
6. Rollback is a new verified revision of the currently approved source, not unconditional fallback to the prior snapshot. Existing live CSV remains the production path until this contract is demonstrated.

## Current scope
The in-memory reference model tests a simulated authoritative revision, pending state, partial/corrupt partitions, stale and competing writers and unpublish. It does not prove distributed atomicity, live source freshness, actual network speed or production permission enforcement. No publisher, storage, GAS, sheet edits or Cloudflare bindings are created by this PR.

## Release gates
- Identify the real publication writer and all bypass paths; test concurrent additions, edits and unpublish against actual source.
- Select storage and consistency model; measure cost, latency and capacity (including all-subject catalog).
- Validate atomic switch, stale-reader races, permission failures, outage handling and recovery in a separate environment.
- Verify public ID set and exact content against live approved source; test all five subjects, old links, history and editorial counts.
- Record a rollback plan and an operational approval before any production cutover.
