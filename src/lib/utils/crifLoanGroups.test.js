import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { obligationSalaryRatio, sumMonthlyObligation } from './crifLoanGroups.js';

describe('sumMonthlyObligation', () => {
  it('rounds float EMI sum to nearest rupee', () => {
    const tradelines = [
      { obligation: 23577.026 },
      { obligation: 23577.026 },
    ];
    assert.equal(sumMonthlyObligation(tradelines), 47154);
  });

  it('returns 0 for empty or invalid', () => {
    assert.equal(sumMonthlyObligation([]), 0);
    assert.equal(sumMonthlyObligation(null), 0);
  });
});

describe('obligationSalaryRatio', () => {
  it('shows whole-percent plain-English EMI vs salary label', () => {
    const ratio = obligationSalaryRatio(47154.052, 56550);
    assert.equal(ratio.percent, 83);
    assert.equal(ratio.band, 'high');
    assert.equal(ratio.bandLabel, 'High');
    assert.equal(ratio.label, 'EMIs use 83% of net salary · High');
    assert.match(ratio.detail, /Obligation ₹47,154/);
    assert.match(ratio.detail, /Net salary ₹56,550/);
  });

  it('uses Low / Caution bands', () => {
    assert.equal(obligationSalaryRatio(10000, 50000).bandLabel, 'Low');
    assert.equal(obligationSalaryRatio(20000, 50000).bandLabel, 'Caution');
  });

  it('handles missing salary', () => {
    const ratio = obligationSalaryRatio(10000, null);
    assert.equal(ratio.percent, null);
    assert.equal(ratio.label, 'Net salary not on file');
  });
});
