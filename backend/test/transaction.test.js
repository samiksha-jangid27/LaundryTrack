import test from 'node:test';
import assert from 'node:assert/strict';
import { transaction } from '../src/transaction.js';

test('transient write contention eventually returns the committed retry receipt', async () => {
  const receipt = { id: 'one-order', deliveryCode: '123456' };
  let attempts = 0;
  const db = {
    async $transaction(operation) {
      if (++attempts < 4) throw Object.assign(new Error('serialization conflict'), { code: 'P2034' });
      return operation({ receipt });
    },
  };
  assert.deepEqual(await transaction(db, async (tx) => tx.receipt), receipt);
});

test('permanent contention is bounded and returns a conflict', async () => {
  let attempts = 0;
  const db = {
    async $transaction() {
      attempts++;
      throw Object.assign(new Error('serialization conflict'), { code: 'P2034' });
    },
  };
  await assert.rejects(transaction(db, () => {}), (error) => error.status === 409);
  assert.equal(attempts, 5);
});

test('validation errors are propagated without retrying the operation', async () => {
  const failure = new Error('invalid booking');
  let attempts = 0;
  const db = { async $transaction() { attempts++; throw failure; } };
  await assert.rejects(transaction(db, () => {}), (error) => error === failure);
  assert.equal(attempts, 1);
});
