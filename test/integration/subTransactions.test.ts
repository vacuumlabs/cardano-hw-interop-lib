import {expect} from 'chai'

import {
  err,
  ParseError,
  ParseErrorReason,
  ValidationErrorReason,
} from '../../src/errors'
import {
  decodeSubTx,
  decodeSubTxBody,
  decodeTx,
  decodeTxBody,
  encodeSubTx,
  encodeSubTxAuxiliaryData,
  encodeSubTxBody,
  encodeRequiredTopLevelGuardDatum,
  encodeSubTxWitnessSet,
  encodeTx,
  encodeTxBody,
  transformSubTx,
  transformTx,
  transformTxBody,
  validateSubTx,
  validateTx,
} from '../../src/index'
import {AccountBalanceIntervalType} from '../../src/types'
import {validateTxCommon} from '../../src/txValidators'
import {blake2b256} from '../../src/utils'
import {
  txWithSubTxAuxiliaryDataCbor,
  txWithSubTxCbor,
  txWithSubTxDirectDepositsCbor,
  txWithSubTxId,
  txWithSubTxMintCbor,
  txWithSubTxOnlyDirectDepositsCbor,
  txWithThreeSubTxsCbor,
  unwitnessedSubTx,
  unwitnessedSubTxCbor,
  unwitnessedSubTxId,
  witnessedSubTxCbor,
  subTxWithAccountBalanceIntervalsCbor,
} from './__fixtures__/subTransactions'
import {ValidTransactionBodyTestCases} from './__fixtures__/transactionBodies'

const fromHex = (hex: string) => Buffer.from(hex, 'hex')

// a minimal sub-transaction body: one input and no outputs
const SUB_TX_BODY_INPUTS =
  '0081825820ba638246bd9be05aa46e865320c354efea75cf5796e88b763faaa30c9fbb78de00'
const SUB_TX_BODY_HEX = `a2${SUB_TX_BODY_INPUTS}0180`

