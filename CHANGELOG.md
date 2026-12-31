# Change Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/)
and this project adheres to [Semantic Versioning](http://semver.org/).


## [Unreleased]

### Added

- support for guards (required signers) in the credentials encoding (CIP-112)
- support for sub-transactions (key 23) in a transaction body and required top-level guards (key 24) in a sub-transaction body (CIP-118); a transaction body with key 24 is rejected
- `decodeSubTxBody`, `decodeSubTx`, `encodeSubTxBody`, `encodeSubTx`, `encodeSubTxWitnessSet`, `encodeSubTxAuxiliaryData`, `validateSubTx` and `transformSubTx` for sub-transactions alone, e.g. from `cardano-cli sub-transaction build-raw`
- validation of the sub-transactions in a transaction body: no error in a sub-transaction is fixable, because a transaction includes it as it was signed, and a sub-transaction body must be canonical; sub-transactions must not have the set tag 258
- a decoded transaction keeps the original CBOR of its sub-transactions, and encodes them as they are
- `encodeRequiredTopLevelGuardDatum` for the datum of a required top-level guard; a decoded sub-transaction body keeps the original CBOR of each datum
- pool registration transactions must not contain sub-transactions, and a sub-transaction body with a pool registration must not contain required top-level guards
- support for direct deposits (key 25) and account balance intervals (key 26) in transaction and sub-transaction bodies, and for starting account balance intervals (key 27) in transaction bodies
- pool registration transactions must not contain direct deposits, account balance intervals or starting account balance intervals

### Changed

- `requiredSigners` has a `format` field and is either a set of key hashes or an ordered set of credentials (breaking)
- a parsed `TransactionBody` has the fields `subTransactions`, `directDeposits`, `accountBalanceIntervals` and `startingAccountBalanceIntervals`


## [3.0.2] - [December 21th 2023]

### Added

- support for Conway transaction body elements
- optional 258 tags for sets

### Changed

- credential types are generalized
- URL and DNS name max length changed to 128

### Fixed

- some missing validations were added
- treatment of tag 30 (no longer removed when decoding CBOR)


## [2.0.0] - [December 9th 2022]

### Added

### Changed

API related to raw transactions --- cardano-cli had moved away from its raw tx file format towards a CDDL-compliant one.

### Fixed


## [1.0.0] - [August 12th 2022]

First release supporting Babbage transaction elements.

### Added

### Changed

### Fixed

