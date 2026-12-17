import {decodeFirstSync} from 'cbor'

import type {SubTransaction, SubTransactionBody, TransactionBody} from './types'
import {TransactionBodyKeys} from './utils'

const MAJOR_TYPE_MAP = 5
const MAJOR_TYPE_TAG = 6
const INDEFINITE_LENGTH = 31
const BREAK = 0xff

type Range = {start: number; end: number}

// the header of the CBOR item at the offset, the length is null if indefinite
const readHeader = (cbor: Buffer, offset: number) => {
  const majorType = Math.floor(cbor[offset] / 32)
  const additionalInfo = cbor[offset] % 32
  if (additionalInfo < 24) {
    return {majorType, length: additionalInfo, headerLength: 1}
  }
  switch (additionalInfo) {
    case 24:
      return {majorType, length: cbor.readUInt8(offset + 1), headerLength: 2}
    case 25:
      return {majorType, length: cbor.readUInt16BE(offset + 1), headerLength: 3}
    case 26:
      return {majorType, length: cbor.readUInt32BE(offset + 1), headerLength: 5}
    case 27:
      return {
        majorType,
        length: Number(cbor.readBigUInt64BE(offset + 1)),
        headerLength: 9,
      }
    case INDEFINITE_LENGTH:
      return {majorType, length: null, headerLength: 1}
    default:
      throw new Error('Invalid CBOR')
  }
}

const itemEnd = (cbor: Buffer, offset: number): number =>
  offset +
  decodeFirstSync(cbor.subarray(offset), {extendedResults: true}).length

// the items of the array or the keys and values of the map at the offset,
// after a tag (e.g. the set tag 258) if there is one
const containerItems = (cbor: Buffer, offset: number): Range[] => {
  let header = readHeader(cbor, offset)
  while (header.majorType === MAJOR_TYPE_TAG) {
    offset += header.headerLength
    header = readHeader(cbor, offset)
  }
  const isMap = header.majorType === MAJOR_TYPE_MAP
  const count =
    header.length === null ? Infinity : header.length * (isMap ? 2 : 1)
  const items: Range[] = []
  let position = offset + header.headerLength
  while (items.length < count) {
    if (header.length === null && cbor[position] === BREAK) break
    const end = itemEnd(cbor, position)
    items.push({start: position, end})
    position = end
  }
  return items
}

const mapValue = (
  cbor: Buffer,
  offset: number,
  key: number,
): Range | undefined => {
  const items = containerItems(cbor, offset)
  for (let i = 0; i < items.length; i += 2) {
    if (decodeFirstSync(cbor.subarray(items[i].start, items[i].end)) === key) {
      return items[i + 1]
    }
  }
  return undefined
}

const slice = (cbor: Buffer, {start, end}: Range): Buffer =>
  cbor.subarray(start, end)

export const txBodyCbor = (txCbor: Buffer): Buffer =>
  slice(txCbor, containerItems(txCbor, 0)[0])

// The original CBOR of the datum of each required top-level guard: a hardware
// wallet sends the datum as it is.
export const withOriginalDatumCbor = (
  subTxBody: SubTransactionBody,
  bodyCbor: Buffer,
): SubTransactionBody => {
  const guards = mapValue(
    bodyCbor,
    0,
    TransactionBodyKeys.REQUIRED_TOP_LEVEL_GUARDS,
  )
  if (subTxBody.requiredTopLevelGuards === undefined || guards === undefined) {
    return subTxBody
  }
  const items = containerItems(bodyCbor, guards.start)
  return {
    ...subTxBody,
    requiredTopLevelGuards: subTxBody.requiredTopLevelGuards.map(
      (guard, i) => ({
        ...guard,
        originalDatumCbor: slice(bodyCbor, items[2 * i + 1]),
      }),
    ),
  }
}

// the original CBOR of the body, the witness set and the auxiliary data
export const subTxPartsCbor = (subTxCbor: Buffer): Buffer[] =>
  containerItems(subTxCbor, 0).map((range) => slice(subTxCbor, range))

// The original CBOR of each sub-transaction in the transaction body: a
// sub-transaction is signed, so it is encoded as it is.
export const withOriginalSubTxCbor = (
  txBody: TransactionBody,
  bodyCbor: Buffer,
): TransactionBody => {
  const subTransactions = mapValue(
    bodyCbor,
    0,
    TransactionBodyKeys.SUB_TRANSACTIONS,
  )
  if (txBody.subTransactions === undefined || subTransactions === undefined) {
    return txBody
  }
  const items = containerItems(bodyCbor, subTransactions.start)
  return {
    ...txBody,
    subTransactions: {
      ...txBody.subTransactions,
      items: txBody.subTransactions.items.map((subTx, i): SubTransaction => {
        const originalCbor = slice(bodyCbor, items[i])
        return {
          ...subTx,
          body: withOriginalDatumCbor(
            subTx.body,
            subTxPartsCbor(originalCbor)[0],
          ),
          originalCbor,
        }
      }),
    },
  }
}