describe('Sub-transactions', () => {
  describe('Parse and serialize cardano-cli sub-transactions', () => {
    it('Unwitnessed sub-transaction', () => {
      const subTx = decodeSubTx(fromHex(unwitnessedSubTxCbor))
      expect(subTx).to.deep.equal(unwitnessedSubTx)
      expect(encodeSubTx(subTx).toString('hex')).to.equal(unwitnessedSubTxCbor)
    })

    it('The sub-transaction ID is the hash of the sub-transaction body', () => {
      const subTx = decodeSubTx(fromHex(unwitnessedSubTxCbor))
      expect(blake2b256(encodeSubTxBody(subTx.body)).toString('hex')).to.equal(
        unwitnessedSubTxId,
      )
    })

    it('Witnessed sub-transaction', () => {
      const subTx = decodeSubTx(fromHex(witnessedSubTxCbor))
      expect(subTx.body).to.deep.equal(unwitnessedSubTx.body)
      expect(encodeSubTx(subTx).toString('hex')).to.equal(witnessedSubTxCbor)
    })

    const txCases = [
      {testName: 'Transaction with a sub-transaction', cbor: txWithSubTxCbor},
      {
        testName: 'Transaction with three sub-transactions',
        cbor: txWithThreeSubTxsCbor,
      },
      {
        testName: 'Transaction with a sub-transaction with auxiliary data',
        cbor: txWithSubTxAuxiliaryDataCbor,
      },
      {
        testName: 'Transaction with a sub-transaction with mint',
        cbor: txWithSubTxMintCbor,
      },
      {
        testName: 'Transaction with a sub-transaction with direct deposits',
        cbor: txWithSubTxDirectDepositsCbor,
      },
    ]
    for (const {testName, cbor} of txCases) {
      it(testName, () => {
        const tx = decodeTx(fromHex(cbor))
        expect(encodeTx(tx).toString('hex')).to.equal(cbor)
        // the witness set and the auxiliary data are in the body as they are
        for (const subTx of tx.body.subTransactions?.items ?? []) {
          expect(cbor).to.include(encodeSubTxWitnessSet(subTx).toString('hex'))
          const auxiliaryData = encodeSubTxAuxiliaryData(subTx)
          if (auxiliaryData !== null) {
            expect(cbor).to.include(auxiliaryData.toString('hex'))
          }
        }
      })
    }

    it('Sub-transaction with account balance intervals', () => {
      const cbor = subTxWithAccountBalanceIntervalsCbor
      const subTx = decodeSubTx(fromHex(cbor))
      expect(
        subTx.body.accountBalanceIntervals?.map(({type}) => type),
      ).to.deep.equal([
        AccountBalanceIntervalType.EXACT,
        AccountBalanceIntervalType.LOWER_BOUND,
        AccountBalanceIntervalType.UPPER_BOUND,
        AccountBalanceIntervalType.BOTH_BOUNDS,
      ])
      expect(encodeSubTx(subTx).toString('hex')).to.equal(cbor)
    })

    it('Sub-transactions keep their order and the set tag', () => {
      const tx = decodeTx(fromHex(txWithThreeSubTxsCbor))
      const subTxs = tx.body.subTransactions
      expect(subTxs?.hasTag).to.equal(false)
      expect(
        subTxs?.items.map(({body}) => Number(body.inputs.items[0].index)),
      ).to.deep.equal([5, 6, 4])
      expect(subTxs?.items.every(({body}) => body.inputs.hasTag)).to.equal(true)
    })

    it('Nested sub-transaction is the witnessed sub-transaction', () => {
      const tx = decodeTx(fromHex(txWithSubTxCbor))
      expect(blake2b256(encodeTxBody(tx.body)).toString('hex')).to.equal(
        txWithSubTxId,
      )
      // with its original CBOR, which a transaction body includes as it is
      expect(tx.body.subTransactions?.items).to.deep.equal([
        {
          ...decodeSubTx(fromHex(witnessedSubTxCbor)),
          originalCbor: fromHex(witnessedSubTxCbor),
        },
      ])
      expect(
        encodeSubTxAuxiliaryData(tx.body.subTransactions!.items[0]),
      ).to.equal(null)
    })

    it('Datum of a required top-level guard', () => {
      // Constr 0 [2^32, h'01020304', 2^64 with the tag 2], with an
      // indefinite-length list as cardano-cli encodes it
      const datumHex =
        'd8799f1b00000001000000004401020304c249010000000000000000ff'
      const guardKeyHash =
        'fea6646c67fb467f8a5425e9c752e1e262b0420ba4b638f39514049a'
      const scriptHash =
        '0241f2d196f52a92fbd2183d03b370c30b6960cfdeae364ffabac889'
      const bodyHex = `a3${SUB_TX_BODY_INPUTS}01801818a28200581c${guardKeyHash}${datumHex}8201581c${scriptHash}f6`
      const body = decodeSubTxBody(fromHex(bodyHex))
      const guards = body.requiredTopLevelGuards!
      expect(
        encodeRequiredTopLevelGuardDatum(guards[0])?.toString('hex'),
      ).to.equal(datumHex)
      expect(encodeRequiredTopLevelGuardDatum(guards[1])).to.equal(null)
      expect(encodeSubTxBody(body).toString('hex')).to.equal(bodyHex)
    })

    it('Sub-transaction body', () => {
      const body = decodeSubTxBody(fromHex(SUB_TX_BODY_HEX))
      expect(body.inputs.items).to.have.length(1)
      expect(body).to.not.have.property('fee')
      expect(encodeSubTxBody(body).toString('hex')).to.equal(SUB_TX_BODY_HEX)
    })
  })

  describe('Invalid sub-transactions', () => {
    const invalidSubTxBodies = [
      {
        testName: 'Not a map',
        cbor: '80',
        errMsg: ParseErrorReason.INVALID_SUB_TX_BODY_CBOR,
      },
      {
        testName: 'Fee',
        cbor: `a3${SUB_TX_BODY_INPUTS}018002182a`,
        errMsg: ParseErrorReason.INVALID_SUB_TX_BODY_TOP_LEVEL_ONLY_ITEMS,
      },
      {
        testName: 'Collateral inputs',
        cbor: `a3${SUB_TX_BODY_INPUTS}01800d81825820ba638246bd9be05aa46e865320c354efea75cf5796e88b763faaa30c9fbb78de01`,
        errMsg: ParseErrorReason.INVALID_SUB_TX_BODY_TOP_LEVEL_ONLY_ITEMS,
      },
      {
        testName: 'Total collateral',
        cbor: `a3${SUB_TX_BODY_INPUTS}01801101`,
        errMsg: ParseErrorReason.INVALID_SUB_TX_BODY_TOP_LEVEL_ONLY_ITEMS,
      },
      {
        testName: 'Sub-transactions',
        cbor: `a3${SUB_TX_BODY_INPUTS}0180178183${SUB_TX_BODY_HEX}a0f6`,
        errMsg: ParseErrorReason.INVALID_SUB_TX_BODY_TOP_LEVEL_ONLY_ITEMS,
      },
      {
        testName: 'Starting account balance intervals',
        cbor: `a3${SUB_TX_BODY_INPUTS}0180181ba1581de0d2342b471ccee5fba7a732d571c19d0c9cd5e778bdacd2aebec2776d01`,
        errMsg: ParseErrorReason.INVALID_SUB_TX_BODY_TOP_LEVEL_ONLY_ITEMS,
      },
      {
        testName: 'Update',
        cbor: `a3${SUB_TX_BODY_INPUTS}018006f6`,
        errMsg: ParseErrorReason.INVALID_SUB_TX_BODY_UNKNOWN_ITEMS,
      },
    ]
    for (const {testName, cbor, errMsg} of invalidSubTxBodies) {
      it(`Sub-transaction body: ${testName}`, () => {
        expect(() => decodeSubTxBody(fromHex(cbor))).to.throw(
          ParseError,
          errMsg,
        )
      })
    }

    it('Sub-transaction is not an array of three items', () => {
      expect(() => decodeSubTx(fromHex(`82${SUB_TX_BODY_HEX}a0`))).to.throw(
        ParseError,
        ParseErrorReason.INVALID_SUB_TX_CBOR,
      )
    })

    const TX_BODY_START = `a4${SUB_TX_BODY_INPUTS}018002182a`
    it('Empty sub-transactions', () => {
      expect(() => decodeTxBody(fromHex(`${TX_BODY_START}1780`))).to.throw(
        ParseError,
        ParseErrorReason.INVALID_SUB_TRANSACTIONS,
      )
    })

    it('Duplicate sub-transactions', () => {
      const subTx = `83${SUB_TX_BODY_HEX}a0f6`
      expect(() =>
        decodeTxBody(fromHex(`${TX_BODY_START}1782${subTx}${subTx}`)),
      ).to.throw(ParseError, ParseErrorReason.INVALID_SUB_TRANSACTIONS)
    })

    it('Sub-transaction body with fee in a transaction body', () => {
      const subTx = `83a3${SUB_TX_BODY_INPUTS}018002182aa0f6`
      expect(() =>
        decodeTxBody(fromHex(`${TX_BODY_START}1781${subTx}`)),
      ).to.throw(
        ParseError,
        ParseErrorReason.INVALID_SUB_TX_BODY_TOP_LEVEL_ONLY_ITEMS,
      )
    })
  })

  describe('Validate and transform', () => {
    const TX_ID =
      'ba638246bd9be05aa46e865320c354efea75cf5796e88b763faaa30c9fbb78de'
    const txWithSubTx = (subTxsHex: string) =>
      `83a4${SUB_TX_BODY_INPUTS}018002182a17${subTxsHex}a0f6`

    it('cardano-cli transactions and sub-transactions are valid', () => {
      for (const cbor of [
        txWithSubTxCbor,
        txWithThreeSubTxsCbor,
        txWithSubTxAuxiliaryDataCbor,
        txWithSubTxMintCbor,
        txWithSubTxOnlyDirectDepositsCbor,
      ]) {
        expect(validateTx(fromHex(cbor))).to.deep.equal([])
      }
      for (const cbor of [
        unwitnessedSubTxCbor,
        witnessedSubTxCbor,
        subTxWithAccountBalanceIntervalsCbor,
      ]) {
        expect(validateSubTx(fromHex(cbor))).to.deep.equal([])
      }
    })

    it('Sub-transaction body follows the transaction body rules', () => {
      // sub-transaction body with empty withdrawals
      const cbor = txWithSubTx(`8183a3${SUB_TX_BODY_INPUTS}018005a0a0f6`)
      // the sub-transaction is signed, so the error is not fixable
      expect(validateTx(fromHex(cbor))).to.deep.equal([
        {
          ...err(
            ValidationErrorReason.OPTIONAL_EMPTY_LISTS_AND_MAPS_MUST_NOT_BE_INCLUDED,
            'transaction_body.sub_transactions[0].body.withdrawals',
          ),
          fixable: false,
        },
      ])
      // and the transformation does not change the sub-transaction
      const tx = decodeTx(fromHex(cbor))
      const transformed = transformTxBody(tx.body, tx.auxiliaryData)
      expect(encodeTx({...tx, body: transformed}).toString('hex')).to.equal(
        cbor,
      )
    })

    it('Set tags are consistent in each body separately', () => {
      // tags in the sub-transaction inputs, not in its reference inputs
      const subTxBody = `a300d9010281825820${TX_ID}0001801281825820${TX_ID}01`
      const cbor = txWithSubTx(`8183${subTxBody}a0f6`)
      expect(validateTx(fromHex(cbor))).to.deep.equal([
        {
          ...err(
            ValidationErrorReason.TX_INCONSISTENT_SET_TAGS,
            'transaction_body.sub_transactions[0].body',
          ),
          fixable: false,
        },
      ])
      const tx = decodeTx(fromHex(cbor))
      const transformed = transformTxBody(tx.body, tx.auxiliaryData)
      expect(encodeTx({...tx, body: transformed}).toString('hex')).to.equal(
        cbor,
      )
    })

    it('Sub-transaction body must be canonical', () => {
      // outputs of the sub-transaction body as an indefinite-length array
      const cbor = txWithSubTx(`8183a2${SUB_TX_BODY_INPUTS}019fffa0f6`)
      expect(validateTx(fromHex(cbor))).to.deep.equal([
        err(
          ValidationErrorReason.SUB_TRANSACTION_BODY_CBOR_IS_NOT_CANONICAL,
          'transaction_body.sub_transactions[0].body',
        ),
      ])
    })

    it('Datum of a required top-level guard is kept as it is', () => {
      // plutus data with an indefinite-length list, as cardano-cli encodes it
      const guardHex = `1818a18200581c${'fe'.repeat(28)}d8799f01ff`
      const subTxBody = `a3${SUB_TX_BODY_INPUTS}0180${guardHex}`
      expect(validateSubTx(fromHex(`83${subTxBody}a0f6`))).to.deep.equal([])
      const cbor = txWithSubTx(`8183${subTxBody}a0f6`)
      expect(validateTx(fromHex(cbor))).to.deep.equal([])
      expect(
        encodeTx(transformTx(decodeTx(fromHex(cbor)))).toString('hex'),
      ).to.equal(cbor)
    })

    it('Sub-transaction witness set is kept as it is', () => {
      // plutus data with an indefinite-length list, as cardano-cli encodes it
      const witnessSetHex = 'a104d9010281d8799f01ff'
      const cbor = txWithSubTx(`8183${SUB_TX_BODY_HEX}${witnessSetHex}f6`)
      expect(validateTx(fromHex(cbor))).to.deep.equal([])
      const tx = decodeTx(fromHex(cbor))
      expect(encodeTx(transformTx(tx)).toString('hex')).to.equal(cbor)
      expect(
        encodeSubTxWitnessSet(tx.body.subTransactions!.items[0]).toString(
          'hex',
        ),
      ).to.equal(witnessSetHex)
    })

    it('Non-canonical transaction with canonical sub-transactions', () => {
      // outputs of the transaction as an indefinite-length array
      const cbor = `83a4${SUB_TX_BODY_INPUTS}019fff02182a178183${SUB_TX_BODY_HEX}a0f6a0f6`
      expect(validateTx(fromHex(cbor))).to.deep.equal([
        err(ValidationErrorReason.CBOR_IS_NOT_CANONICAL, 'transaction'),
      ])
      expect(
        encodeTx(transformTx(decodeTx(fromHex(cbor)))).toString('hex'),
      ).to.equal(txWithSubTx(`8183${SUB_TX_BODY_HEX}a0f6`))
    })

    it('Sub-transactions must not have the set tag', () => {
      const cbor = txWithSubTx(`d901028183${SUB_TX_BODY_HEX}a0f6`)
      expect(validateTx(fromHex(cbor))).to.deep.equal([
        err(
          ValidationErrorReason.SUB_TRANSACTIONS_MUST_NOT_HAVE_SET_TAG,
          'transaction_body.sub_transactions',
        ),
      ])
      const tx = decodeTx(fromHex(cbor))
      expect(encodeTx(transformTx(tx)).toString('hex')).to.equal(
        txWithSubTx(`8183${SUB_TX_BODY_HEX}a0f6`),
      )
    })

    const poolRegistrationCase = ValidTransactionBodyTestCases.find(
      ({testName}) => testName === 'Tx body with certificates',
    )!
    const {subTransactions} = decodeTx(fromHex(txWithSubTxCbor)).body
    const {directDeposits} = decodeTx(fromHex(txWithSubTxDirectDepositsCbor))
      .body.subTransactions!.items[0].body
    const {accountBalanceIntervals} = decodeSubTx(
      fromHex(subTxWithAccountBalanceIntervalsCbor),
    ).body
    const poolRegistrationCases = [
      {
        testName: 'sub-transactions',
        fields: {subTransactions},
        reason:
          ValidationErrorReason.POOL_REGISTRATION_CERTIFICATE_WITH_SUB_TRANSACTIONS,
        position: 'transaction_body.sub_transactions',
      },
      {
        testName: 'direct deposits',
        fields: {directDeposits},
        reason:
          ValidationErrorReason.POOL_REGISTRATION_CERTIFICATE_WITH_DIRECT_DEPOSITS,
        position: 'transaction_body.direct_deposits',
      },
      {
        testName: 'account balance intervals',
        fields: {accountBalanceIntervals},
        reason:
          ValidationErrorReason.POOL_REGISTRATION_CERTIFICATE_WITH_ACCOUNT_BALANCE_INTERVALS,
        position: 'transaction_body.account_balance_intervals',
      },
      {
        testName: 'starting account balance intervals',
        fields: {startingAccountBalanceIntervals: accountBalanceIntervals},
        reason:
          ValidationErrorReason.POOL_REGISTRATION_CERTIFICATE_WITH_STARTING_ACCOUNT_BALANCE_INTERVALS,
        position: 'transaction_body.starting_account_balance_intervals',
      },
    ]
    for (const {testName, fields, reason, position} of poolRegistrationCases) {
      it(`Pool registration with ${testName}`, () => {
        const cbor = fromHex(poolRegistrationCase.cbor)
        const errors = validateTxCommon(cbor, cbor, {
          ...poolRegistrationCase.txBody,
          ...fields,
        })
        expect(errors).to.deep.include(err(reason, position))
      })
    }

    it('Sub-transaction alone', () => {
      const cbor = `83a3${SUB_TX_BODY_INPUTS}018005a0a0f6`
      expect(validateSubTx(fromHex(cbor))).to.deep.equal([
        err(
          ValidationErrorReason.OPTIONAL_EMPTY_LISTS_AND_MAPS_MUST_NOT_BE_INCLUDED,
          'transaction_body.withdrawals',
        ),
      ])
      const transformed = transformSubTx(decodeSubTx(fromHex(cbor)))
      expect(encodeSubTx(transformed).toString('hex')).to.equal(
        `83${SUB_TX_BODY_HEX}a0f6`,
      )
    })

    it('Only a sub-transaction alone needs the cost models', () => {
      const subTxBody = `a3${SUB_TX_BODY_INPUTS}01800b5820${TX_ID}`
      // a sub-transaction in a transaction keeps its script data hash
      const cbor = txWithSubTx(`8183${subTxBody}a0f6`)
      expect(
        encodeTx(transformTx(decodeTx(fromHex(cbor)))).toString('hex'),
      ).to.equal(cbor)
      expect(() =>
        transformSubTx(decodeSubTx(fromHex(`83${subTxBody}a0f6`))),
      ).to.throw(
        ParseError,
        ParseErrorReason.MISSING_COST_MODELS_FOR_SCRIPT_DATA_HASH,
      )
    })
  })
})
