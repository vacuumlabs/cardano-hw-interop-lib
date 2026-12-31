export enum ParseErrorReason {
  INVALID_COIN = 'Invalid coin',

  INVALID_TRANSACTION_ID = 'Invalid transaction id',
  INVALID_TX_INPUT_INDEX = 'Invalid transaction input index',
  INVALID_TX_INPUT = 'Invalid transaction input',
  INVALID_TX_INPUTS = 'Invalid transaction inputs',

  INVALID_POLICY_ID = 'Invalid policy id',
  INVALID_ASSET_NAME = 'Invalid asset name',
  INVALID_MULTIASSET = 'Invalid multiasset map',
  INVALID_OUTPUT_ADDRESS = 'Invalid output address',
  INVALID_OUTPUT_AMOUNT = 'Invalid output amount',
  INVALID_OUTPUT_MULTIASSET = 'Invalid output multiasset',
  INVALID_OUTPUT_DATUM_TYPE = 'Invalid output datum type',
  INVALID_OUTPUT_DATUM_HASH = 'Invalid output datum hash',
  INVALID_OUTPUT_DATUM_INLINE = 'Invalid output inline datum',
  INVALID_OUTPUT_DATUM = 'Invalid output datum',
  INVALID_OUTPUT_REFERENCE_SCRIPT = 'Invalid output reference script',
  INVALID_TX_OUTPUT = 'Invalid transaction output',
  INVALID_TX_OUTPUTS = 'Invalid transaction outputs',

  INVALID_FEE = 'Invalid transaction fee',

  INVALID_TTL = 'Invalid transaction ttl',

  INVALID_CERTIFICATE_TYPE = 'Invalid certificate type',
  INVALID_CERTIFICATE = 'Invalid certificate',
  INVALID_CREDENTIAL_TYPE = 'Invalid credential type',
  INVALID_CREDENTIAL_KEY_HASH = 'Invalid credential key hash',
  INVALID_CREDENTIAL_SCRIPT_HASH = 'Invalid credential script hash',
  INVALID_CREDENTIAL = 'Invalid credential',
  INVALID_POOL_KEY_HASH = 'Invalid pool key hash',
  INVALID_VRF_KEY_HASH = 'Invalid vrf key hash',
  INVALID_POOL_PARAMS = 'Invalid pool params',
  INVALID_UNIT_INTERVAL = 'Invalid unit interval',
  INVALID_UNIT_INTERVAL_START = 'Invalid unit interval start',
  INVALID_UNIT_INTERVAL_END = 'Invalid unit interval end',
  INVALID_POOL_OWNER = 'Invalid pool owner',
  INVALID_POOL_OWNERS = 'Invalid pool owners',
  INVALID_RELAY_TYPE = 'Invalid relay type',
  INVALID_RELAY_PORT = 'Invalid relay port',
  INVALID_RELAY_IPV4 = 'Invalid relay IPv4',
  INVALID_RELAY_IPV6 = 'Invalid relay IPv6',
  INVALID_RELAY_DNS_NAME = 'Invalid relay DNS name',
  INVALID_RELAY = 'Invalid relay',
  INVALID_RELAYS = 'Invalid relays',
  INVALID_POOL_METADATA_URL = 'Invalid pool metadata URL',
  INVALID_POOL_METADATA_METADATA_HASH = 'Invalid pool metadata metadata hash',
  INVALID_POOL_METADATA = 'Invalid pool metadata',
  INVALID_EPOCH = 'Invalid epoch',
  INVALID_DREP_TYPE = 'Invalid DRep type',
  INVALID_DREP = 'Invalid DRep',
  INVALID_ANCHOR = 'Invalid anchor',
  INVALID_ANCHOR_URL = 'Invalid anchor URL',
  INVALID_ANCHOR_DATA_HASH = 'Invalid anchor data hash',
  INVALID_CERTIFICATES = 'Invalid transaction certificates',

  INVALID_WITHDRAWAL_AMOUNT = 'Invalid withdrawal amount',
  INVALID_REWARD_ACCOUNT = 'Invalid reward account',
  INVALID_WITHDRAWALS = 'Invalid transaction withdrawals',

  INVALID_AUXILIARY_DATA_HASH = 'Invalid transaction auxiliary data hash',

  INVALID_VALIDITY_INTERVAL_START = 'Invalid transaction validity interval start',

  INVALID_MINT_AMOUNT = 'Invalid mint amount',
  INVALID_MINT = 'Invalid transaction mint',

  INVALID_SCRIPT_DATA_HASH = 'Invalid transaction script data hash',
  INVALID_COST_MODEL_LANGUAGE_NAME = 'Invalid cost model language name',
  DUPLICATE_COST_MODEL_LANGUAGE = 'Duplicate cost model language',
  INVALID_USED_COST_MODEL_LANGUAGES_EMPTY = 'Invalid used cost model languages --- empty list',
  INVALID_USED_COST_MODEL_LANGUAGES = 'Invalid used cost model languages',
  CANNOT_INFER_PLUTUS_LANGUAGE_VERSIONS = 'Could not infer Plutus language versions',
  MISSING_COST_MODEL_FOR_REQUIRED_LANGUAGE = 'Missing cost model for required Plutus language',
  MISSING_COST_MODELS_FOR_SCRIPT_DATA_HASH = 'Missing cost models for script data hash recomputation',

  INVALID_COLLATERAL_INPUT_INDEX = 'Invalid transaction collateral input index',
  INVALID_COLLATERAL_INPUT = 'Invalid transaction collateral input',
  INVALID_COLLATERAL_INPUTS = 'Invalid transaction collateral inputs',

  INVALID_REQUIRED_SIGNERS = 'Invalid transaction required signers',

  INVALID_NETWORK_ID = 'Invalid transaction network id',

  INVALID_TOTAL_COLLATERAL = 'Invalid transaction total collateral',

  INVALID_REFERENCE_INPUT_INDEX = 'Invalid transaction reference input index',
  INVALID_REFERENCE_INPUT = 'Invalid transaction reference input',
  INVALID_REFERENCE_INPUTS = 'Invalid transaction reference inputs',

  INVALID_VOTING_PROCEDURES = 'Invalid transaction voting procedures',
  INVALID_VOTING_PROCEDURES_EMPTY_MAP = 'Invalid transaction voting procedures --- an empty map included',
  INVALID_VOTER = 'Invalid voter',
  INVALID_GOV_ACTION_ID = 'Invalid governance action id',
  INVALID_VOTE_OPTION = 'Invalid vote',
  INVALID_VOTING_PROCEDURE = 'Invalid voting procedure',

  INVALID_PROPOSAL_PROCEDURES = 'Invalid proposal procedures',
  INVALID_PROPOSAL_PROCEDURE = 'Invalid proposal procedure',

  INVALID_TREASURY = 'Invalid treasury',

  INVALID_DONATION = 'Invalid donation',

  INVALID_SUB_TRANSACTIONS = 'Invalid sub-transactions',
  INVALID_SUB_TX_CBOR = 'Invalid sub-transaction CBOR',
  INVALID_SUB_TX_BODY_CBOR = 'Invalid sub-transaction body CBOR',
  INVALID_SUB_TX_BODY_UNKNOWN_ITEMS = 'Sub-transaction body contains unknown items',
  INVALID_SUB_TX_BODY_TOP_LEVEL_ONLY_ITEMS = 'Sub-transaction body contains items allowed only in a top-level transaction body (fee, collateral inputs, collateral return output, total collateral, sub-transactions or starting account balance intervals)',

  INVALID_REQUIRED_TOP_LEVEL_GUARDS = 'Invalid required top-level guards',

  INVALID_DIRECT_DEPOSIT_AMOUNT = 'Invalid direct deposit amount',
  INVALID_DIRECT_DEPOSITS = 'Invalid direct deposits',

  INVALID_ACCOUNT_BALANCE_INTERVAL = 'Invalid account balance interval',
  INVALID_ACCOUNT_BALANCE_INTERVALS = 'Invalid account balance intervals',
  INVALID_STARTING_ACCOUNT_BALANCE_INTERVALS = 'Invalid starting account balance intervals',

  INVALID_TX_CBOR = 'Invalid transaction CBOR',
  INVALID_TX_BODY_CBOR = 'Invalid transaction body CBOR',
  INVALID_TX_BODY_UNKNOWN_ITEMS = 'Transaction body contains unknown items',
  INVALID_TX_BODY_SUB_TX_ONLY_ITEMS = 'Transaction body contains items allowed only in a sub-transaction body (required top-level guards)',
}

export class ParseError extends Error {
  public constructor(reason: ParseErrorReason) {
    super(reason)
    this.name = 'ParseError'
  }
}
