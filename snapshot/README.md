# Starfish beta deployment snapshot

At Ethereum mainnet block 26,654,420 (18 December 2026, 03:02:47 UTC), the [beta landing contract](https://etherscan.io/address/0x000000000000001a8f86d612db457d7c0252a282) required both configured verifiers. Neither had a pending drop. This statement applies to that block only.

During the follow-up capture, dRPC and Blast each returned chain ID 1, the same target hash before and after the reads and identical results for 102 fixed-height state reads (60 calls and 42 code reads). Both reported a finalized head of 26,654,580, 160 blocks above the target. The [evidence](evidence.json) records provider observations and the [capture](capture.json) includes their state responses. These reports do not independently establish consensus finality, ancestry or state proofs. The original capture omitted finality metadata. The later reads agree with its state results but cannot establish what providers reported at that earlier time.

## What the snapshot establishes

- At Starfish height 93 the landing contract had two slots, Ziren first and SP1 second. The disabled mask, dropping index and drop time were zero. The [landing loop](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/contracts/starfish/src/TacitBlocksV2.sol#L1068-L1078) requires every enabled verifier to accept the same public values.
- The contract reported no successor, no freeze and a 3,600-second force delay. GOVERNANCE matched the engineAdmin in contracts/deployments/1.json. This does not establish the current signer set or threshold.
- The SP1 wrapper referenced the planned Praxis verifier. Its program key matched the release pin, the verifier identifier matched the verifier's response and the recorded runtime hash matched the deployed code. The common spend relation matched both recorded relation IDs.
- The Ziren entry address and runtime hash matched the plan and release. All 36 kernel addresses matched in order. The Keccak digest of the concatenated ABI-encoded address and code-hash pairs matched the [release commitment](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/contracts/starfish/programs/pins.json). The exodus hasher runtime hash and empty note root also matched.
- Rebuilt TacitBlocksV2, ZirenBlockVerifier, SP1BlockVerifier and SP1VerifierPraxis with solc-js 0.8.39, Solady 0.1.26, via IR, optimizer 200, Prague and no CBOR. All four creation hashes matched. Runtime templates matched byte-for-byte after inserting the deployed immutable words at compiler-reported offsets. Repeated words were checked for consistency. Key settings above were checked separately. This did not independently reconstruct every constructor input.

## Reproduction

From the Tacit repository root at a790a4fe36dcb554da3b54f58ab88335d0958c87, set D to the absolute directory containing this report. The following commands use a new temporary directory. Node 25, npm and a primed npm cache were used. If missing dependencies prevent an offline install, omit --offline to download the locked packages.

```sh
T=$(mktemp -d)
cp "$D"/package*.json "$D/build.cjs" "$T/"
(cd "$T" && npm ci --offline --ignore-scripts --no-audit --no-fund)
node "$T/build.cjs" "$T/out.json"
node "$D/verify.mjs" "$D/capture.json" "$T/out.json" "$T/replay.json"
cmp "$T/replay.json" "$D/evidence.json"
```

For an optional fresh historical read, continue in the same shell with curl installed.

```sh
node "$D/check.mjs" "$T/fresh.json"
node "$D/verify.mjs" "$T/fresh.json" "$T/out.json" "$T/fresh-summary.json"
```

The reader tries dRPC, Tenderly, Blast and Cloudflare in order until two providers supply complete responses. Public archive access and rate limits vary. Transport or unavailable RPC responses allow fallback. A block validation failure or disagreement between completed captures stops the run. Fresh observation times and finalized heads can differ. Compare readings and runtime hashes across runs. All output paths must be new. Offline replay checks recorded values and provider agreement without authenticating their provenance.

The assessment does not rebuild guest programs, verify the trusted setup, prove cryptographic soundness, inspect historical proofs or cover other deployments. No wallet, keys, signed messages or transactions were used.
