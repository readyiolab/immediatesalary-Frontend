/**
 * Plain-English labels for fraud / duplicate-identity UI (credit managers).
 * Maps backend codes only — does not change scoring.
 */

const BAND = {
  LOW: {
    title: 'Low risk',
    meaning: 'No strong duplicate or fraud signals. You can continue carefully.',
  },
  MEDIUM: {
    title: 'Caution — needs review',
    meaning: 'Something needs a closer look before you approve.',
  },
  HIGH: {
    title: 'High risk — hold for review',
    meaning: 'Strong warning signals. Do not approve until this is reviewed.',
  },
  CONFIRMED: {
    title: 'Confirmed fraud risk',
    meaning: 'This case is treated as fraud risk until cleared by a manager.',
  },
};

const DECISION = {
  CONTINUE: 'Can continue',
  STEP_UP: 'Extra checks recommended before approve',
  HOLD: 'Do not proceed until reviewed',
  BLOCK: 'Block this case',
};

const VERIFICATION_STATUS = {
  pending: 'Waiting for your decision',
  cleared: 'Cleared by staff',
  confirmed: 'Marked as fraud',
};

const REVIEW_DISPOSITION = {
  confirmed_fraud: 'Marked as fraud',
  suspected_fraud: 'Marked as suspicious',
  false_positive: 'Marked as wrong alert',
  verified_legitimate: 'Marked as genuine customer',
  further_investigation: 'Marked for more checks',
};

/** Reason codes from assessments (Flags) */
const REASON = {
  BLACKLIST_HIT: 'Customer matches the blacklist',
  PAN_LINKAGE: 'Same PAN found on another customer',
  PAN_LINKAGE_ACTIVE_LOAN: 'Same PAN found on another customer with an open or disbursed loan',
  BANK_LINKAGE: 'Same bank account used by another customer',
  BANK_LINKAGE_ACTIVE_LOAN: 'Same bank account on another customer with an open or disbursed loan',
  BANK_LINKAGE_IDENTITY_DRIFT: 'Same bank account, but name / PAN / mobile looks different',
  MOBILE_LINKAGE: 'Same mobile number found on another customer',
  EMAIL_LINKAGE: 'Same email found on another customer',
  AADHAAR_LINKAGE: 'Same Aadhaar found on another customer',
  UAN_LINKAGE: 'Same UAN found on another customer',
  REFERENCE_MOBILE_LINKAGE: 'A reference mobile matches another customer',
  MULTI_PAN_BUREAU: 'Credit report shows more than one PAN',
  DOB_MISMATCH: 'Date of birth does not match Aadhaar / bureau records',
  MULTI_PHONE_BUREAU: 'Credit report lists many different mobile numbers',
  MULTI_EMAIL_BUREAU: 'Credit report lists many different email addresses',
  MULTI_NAME_BUREAU: 'Credit report lists many different name spellings',
  PENNY_NAME_MISMATCH: 'Bank account name does not match the customer name well',
  MANUAL_BANK_VERIFY: 'Bank was verified manually (not by automatic ₹1 check)',
  STAFF_OVERRIDE: 'A staff override was used on this case',
  BANK_MANDATE_DRIFT: 'Bank account changed after e-mandate was set up',
  DOCUMENT_HASH_COLLISION: 'A document file matches one from another customer',
  RELOAN_DOC_REUSE: 'Documents were reused from a previous loan',
  DEVICE_CLUSTER: 'Many applications from the same device recently',
  IP_CLUSTER: 'Many applications from the same internet address recently',
  VELOCITY: 'Too many applications in a short time',
  LEGACY_FRAUD_FLAG: 'This case already had an older fraud flag',
};

