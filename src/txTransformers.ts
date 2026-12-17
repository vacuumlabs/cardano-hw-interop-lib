import type {
  Amount,
  AUXILIARY_DATA_HASH_LENGTH,
  CostModels,
  Datum,
  FixLenBuffer,
  Int,
  Multiasset,
  PoolRegistrationCertificate,
  ReferenceScript,
  SubTransaction,
  SubTransactionBody,
  Transaction,
  TransactionBody,
  TransactionOutput,
  Uint,
  Unparsed,
  CostModelLanguageName,
} from './types'
import {AmountType, CertificateType, DatumType, TxOutputFormat} from './types'
import {transformScriptDataHash} from './scriptDataHash'
import {blake2b256, encodeToCbor, unreachable} from './utils'

const transformOptionalList = <T>(optionalList?: T[]): T[] | undefined =>
  optionalList?.length === 0 ? undefined : optionalList

const transformMultiasset = <T extends Int | Uint>(
  multiasset?: Multiasset<T>,
): Multiasset<T> | undefined =>
  multiasset === undefined
    ? undefined
    : transformOptionalList(
        multiasset
          .map(({policyId, tokens}) => ({
            policyId,
            tokens: transformOptionalList(tokens),
          }))
          .filter(({tokens}) => tokens !== undefined) as Multiasset<T>,
      )

const transformAmount = (amount: Amount): Amount => {
  switch (amount.type) {
    case AmountType.WITHOUT_MULTIASSET:
      return amount
    case AmountType.WITH_MULTIASSET: {
      // Applying the rule that outputs containing no multi-asset tokens
      // must be serialized as a simple tuple
      const multiasset = transformMultiasset(amount.multiasset)

      if (multiasset === undefined) {
        return {
          type: AmountType.WITHOUT_MULTIASSET,
          coin: amount.coin,
        }
      }

      return {
        type: AmountType.WITH_MULTIASSET,
        coin: amount.coin,
        multiasset,
      }
    }
    default:
      unreachable(amount)
  }
}

const transformDatum = (datum: Datum | undefined): Datum | undefined => {
  if (datum === undefined) return datum

  switch (datum.type) {
    case DatumType.HASH:
      return datum
    case DatumType.INLINE:
      if (datum.bytes.length === 0) {
        return undefined
      }
      return datum
    default:
      unreachable(datum)
  }
}

const transformReferenceScript = (
  referenceScript: ReferenceScript | undefined,
): ReferenceScript | undefined =>
  referenceScript === undefined
    ? undefined
    : referenceScript.length === 0
      ? undefined
      : referenceScript

const transformTxOutput = (output: TransactionOutput): TransactionOutput => {
  switch (output.format) {
    case TxOutputFormat.ARRAY_LEGACY:
      return {
        ...output,
        amount: transformAmount(output.amount),
      }
    case TxOutputFormat.MAP_BABBAGE:
      return {
        ...output,
        amount: transformAmount(output.amount),
        datum: transformDatum(output.datum),
        referenceScript: transformReferenceScript(output.referenceScript),
      }
    default:
      unreachable(output)
  }
}

/**
 * If the auxiliary data hash does not match the provided auxiliary data, it is replaced with the
 * correct hash. This is useful if the auxiliary data was reserialized canonically.
 * Some clients don't pass in auxiliary data along with the auxiliary data hash when signing the tx
 * (i.e. auxiliaryData is null). In such case, return the original hash (otherwise we would replace
 * the provided hash with a hash of undefined data).
 */
const transformAuxiliaryDataHash = (
  auxiliaryDataHash:
    | FixLenBuffer<typeof AUXILIARY_DATA_HASH_LENGTH>
    | undefined,
  auxiliaryData: Unparsed,
): FixLenBuffer<typeof AUXILIARY_DATA_HASH_LENGTH> | undefined =>
  auxiliaryData == null
    ? auxiliaryDataHash
    : blake2b256(encodeToCbor(auxiliaryData))

// a transaction body or a sub-transaction body, which has a subset of its fields
type AnyTransactionBody = SubTransactionBody & Partial<TransactionBody>

