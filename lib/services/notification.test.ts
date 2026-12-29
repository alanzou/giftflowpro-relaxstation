import assert from 'node:assert/strict';
import test from 'node:test';
import { NotificationService } from './notification';

// Keeps the test away from the live database if the check under test is ever removed.
process.env.DATABASE_URL = 'postgresql://nobody@127.0.0.1:1/none';

test('failed deliveries are never listed without a business to limit them to', async () => {
   // #given
   delete process.env.ORGANIZATION_ID;

   // #when
   const list = NotificationService.getFailedDeliveries();

   // #then
   await assert.rejects(list, /ORGANIZATION_ID/);
});

test('a delivery is never retried without a business to limit it to', async () => {
   // #given
   delete process.env.ORGANIZATION_ID;

   // #when
   const result = await NotificationService.retryFailedDelivery('any-delivery-id');

   // #then
   assert.match(result.error ?? '', /ORGANIZATION_ID/);
});