/** Triggered rule codes */
const RULE = {
  BLACKLIST: {
    title: 'Blacklist match',
    detail: 'This customer’s PAN or mobile is on the blacklist.',
  },
  LINKAGE_PAN_ANY: {
    title: 'Same PAN on another loan',
    detail: 'This PAN appears on another customer’s application history.',
  },
  LINKAGE_PAN_ACTIVE: {
    title: 'Same PAN on an active loan',
    detail: 'This PAN is linked to another customer with an open or disbursed loan.',
  },
  LINKAGE_BANK_ANY: {
    title: 'Same bank account on another loan',
    detail: 'This bank account was used by another customer before.',
  },
  LINKAGE_BANK_ACTIVE: {
    title: 'Same bank account on an active loan',
    detail: 'This bank account is linked to another customer with an open or disbursed loan.',
  },
  LINKAGE_BANK_IDENTITY_DRIFT: {
    title: 'Same bank, different identity',
    detail: 'Same bank account, but the other customer has a different PAN, name, or mobile.',
  },
  MOBILE_LINKAGE: {
    title: 'Same mobile on another customer',
    detail: 'This mobile number is also recorded for another customer.',
  },
  EMAIL_LINKAGE: {
    title: 'Same email on another customer',
    detail: 'This email is also recorded for another customer.',
  },
  AADHAAR_LINKAGE: {
    title: 'Same Aadhaar on another customer',
    detail: 'This Aadhaar is linked to another customer.',
  },
  UAN_LINKAGE: {
    title: 'Same UAN on another customer',
    detail: 'This UAN is linked to another customer.',
  },
  REFERENCE_MOBILE_LINKAGE: {
    title: 'Reference mobile matches another customer',
    detail: 'A reference contact’s mobile appears on another customer’s file.',
  },
  MULTI_PAN_BUREAU: {
    title: 'Multiple PANs on credit report',
    detail: 'The bureau report lists more than one PAN for this person.',
  },
  DOB_MISMATCH: {
    title: 'Date of birth mismatch',
    detail: 'Date of birth does not line up with Aadhaar or bureau records.',
  },
  MULTI_PHONE_BUREAU: {
    title: 'Many mobiles on credit report',
    detail: 'The bureau report lists three or more different mobile numbers.',
  },
  MULTI_EMAIL_BUREAU: {
    title: 'Many emails on credit report',
    detail: 'The bureau report lists three or more different email addresses.',
  },
  MULTI_NAME_BUREAU: {
    title: 'Many names on credit report',
    detail: 'The bureau report lists three or more different name variations.',
  },
  PENNY_NAME_LOW: {
    title: 'Bank name does not match well',
    detail: 'The name on the bank account does not closely match the customer name.',
  },
  MANUAL_BANK_VERIFY: {
    title: 'Manual bank verification',
    detail: 'Bank was marked verified by staff instead of the automatic ₹1 check.',
  },
  STAFF_OVERRIDE: {
    title: 'Staff override used',
    detail: 'A staff override was applied on this case.',
  },
  BANK_MANDATE_DRIFT: {
    title: 'Bank changed after mandate',
    detail: 'The disbursal bank does not match the e-mandate bank.',
  },
  DOCUMENT_HASH_COLLISION: {
    title: 'Duplicate document file',
    detail: 'A document file is identical to one from another customer.',
  },
  RELOAN_DOC_REUSE: {
    title: 'Previous loan documents reused',
    detail: 'Documents appear to be carried over from an earlier loan.',
  },
  DEVICE_CLUSTER: {
    title: 'Same device used many times',
    detail: 'Several applications recently came from the same device.',
  },
  IP_CLUSTER: {
    title: 'Same internet address used many times',
    detail: 'Several applications recently came from the same network address.',
  },
  VELOCITY: {
    title: 'Too many applications recently',
    detail: 'Application speed or volume looks unusual.',
  },
  LEGACY_FRAUD_FLAG: {
    title: 'Older fraud flag still open',
    detail: 'This loan was already marked with a fraud flag earlier.',
  },
};

const ID_TYPE = {
  bank: 'Bank account',
  pan: 'PAN',
  mobile: 'Mobile number',
  email: 'Email',
  aadhaar: 'Aadhaar',
  uan: 'UAN',
  reference_mobile: 'Reference mobile',
  bureau_mobile: 'Mobile from credit report',
};

const SOURCE = {
  application: 'from application',
  aadhaar: 'from Aadhaar / KYC',
  pan_verify: 'from PAN verify',
  bureau: 'from credit report',
  uan: 'from UAN verify',
  reference: 'from references',
  bank: 'from bank verify',
};

function clip(v) {
  return String(v == null ? '' : v).trim();
}

export function explainBand(band) {
  const key = clip(band).toUpperCase();
  return BAND[key] || { title: key || 'Unknown', meaning: 'Risk level from the fraud check.' };
}

export function explainDecision(decision) {
  const key = clip(decision).toUpperCase();
  return DECISION[key] || key || '—';
}

export function explainVerificationStatus(status) {
  const key = clip(status).toLowerCase();
  return VERIFICATION_STATUS[key] || clip(status) || '—';
}

export function explainDisposition(disposition) {
  const key = clip(disposition).toLowerCase();
  return REVIEW_DISPOSITION[key] || clip(disposition).replace(/_/g, ' ') || null;
}

export function explainReasonCode(code) {
  const key = clip(code).toUpperCase();
  return REASON[key] || clip(code).replace(/_/g, ' ') || '—';
}

export function explainReasonCodes(codes) {
  if (!Array.isArray(codes)) return [];
  return codes.map((c) => explainReasonCode(c)).filter(Boolean);
}

export function explainRule(ruleOrObj) {
  const rule = typeof ruleOrObj === 'string' ? ruleOrObj : ruleOrObj?.rule;
  const weight = typeof ruleOrObj === 'object' ? ruleOrObj?.weight : null;
  const key = clip(rule).toUpperCase();
  const mapped = RULE[key] || {
    title: clip(rule).replace(/_/g, ' ') || 'Alert',
    detail: 'This signal added to the risk score.',
  };
  return {
    title: mapped.title,
    detail: mapped.detail,
    weight: Number.isFinite(Number(weight)) ? Number(weight) : null,
    rule: key || null,
  };
}

export function explainIdType(idType) {
  const key = clip(idType).toLowerCase();
  return ID_TYPE[key] || clip(idType).replace(/_/g, ' ') || 'Detail';
}

export function explainSource(source) {
  const key = clip(source).toLowerCase();
  return SOURCE[key] || (key ? `from ${key.replace(/_/g, ' ')}` : '');
}

export function formatObservationLine(obs) {
  const type = explainIdType(obs?.id_type);
  const masked = obs?.raw_value_masked || '—';
  const src = explainSource(obs?.source);
  const when = obs?.observed_at ? String(obs.observed_at).slice(0, 19).replace('T', ' ') : '';
  return [type, masked, src, when].filter(Boolean).join(' · ');
}

export function formatApplicationStatus(status) {
  const s = clip(status).toLowerCase().replace(/_/g, ' ');
  if (!s) return '—';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatCheckFinishedMessage(result) {
  const band = explainBand(result?.band);
  const score = result?.riskScore ?? result?.risk_score;
  const scorePart = score != null && score !== '' ? ` (score ${score})` : '';
  return `Check finished: ${band.title}${scorePart}`;
}
