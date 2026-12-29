import assert from 'node:assert/strict';
import test from 'node:test';
import prisma from '../db';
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

test('a failed attempt is not resent when a later attempt already delivered the card', async () => {
   // #given
   process.env.ORGANIZATION_ID = 'this-business';
   const failedAttempt = { id: 'log-1', giftCardId: 'card-1', deliveryType: 'sms', status: 'failed', attemptCount: 1, giftCard: {} };
   Object.assign(prisma.deliveryLog, { findUnique: async () => failedAttempt, count: async () => 1 });

   // #when
   const result = await NotificationService.retryFailedDelivery('log-1');

   // #then
   assert.equal(result.error, 'Delivery already successful');
});
