import {ParseErrorReason} from '../../src/errors'
import {parseRequiredTopLevelGuards} from '../../src/txParsers'
import type {RequiredTopLevelGuard} from '../../src/types'
import {CredentialType} from '../../src/types'
import type {InvalidParseTestCase, ValidParseTestCase} from '../test_utils'
import {registerTests, toFixLenBuffer} from '../test_utils'

const keyHash = toFixLenBuffer(
  'fea6646c67fb467f8a5425e9c752e1e262b0420ba4b638f39514049a',
  28,
)
const scriptHash = toFixLenBuffer(
  '0241f2d196f52a92fbd2183d03b370c30b6960cfdeae364ffabac889',
  28,
)

const ValidRequiredTopLevelGuardsTestCases: ValidParseTestCase<
  RequiredTopLevelGuard[]
>[] = [
  {
    testName: 'Key hash guard without datum',
    cbor: 'a18200581cfea6646c67fb467f8a5425e9c752e1e262b0420ba4b638f39514049af6',
    parsed: [
      {credential: {type: CredentialType.KEY_HASH, keyHash}, datum: null},
    ],
  },
  {
    testName: 'Key hash guard without datum and script hash guard with datum',
    cbor: 'a28200581cfea6646c67fb467f8a5425e9c752e1e262b0420ba4b638f39514049af68201581c0241f2d196f52a92fbd2183d03b370c30b6960cfdeae364ffabac889182a',
    parsed: [
      {credential: {type: CredentialType.KEY_HASH, keyHash}, datum: null},
      {credential: {type: CredentialType.SCRIPT_HASH, scriptHash}, datum: 42},
    ],
  },
]

const InvalidRequiredTopLevelGuardsTestCases: InvalidParseTestCase[] = [
  {
    testName: 'Not a map',
    cbor: '818200581cfea6646c67fb467f8a5425e9c752e1e262b0420ba4b638f39514049a',
    errMsg: ParseErrorReason.INVALID_REQUIRED_TOP_LEVEL_GUARDS,
  },
  {
    testName: 'Empty map',
    cbor: 'a0',
    errMsg: ParseErrorReason.INVALID_REQUIRED_TOP_LEVEL_GUARDS,
  },
  {
    testName: 'Invalid credential type',
    cbor: 'a18202581cfea6646c67fb467f8a5425e9c752e1e262b0420ba4b638f39514049af6',
    errMsg: ParseErrorReason.INVALID_CREDENTIAL_TYPE,
  },
  {
    testName: 'Key hash instead of a credential',
    cbor: 'a1581cfea6646c67fb467f8a5425e9c752e1e262b0420ba4b638f39514049af6',
    errMsg: ParseErrorReason.INVALID_CREDENTIAL,
  },
  {
    testName: 'Duplicate credential',
    cbor: 'a28200581cfea6646c67fb467f8a5425e9c752e1e262b0420ba4b638f39514049af68200581cfea6646c67fb467f8a5425e9c752e1e262b0420ba4b638f39514049a182a',
    errMsg: ParseErrorReason.INVALID_REQUIRED_TOP_LEVEL_GUARDS,
  },
]

registerTests(
  'Parse required top-level guards',
  parseRequiredTopLevelGuards,
  ValidRequiredTopLevelGuardsTestCases,
  InvalidRequiredTopLevelGuardsTestCases,
)
