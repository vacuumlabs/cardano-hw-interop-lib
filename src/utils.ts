import blake2b from 'blake2b'
import cbor, {Tagged} from 'cbor'

import type {FixLenBuffer, RewardAccount} from './types'
import {CredentialType} from './types'

export function assert(cond: boolean, errMsg: string): asserts cond {
  const msg = errMsg ? `: ${errMsg}` : ''
  if (!cond) throw new Error(`Assertion failed${msg}`)
}

export function unreachable(_val: never): never {
  assert(false, 'Unreachable code hit')
}

export enum CborTag {
  ENCODED_CBOR = 24,

  // called unit interval in the CDDL, but means a fraction from [0, 1]
  UNIT_INTERVAL = 30,

  // used for arrays interpreted as sets
  SET = 258,
}

export const decodeCbor = (buffer: Buffer) =>
  cbor.decode(buffer, {
    preventDuplicateKeys: true,
    tags: {
      // we want to parse CDDL sets on our own
      [CborTag.SET]: (x) => new Tagged(CborTag.SET, x),
    },
  })

export const encodeToCbor = (x: unknown) => cbor.encodeOne(x, {canonical: true})

// CBOR bytes that are encoded as they are
export class RawCbor {
  public constructor(public readonly bytes: Buffer) {}

  public encodeCBOR(encoder: cbor.Encoder): boolean {
    return encoder.push(this.bytes)
  }
}

export const bind =
  <A, R, T extends unknown[]>(
    fn: (x: A, ...args: T) => R,
    ...args: T
  ): ((x: A) => R) =>
  (x: A) =>
    fn(x, ...args)

export const undefinedOnlyAtTheEnd = (xs: unknown[]): boolean => {
  const firstUndefined = xs.indexOf(undefined)
  if (firstUndefined === -1) {
    return true
  }
  return xs.slice(firstUndefined).every((x) => x === undefined)
}

/**
 * Creates a map from the input `entries`.
 * If a value is `undefined`, the key-value pair is omitted entirely.
 */
export const filteredMap = <K, V>(entries: [K, V | undefined][]): Map<K, V> =>
  new Map<K, V>(entries.filter(([_, value]) => value !== undefined) as [K, V][])

export const getRewardAccountStakeCredentialType = (
  rewardAccount: RewardAccount,
) => {
  // eslint-disable-next-line no-bitwise
  switch ((rewardAccount[0] >> 4) & 1) {
    case 0:
      return CredentialType.KEY_HASH
    case 1:
      return CredentialType.SCRIPT_HASH
    default:
      throw Error('Invalid reward account type')
  }
}

export enum BabbageTransactionOutputKeys {
  ADDRESS = 0,
  AMOUNT = 1,
  DATUM = 2,
  REFERENCE_SCRIPT = 3,
}

export enum TransactionBodyKeys {
  INPUTS = 0,
  OUTPUTS = 1,
  FEE = 2,
  TTL = 3,
  CERTIFICATES = 4,
  WITHDRAWALS = 5,
  UPDATE = 6,
  AUXILIARY_DATA_HASH = 7,
  VALIDITY_INTERVAL_START = 8,
  MINT = 9,
  SCRIPT_DATA_HASH = 11,
  COLLATERAL_INPUTS = 13,
  REQUIRED_SIGNERS = 14,
  NETWORK_ID = 15,
  COLLATERAL_RETURN_OUTPUT = 16,
  TOTAL_COLLATERAL = 17,
  REFERENCE_INPUTS = 18,
  VOTING_PROCEDURES = 19,
  PROPOSAL_PROCEDURES = 20,
  TREASURY = 21,
  DONATION = 22,
  SUB_TRANSACTIONS = 23,
  REQUIRED_TOP_LEVEL_GUARDS = 24,
  DIRECT_DEPOSITS = 25,
  ACCOUNT_BALANCE_INTERVALS = 26,
  STARTING_ACCOUNT_BALANCE_INTERVALS = 27,
}

// The transaction body keys that a sub-transaction body must not have (CIP-118)
export const TOP_LEVEL_ONLY_TRANSACTION_BODY_KEYS: number[] = [
  TransactionBodyKeys.FEE,
  TransactionBodyKeys.COLLATERAL_INPUTS,
  TransactionBodyKeys.COLLATERAL_RETURN_OUTPUT,
  TransactionBodyKeys.TOTAL_COLLATERAL,
  TransactionBodyKeys.SUB_TRANSACTIONS,
  TransactionBodyKeys.STARTING_ACCOUNT_BALANCE_INTERVALS,
]

// The sub-transaction body keys that a transaction body must not have
export const SUB_TRANSACTION_ONLY_BODY_KEYS: number[] = [
  TransactionBodyKeys.REQUIRED_TOP_LEVEL_GUARDS,
]

// The update (key 6) was removed in Conway, so a sub-transaction body has no update either
export const SUB_TRANSACTION_BODY_KEYS: number[] = Object.values(
  TransactionBodyKeys,
).filter(
  (key): key is number =>
    typeof key === 'number' &&
    key !== TransactionBodyKeys.UPDATE &&
    !TOP_LEVEL_ONLY_TRANSACTION_BODY_KEYS.includes(key),
)

export const blake2b256 = (data: unknown): FixLenBuffer<32> =>
  Buffer.from(blake2b(32).update(data).digest()) as FixLenBuffer<32>
