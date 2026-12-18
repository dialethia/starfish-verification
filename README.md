# Beyond BN254: What Starfish actually checks on Ethereum

*dialethia · 18 December 2026*

[Read on X](https://x.com/i/article/2133776853601267712) · [Join the discussion](https://x.com/0xDialethia/status/2133780172180705321) · [Download the v1.0 release](https://github.com/dialethia/starfish-verification/releases/tag/v1.0)

The first number I looked for was two. The more revealing number was zero.

[Starfish](https://tacit.finance/starfish/), [Tacit](https://tacit.finance/)’s private payments system, uses two proof systems to check a block. Its Ethereum contract records how many verifiers it started with. That number stays the same even if one of them is later disabled.

For anyone holding funds in a private payment pool, the stakes are straightforward. A proof helps establish that someone is entitled to spend the money they’re claiming. If a pool relies on that proof alone and accepts a forgery, it could pay out funds the claimant never owned.

## Why I looked

On 6 December, the [Ethereum Foundation warned](https://blog.ethereum.org/2026/12/06/bn254-security-warning) that applications should treat BN254 as insecure even against classical attackers. It asked teams using the curve to reassess their other lines of defence. [ETHBEAT’s tracker](https://ethbeat.org/privacy/bn254-flows) gives a sense of how many privacy applications have a stake in that question.

Consider [Tacit Pay](https://ethbeat.org/privacy/projects/tacit-pay), Tacit’s earlier private ETH pool. As ETHBEAT documents, it checks spending proofs using Groth16 over BN254. The pool and verifier are immutable. Replacing that verifier requires a new pool. **If you hold funds in Tacit Pay, Starfish’s additional checks don’t extend to those funds.**

Starfish also uses BN254. So I wanted to know whether a false acceptance by its BN254 verifier alone could get an invalid block through.

**At Ethereum block 26,654,420, the answer was no.** Ziren, a hash-based verifier, also had to approve the same public values. The disabled mask was zero, and neither verifier was scheduled for removal.

## Two proofs for the same decision

Tacit’s [technical notes](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/contracts/starfish/SOUNDNESS.md) explain what each component is trusted to do. I checked how the beta deployment implements that design.

A Starfish block bundles private payments into a proposed change to the ledger. The Ethereum contract checks the public values describing that change. The beta deployment has two ways to verify the computation.

![At Ethereum block 26,654,420, Ziren and SP1 checked the same public values. Both had to accept for a Starfish block to land.](assets/two-proofs.png)

| Verifier | What it relies on |
|---|---|
| [Ziren](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/contracts/starfish/src/ZirenBlockVerifier.sol#L13-L24) | A hash-based proof, a fixed verifier entry point and the supporting contracts it calls |
| [SP1](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/contracts/starfish/src/sp1-praxis/SP1VerifierPraxis.sol#L8-L13) | A final Groth16 proof over BN254 using the Praxis trusted setup key |

The [contract’s verification loop](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/contracts/starfish/src/TacitBlocksV2.sol#L1068-L1078) skips disabled slots. It gives every remaining verifier the same public values and rejects the block if any one refuses.

That means a false acceptance by SP1 alone would still leave the Ziren check to pass. There’s a limit to what that buys. Both proof systems check the same underlying rules. If the program encoded the wrong rule for how much a payment could spend, two proofs could faithfully confirm that the program ran as written.

## What the deployment showed

I used the [beta contract](https://etherscan.io/address/0x000000000000001a8f86d612db457d7c0252a282) at [Ethereum block 26,654,420](https://etherscan.io/block/26654420), timestamped 18 December 2026 at 03:02:47 UTC. Starfish’s own ledger was at height 93.

| Question | Observation |
|---|---|
| Which verifiers occupied the two slots? | Ziren first, SP1 second |
| Which could the contract skip? | Neither. `disabled` was 0. |
| Was a removal pending? | No. Both `dropping` and `dropAt` were 0. |
| Did the program identifiers match the release? | The SP1 program key matched, and both release records agreed with the contract’s spend relation ID. |
| Did the Ziren contracts match? | The entry code hash, all 36 kernel addresses in order and the combined address and code hash commitment matched. |

I also rebuilt the landing contract, both verifier wrappers and the Praxis verifier. All four creation-code hashes matched the [release records](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/contracts/starfish/programs/pins.json). The runtime code matched after inserting the immutable values read from the deployment into the compiler’s designated positions. That comparison checks the code around those values. It doesn’t independently establish that every constructor argument was correct.

## Why the date matters

Which verifier is removed matters. Removing Ziren would leave SP1’s BN254-based proof as the only block proof required. Removing SP1 would leave the hash-based Ziren proof in place.

[Governance can schedule a removal](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/contracts/starfish/src/TacitBlocksV2.sol#L624-L673) with seven days’ notice. Removing Ziren also requires the chain to be retired and stalled with overdue work in its queue. A successful block cancels a pending Ziren removal. At least one verifier must remain.

A future reader could therefore see the same contract address, the same code and the same count of two, yet face a different set of proof requirements. That’s why I’d include **the active verifier set and any scheduled changes** in every published assessment of a system like this.

## What remains outside the check

Block verification answers one question about ledger integrity. A person deciding whether to use a private wallet has others.

- **Who can open it?** For accounts derived from an Ethereum wallet signature, the [signing key remains a dependency](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/docs/QUANTUM-STATUS.md#L91-L92).
- **What can observers see?** [Starfish documents](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/dapp/starfish/docs/index.html#L296-L310) that deposits and exits are public. The prover can also see which parts of a spend belong together.
- **What protects a recipient’s memo?** The [wallet combines ML-KEM-768 and secp256k1](https://github.com/z0r0z/tacit/blob/a790a4fe36dcb554da3b54f58ab88335d0958c87/contracts/starfish/wallet/src/memo.rs#L1-L22). That is a separate mechanism from either block verifier.

This check covers one beta deployment at one block. It gives no system-wide guarantee of quantum resistance, privacy or fund safety. It also says nothing about the protections on the legacy Tacit chain or an external pool before funds enter Starfish.

## Reproduce the result

The [reproduction guide](snapshot/README.md) includes an offline replay and an optional fresh historical read. The [recorded evidence](snapshot/evidence.json) separates 60 contract calls from 42 code reads per provider. No wallet or transaction is needed.

The first version of the evidence package missed an important detail. It recorded the target block hash without saving what the providers reported as finalized. On a later capture, dRPC and Blast agreed on all 102 readings and both reported a finalized head 160 blocks above the target. That is provider-reported evidence. I did not independently verify Ethereum consensus or state proofs.

## Acknowledgements

Credit for Starfish’s dual-proof design goes to [z0r0z](https://github.com/z0r0z) ([@z0r0zzz](https://x.com/z0r0zzz)) and the [Tacit contributors](https://github.com/z0r0z/tacit). For more on the system, see the [Starfish documentation](https://tacit.finance/starfish/docs/) and Tacit’s updates on [@tacitfi](https://x.com/tacitfi).

**Disclosure.** I’ve contributed to Tacit. I used Codex to prepare the assessment and Claude in a separate workspace to reproduce the reads and builds, challenge the claims and review the revisions. The review caught the missing finality record and a historical data provider that had stopped serving the required reads. Both issues were addressed. This is an AI-assisted deployment check, with no professional security audit or project endorsement implied. The work did not independently rebuild the guest programs, validate the trusted setup or prove either proof system sound.

## License

The original verification scripts are available under the [MIT License](LICENSE). The article, recorded Ethereum data and third-party works are outside the scope of that license.
