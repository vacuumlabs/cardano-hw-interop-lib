# Cardano HW Interoperability Library

JavaScript library to validate and transform Cardano transactions according to [CIP-0021](https://github.com/cardano-foundation/CIPs/blob/master/CIP-0021/CIP-0021.md).

## Available methods

The provided functions operate on either a:

- transaction body - only the transaction body as defined in the [CDDL](https://github.com/input-output-hk/cardano-ledger/blob/master/eras/alonzo/test-suite/cddl-files/alonzo.cddl#L50-L65)
- transaction - as defined in the [CDDL](https://github.com/input-output-hk/cardano-ledger/blob/master/eras/alonzo/test-suite/cddl-files/alonzo.cddl#L13-L18) or outputted by `cardano-cli transaction build-raw`
- sub-transaction (CIP-118, Dijkstra era) - `[sub_transaction_body, transaction_witness_set, auxiliary_data / nil]` as defined in the Dijkstra CDDL, in a transaction body (key 23) or outputted by `cardano-cli sub-transaction build-raw` (envelope types `Unwitnessed SubTx DijkstraEra` and `Witnessed SubTx DijkstraEra`)

### `decode`

Parses a CBOR encoded input into a `TransactionBody` or `Transaction`, respectively. If the CBOR is malformed the parser will throw an error. Available methods:

```ts
decodeTxBody(txBodyCbor: Buffer) => TransactionBody
decodeTx(txCbor: Buffer) => Transaction
decodeSubTxBody(subTxBodyCbor: Buffer) => SubTransactionBody
decodeSubTx(subTxCbor: Buffer) => SubTransaction
```

The `TransactionBody` object mostly follows the CDDL, but sometimes makes small deviations for better developer experience, such as parsing certain tuples as objects, or maps as arrays because working with maps is cumbersome in JavaScript.

When parsing a transaction, fields other than the transaction body are only decoded from CBOR and are not parsed according to the CDDL, in TypeScript they have type `unknown`.

A sub-transaction body has the fields of a transaction body, except the fee, the update, the collateral fields and sub-transactions; the parser rejects them. Only a sub-transaction body has the required top-level guards (key 24); the parser rejects them in a transaction body. The witness set and the auxiliary data of a sub-transaction are only decoded from CBOR, like in a transaction. The required top-level guards (key 24) keep their datum (`plutus_data` or `null`) only decoded from CBOR, together with its original CBOR. The Dijkstra keys 25 and 26 are not supported yet.

### `encode`

Takes a `TransactionBody` or `Transaction` object and encodes it back to CBOR using canonical CBOR serialization format as specified in [Section 3.9 of CBOR RFC](https://datatracker.ietf.org/doc/html/rfc7049#section-3.9). Available methods:

```ts
encodeTxBody(txBody: TransactionBody) => Buffer
encodeTx(tx: Transaction) => Buffer
encodeSubTxBody(subTxBody: SubTransactionBody) => Buffer
encodeSubTx(subTx: SubTransaction) => Buffer
encodeSubTxWitnessSet(subTx: SubTransaction) => Buffer
encodeSubTxAuxiliaryData(subTx: SubTransaction) => Buffer | null
encodeRequiredTopLevelGuardDatum(guard: RequiredTopLevelGuard) => Buffer | null
```

A transaction body includes each sub-transaction as it was signed, and a hardware wallet sends the datum of each required top-level guard as it is. So `decodeTx` and `decodeTxBody` keep the original CBOR of each sub-transaction (`originalCbor`), and `decodeSubTx`, `decodeSubTxBody` and the decoding of a sub-transaction in a transaction keep the original CBOR of each datum (`originalDatumCbor`). The encoding functions use these original bytes: `encodeTx` and `encodeTxBody` encode each sub-transaction as it is, and `encodeSubTxWitnessSet`, `encodeSubTxAuxiliaryData` and `encodeRequiredTopLevelGuardDatum` return the original bytes.

### `validate`

Takes a CBOR encoded input, validates it according to `CIP-0021` and returns an array of found validation errors.
The validation errors are of type `ValidationError` and we distinguish between _fixable_ and _unfixable_ errors. If the `validate` function reports:

- no _fixable_ and no _unfixable_ errors then the CBOR is already fully compliant with CIP-0021.
- only _fixable_ errors then a call to a `transform` function will solve the found errors and the _transaction_ will be compliant with CIP-0021.
- _unfixable_ errors then the library is not able to transform the CBOR by itself.

Note that if the input is not a valid CBOR, an error might be thrown.

Available methods:

```ts
validateTxBody(txBodyCbor: Buffer) => ValidationError[]
validateTx(txCbor: Buffer) => ValidationError[]
validateSubTx(subTxCbor: Buffer) => ValidationError[]
```

Each sub-transaction body in a transaction follows the rules of a transaction body, and its errors have the position `transaction_body.sub_transactions[i].body...`. The set tags must be consistent in each body separately. A transaction includes each sub-transaction as it was signed, and a change of the sub-transaction would invalidate its witnesses, so no error in a sub-transaction is fixable. A hardware wallet serializes a sub-transaction body canonically, so it must be canonical (`Sub-transaction body CBOR is not canonical`); the witness set and the auxiliary data are kept as they are. The sub-transactions themselves (key 23) must not have the set tag 258, because a hardware wallet serializes them as a plain array, as cardano-ledger and cardano-cli encode them. cardano-ledger also accepts the tag on key 23, but with the tag the transaction ID on the hardware wallet would not be the same.

The list of all possible validation errors can be found [here](./src/errors/validationError.ts)

### `transform`

Takes a `TransactionBody` or `Transaction` object and applies non-destructive transformations on it to fix fixable validation errors. Returns a new transformed object of the same type. Available methods:

```ts
transformTxBody(txBody: TransactionBody) => TransactionBody
transformTx(
  tx: Transaction,
  costModels?: CostModels,
  usedCostModelLanguages?: CostModelLanguageName[],
) => Transaction
transformSubTx(
  subTx: SubTransaction,
  costModels?: CostModels,
  usedCostModelLanguages?: CostModelLanguageName[],
) => SubTransaction
```

`transformTxBody` and `transformTx` keep the sub-transactions in the body as they were signed, and only remove the set tag of the sub-transactions (key 23). `transformSubTx` transforms a sub-transaction alone, and recomputes its script data hash from its own witness set. Any change of a sub-transaction body changes the sub-transaction ID, so it invalidates the key witnesses of the sub-transaction. The Plutus V4 cost models, which the scripts of a sub-transaction need, are not supported yet.

Note: the length of the resulting CBOR might be increased or decreased which might affect the minimum required fee. An increase in CBOR length should be very rare.

#### Cost models for Plutus transactions

If the transaction contains a `scriptDataHash` (i.e. it uses Plutus scripts), `transformTx` must recompute the hash after canonically re-encoding the witness set, and therefore needs the cost models for the Plutus language versions used by the transaction.

Cost models are part of the protocol parameters and can be obtained from any of the standard sources, for example:

- `cardano-cli query protocol-parameters --mainnet` — look at the `costModels` field
- Blockfrost — `GET /epochs/latest/parameters` returns `cost_models`
- Koios — `/epoch_params`
- Ogmios — `queryLedgerState/protocolParameters` returns `plutusCostModels`

The `CostModels` type is a `Map` keyed by `CostModelLanguageName` (`'PlutusV1' | 'PlutusV2' | 'PlutusV3'`) with the per-language array of cost integers as the value. You only need to provide entries for languages that may appear in the transaction; entries for unused languages are ignored.

```ts
import {transformTx, CostModels} from 'cardano-hw-interop-lib'

const costModels: CostModels = new Map([
  ['PlutusV2', [/* ...cost integers from protocol parameters... */]],
])

const transformed = transformTx(tx, costModels)
```

By default, the languages used by the transaction are inferred from the inline Plutus scripts in the witness set. When inference is not possible — e.g. when scripts are supplied only as reference scripts — pass `usedCostModelLanguages` explicitly:

```ts
transformTx(tx, costModels, ['PlutusV2'])
```
