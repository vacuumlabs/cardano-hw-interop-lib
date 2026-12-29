import {ParseErrorReason} from '../../src/errors'
import {createParser} from '../../src/parsers'
import {
  parseAccountBalanceIntervals,
  parseDirectDeposits,
  parseWithdrawals,
} from '../../src/txParsers'
import type {
  AccountBalanceInterval,
  DirectDeposit,
  Withdrawal,
} from '../../src/types'
import {AccountBalanceIntervalType} from '../../src/types'
import type {InvalidParseTestCase, ValidParseTestCase} from '../test_utils'
import {registerTests, rewardAccount, toUint} from '../test_utils'

const ValidWithdrawalsTestCases: ValidParseTestCase<Withdrawal[]>[] = [
  {
    testName: 'One withdrawal',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d187b',
    parsed: [
      {
        rewardAccount: rewardAccount(
          'stake1uykqf807mz7yrm00h0yrtjs2www2e9s4272sych0fz7078gjzd4uw',
        ),
        amount: toUint(123),
      },
    ],
  },
  {
    testName: 'Two withdrawals',
    cbor: 'a2581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d00581de1d7d8a321633b3d1ab1651eeb258ad898ebcef1d348b54148f18e15da1bffffffffffffffff',
    parsed: [
      {
        rewardAccount: rewardAccount(
          'stake1uykqf807mz7yrm00h0yrtjs2www2e9s4272sych0fz7078gjzd4uw',
        ),
        amount: toUint(0),
      },
      {
        rewardAccount: rewardAccount(
          'stake1u8ta3gepvvan6x43v50wkfv2mzvwhnh36dyt2s2g7x8ptks528lzm',
        ),
        amount: toUint('18446744073709551615'),
      },
    ],
  },
]

const InvalidWithdrawalsTestCases: InvalidParseTestCase[] = [
  {
    testName: 'Not a map',
    cbor: '83016161f6',
    errMsg: ParseErrorReason.INVALID_WITHDRAWALS,
  },
  {
    testName: 'Invalid reward account as map key',
    cbor: 'a2581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d000102',
    errMsg: ParseErrorReason.INVALID_REWARD_ACCOUNT,
  },
  {
    testName: 'Invalid withdrawal amount as map value',
    cbor: 'a2581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d00581de1d7d8a321633b3d1ab1651eeb258ad898ebcef1d348b54148f18e15da6161',
    errMsg: ParseErrorReason.INVALID_WITHDRAWAL_AMOUNT,
  },
]

registerTests(
  'Parse withdrawals',
  parseWithdrawals,
  ValidWithdrawalsTestCases,
  InvalidWithdrawalsTestCases,
)

// a direct deposit has the same format as a withdrawal
const ValidDirectDepositsTestCases: ValidParseTestCase<DirectDeposit[]>[] =
  ValidWithdrawalsTestCases

const InvalidDirectDepositsTestCases: InvalidParseTestCase[] = [
  {
    testName: 'Not a map',
    cbor: '83016161f6',
    errMsg: ParseErrorReason.INVALID_DIRECT_DEPOSITS,
  },
  {
    testName: 'Empty map',
    cbor: 'a0',
    errMsg: ParseErrorReason.INVALID_DIRECT_DEPOSITS,
  },
  {
    testName: 'Invalid reward account as map key',
    cbor: 'a10102',
    errMsg: ParseErrorReason.INVALID_REWARD_ACCOUNT,
  },
  {
    testName: 'Invalid amount as map value',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d20',
    errMsg: ParseErrorReason.INVALID_DIRECT_DEPOSIT_AMOUNT,
  },
  {
    testName: 'Duplicate reward account',
    cbor: 'a2581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d00581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d01',
    errMsg: ParseErrorReason.INVALID_DIRECT_DEPOSITS,
  },
]

registerTests(
  'Parse direct deposits',
  parseDirectDeposits,
  ValidDirectDepositsTestCases,
  InvalidDirectDepositsTestCases,
)

const ValidAccountBalanceIntervalsTestCases: ValidParseTestCase<
  AccountBalanceInterval[]
