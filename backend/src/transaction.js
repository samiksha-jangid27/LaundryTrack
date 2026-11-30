import { setTimeout } from 'node:timers/promises';
import { randomInt } from 'node:crypto';
import { HttpError } from './errors.js';

// Database writes and retry receipts commit together. Yield between conflicts so
// the winning transaction can commit before an idempotent replay reads its receipt.
export async function transaction(db, operation) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.$transaction(operation, { isolationLevel: 'Serializable', timeout: 10000 });
    } catch (error) {
      if (!['P2034', 'P2002'].includes(error.code)) throw error;
      if (attempt === 4)
        throw new HttpError(409, 'Another update is in progress. Refresh and try again.');
      await setTimeout(40 * 2 ** attempt + randomInt(0, 20));
    }
  }
}