// Add 258 tags everywhere if at least one is present.
// In the future, when the tags are mandatory,
// we should add them everywhere even if not present.
// The sub-transactions (key 23) are left to transformTxBody.
export const makeSetTagsConsistent = <T extends AnyTransactionBody>(
  txBody: T,
): T => {
  const poolRegistrationCertificate = txBody.certificates?.items.find(
    ({type}) => type === CertificateType.POOL_REGISTRATION,
  ) as PoolRegistrationCertificate
  const allSets = [
    txBody.inputs,
    txBody.certificates,
    txBody.collateralInputs,
    txBody.requiredSigners,
    txBody.referenceInputs,
    txBody.proposalProcedures,
    poolRegistrationCertificate?.poolParams.poolOwners,
  ]
  const tagIsPresent = allSets.some((s) => s !== undefined && s.hasTag)
  if (tagIsPresent) {
    allSets.map((s) => {
      if (s !== undefined) {
        s.hasTag = true
      }
    })
  }
  return txBody
}

// transformations of the fields shared by a transaction and a sub-transaction body
const transformSubTxBodyFields = <T extends AnyTransactionBody>(
  txBody: T,
  auxiliaryData: Unparsed,
): T => ({
  ...txBody,
  outputs: txBody.outputs.map(transformTxOutput),
  withdrawals: transformOptionalList(txBody.withdrawals),
  auxiliaryDataHash: transformAuxiliaryDataHash(
    txBody.auxiliaryDataHash,
    auxiliaryData,
  ),
  votingProcedures: transformOptionalList(txBody.votingProcedures),
})

// makeSetTagsConsistent changes the sets in place, so copy them first
const copySubTxBodySets = (body: SubTransactionBody): SubTransactionBody => ({
  ...body,
  inputs: {...body.inputs},
  ...(body.certificates && {
    certificates: {
      ...body.certificates,
      items: body.certificates.items.map((certificate) =>
        certificate.type === CertificateType.POOL_REGISTRATION
          ? {
              ...certificate,
              poolParams: {
                ...certificate.poolParams,
                poolOwners: {...certificate.poolParams.poolOwners},
              },
            }
          : certificate,
      ),
    },
  }),
  ...(body.requiredSigners && {requiredSigners: {...body.requiredSigners}}),
  ...(body.referenceInputs && {referenceInputs: {...body.referenceInputs}}),
  ...(body.proposalProcedures && {
    proposalProcedures: {...body.proposalProcedures},
  }),
})

/**
 * Transforms the body of a sub-transaction like a transaction body,
 * except the script data hash (see transformSubTx).
 */
const transformSubTxBodyOnly = (subTx: SubTransaction): SubTransaction => ({
  ...subTx,
  body: makeSetTagsConsistent(
    transformSubTxBodyFields(
      copySubTxBodySets(subTx.body),
      subTx.auxiliaryData,
    ),
  ),
})

export const transformTxBody = (
  txBody: TransactionBody,
  auxiliaryData: Unparsed,
): TransactionBody => {
  const transformedBody = {
    ...transformSubTxBodyFields(txBody, auxiliaryData),
    collateralReturnOutput:
      txBody.collateralReturnOutput &&
      transformTxOutput(txBody.collateralReturnOutput),
    // signed sub-transactions must not change, only the set tag of key 23 is removed
    subTransactions: txBody.subTransactions && {
      ...txBody.subTransactions,
      hasTag: false,
    },
  }
  return makeSetTagsConsistent(transformedBody)
}

const transformSubTxScriptDataHash = (
  subTx: SubTransaction,
  costModels?: CostModels,
  usedCostModelLanguages?: CostModelLanguageName[],
): SubTransaction => ({
  ...subTx,
  body: {
    ...subTx.body,
    scriptDataHash: transformScriptDataHash(
      subTx.body.scriptDataHash,
      subTx.witnessSet,
      costModels,
      usedCostModelLanguages,
    ),
  },
})

/**
 * Transforms a sub-transaction alone like transformTx transforms a transaction.
 */
export const transformSubTx = (
  subTx: SubTransaction,
  costModels?: CostModels,
  usedCostModelLanguages?: CostModelLanguageName[],
): SubTransaction =>
  transformSubTxScriptDataHash(
    transformSubTxBodyOnly(subTx),
    costModels,
    usedCostModelLanguages,
  )

export const transformTx = (
  tx: Transaction,
  costModels?: CostModels,
  usedCostModelLanguages?: CostModelLanguageName[],
): Transaction => {
  const transformedBody = transformTxBody(tx.body, tx.auxiliaryData)

  const transformedBodyWithScriptHash = {
    ...transformedBody,
    scriptDataHash: transformScriptDataHash(
      transformedBody.scriptDataHash,
      tx.witnessSet,
      costModels,
      usedCostModelLanguages,
    ),
  }

  return {
    ...tx,
    body: transformedBodyWithScriptHash,
  }
}