>[] = [
  {
    testName: 'Exact balance',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d05',
    parsed: [
      {
        rewardAccount: rewardAccount(
          'stake1uykqf807mz7yrm00h0yrtjs2www2e9s4272sych0fz7078gjzd4uw',
        ),
        type: AccountBalanceIntervalType.EXACT,
        balance: toUint(5),
      },
    ],
  },
  {
    testName: 'Exact balance of zero',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d00',
    parsed: [
      {
        rewardAccount: rewardAccount(
          'stake1uykqf807mz7yrm00h0yrtjs2www2e9s4272sych0fz7078gjzd4uw',
        ),
        type: AccountBalanceIntervalType.EXACT,
        balance: toUint(0),
      },
    ],
  },
  {
    testName: 'Lower bound',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d8205f6',
    parsed: [
      {
        rewardAccount: rewardAccount(
          'stake1uykqf807mz7yrm00h0yrtjs2www2e9s4272sych0fz7078gjzd4uw',
        ),
        type: AccountBalanceIntervalType.LOWER_BOUND,
        lowerBound: toUint(5),
      },
    ],
  },
  {
    testName: 'Lower bound of zero',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d8200f6',
    parsed: [
      {
        rewardAccount: rewardAccount(
          'stake1uykqf807mz7yrm00h0yrtjs2www2e9s4272sych0fz7078gjzd4uw',
        ),
        type: AccountBalanceIntervalType.LOWER_BOUND,
        lowerBound: toUint(0),
      },
    ],
  },
  {
    testName: 'Upper bound',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d82f606',
    parsed: [
      {
        rewardAccount: rewardAccount(
          'stake1uykqf807mz7yrm00h0yrtjs2www2e9s4272sych0fz7078gjzd4uw',
        ),
        type: AccountBalanceIntervalType.UPPER_BOUND,
        upperBound: toUint(6),
      },
    ],
  },
  {
    testName: 'Both bounds',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d820506',
    parsed: [
      {
        rewardAccount: rewardAccount(
          'stake1uykqf807mz7yrm00h0yrtjs2www2e9s4272sych0fz7078gjzd4uw',
        ),
        type: AccountBalanceIntervalType.BOTH_BOUNDS,
        lowerBound: toUint(5),
        upperBound: toUint(6),
      },
    ],
  },
]

const InvalidAccountBalanceIntervalsTestCases: InvalidParseTestCase[] = [
  {
    testName: 'Not a map',
    cbor: '83016161f6',
    errMsg: ParseErrorReason.INVALID_ACCOUNT_BALANCE_INTERVALS,
  },
  {
    testName: 'Empty map',
    cbor: 'a0',
    errMsg: ParseErrorReason.INVALID_ACCOUNT_BALANCE_INTERVALS,
  },
  {
    testName: 'Interval without bounds',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d82f6f6',
    errMsg: ParseErrorReason.INVALID_ACCOUNT_BALANCE_INTERVAL,
  },
  {
    testName: 'Interval of nil',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1df6',
    errMsg: ParseErrorReason.INVALID_ACCOUNT_BALANCE_INTERVAL,
  },
  {
    testName: 'Interval with one item',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d8105',
    errMsg: ParseErrorReason.INVALID_ACCOUNT_BALANCE_INTERVAL,
  },
  {
    testName: 'Interval with three items',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d83050607',
    errMsg: ParseErrorReason.INVALID_ACCOUNT_BALANCE_INTERVAL,
  },
  {
    testName: 'Negative bound',
    cbor: 'a1581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d822006',
    errMsg: ParseErrorReason.INVALID_ACCOUNT_BALANCE_INTERVAL,
  },
  {
    testName: 'Duplicate reward account',
    cbor: 'a2581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d05581de12c049dfed8bc41edefbbc835ca0a739cac961557950262ef48bcff1d06',
    errMsg: ParseErrorReason.INVALID_ACCOUNT_BALANCE_INTERVALS,
  },
]

registerTests(
  'Parse account balance intervals',
  createParser(
    parseAccountBalanceIntervals,
    ParseErrorReason.INVALID_ACCOUNT_BALANCE_INTERVALS,
  ),
  ValidAccountBalanceIntervalsTestCases,
  InvalidAccountBalanceIntervalsTestCases,
)
