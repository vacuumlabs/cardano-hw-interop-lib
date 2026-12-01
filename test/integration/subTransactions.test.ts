import {expect} from 'chai'

import {ParseError, ParseErrorReason} from '../../src/errors'
import {
  decodeSubTx,
  decodeSubTxBody,
  decodeTx,
  decodeTxBody,
  encodeSubTx,
  encodeSubTxAuxiliaryData,
  encodeSubTxBody,
  encodeSubTxWitnessSet,
  encodeTx,
  encodeTxBody,
} from '../../src/index'
import {blake2b256} from '../../src/utils'
import {
  txWithSubTxAuxiliaryDataCbor,
  txWithSubTxCbor,
  txWithSubTxDirectDepositsCbor,
  txWithSubTxId,
  txWithSubTxMintCbor,
  txWithThreeSubTxsCbor,
  unwitnessedSubTx,
  unwitnessedSubTxCbor,
  unwitnessedSubTxId,
  witnessedSubTxCbor,
} from './__fixtures__/subTransactions'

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
        testName: 'Update',
        cbor: `a3${SUB_TX_BODY_INPUTS}018006f6`,
        errMsg: ParseErrorReason.INVALID_SUB_TX_BODY_UNKNOWN_ITEMS,
      },
      {
        testName: 'Direct deposits (not supported yet)',
        cbor: `a3${SUB_TX_BODY_INPUTS}01801819a1581de0d2342b471ccee5fba7a732d571c19d0c9cd5e778bdacd2aebec2776d01`,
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

    it('cardano-cli sub-transaction with direct deposits', () => {
      expect(() => decodeTx(fromHex(txWithSubTxDirectDepositsCbor))).to.throw(
        ParseError,
        ParseErrorReason.INVALID_SUB_TX_BODY_UNKNOWN_ITEMS,
      )
    })
  })
})
