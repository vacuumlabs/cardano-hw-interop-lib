import {ParseErrorReason} from '../../src/errors'
import {parseDirectDeposits, parseWithdrawals} from '../../src/txParsers'
import type {DirectDeposit, Withdrawal} from '../../src/types'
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
