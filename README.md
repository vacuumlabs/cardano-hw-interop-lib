# Cardano HW Interoperability Library

JavaScript library to validate and transform Cardano transactions according to [CIP-0021](https://github.com/cardano-foundation/CIPs/blob/master/CIP-0021/CIP-0021.md).

## Available methods

The provided functions operate on either a:

- transaction body - only the transaction body as defined in the [CDDL](https://github.com/input-output-hk/cardano-ledger/blob/master/eras/alonzo/test-suite/cddl-files/alonzo.cddl#L50-L65)
- transaction - as defined in the [CDDL](https://github.com/input-output-hk/cardano-ledger/blob/master/eras/alonzo/test-suite/cddl-files/alonzo.cddl#L13-L18) or outputted by `cardano-cli transaction build-raw`
- sub-transaction - as defined in the [CDDL](https://github.com/IntersectMBO/cardano-ledger/blob/ee2f709102d1aeab90997d2fb402e2cfbcbba91b/eras/dijkstra/impl/cddl/data/dijkstra.cddl#L833-L834) or outputted by `cardano-cli sub-transaction build-raw`

### `decode`

Parses a CBOR encoded input into a `TransactionBody` or `Transaction`, respectively. If the CBOR is malformed the parser will throw an error. Available methods:

```ts
decodeTxBody(txBodyCbor: Buffer) => TransactionBody
decodeTx(txCbor: Buffer) => Transaction
decodeSubTxBody(subTxBodyCbor: Buffer) => SubTransactionBody
decodeSubTx(subTxCbor: Buffer) => SubTransaction
```

The `TransactionBody` object mostly follows the CDDL, but sometimes makes small deviations for better developer experience, such as parsing certain tuples as objects, or maps as arrays because working with maps is cumbersome in JavaScript.

When parsing a transaction or a sub-transaction, fields other than its body are only decoded from CBOR and are not parsed according to the CDDL, in TypeScript they have type `unknown`.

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

The sub-transactions of a decoded transaction are an exception: they are encoded with their original bytes, so that their signatures stay valid. `encodeSubTxWitnessSet`, `encodeSubTxAuxiliaryData` and `encodeRequiredTopLevelGuardDatum` also return the original bytes.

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

Errors in a sub-transaction of a transaction are never fixable, because a change would invalidate its signatures.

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

`transformTx` and `transformTxBody` do not change the content of the sub-transactions. `transformSubTx` can change the ID of a sub-transaction, so use it before signing. The Plutus V4 cost models are not supported yet.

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
