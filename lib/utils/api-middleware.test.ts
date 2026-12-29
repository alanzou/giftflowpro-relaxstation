import assert from 'node:assert/strict';
import test from 'node:test';
import { NextRequest, NextResponse } from 'next/server';
import { GET as listTransactions } from '@/app/api/admin/transactions/route';
import { GET as listFailed, POST as retryAll } from '@/app/api/notifications/process-retries/route';
import { POST as retryOne } from '@/app/api/notifications/retry/[deliveryId]/route';
import { withGET } from './api-middleware';

// If a route ever loses its guard, this keeps the test away from the live database and real customers.
process.env.DATABASE_URL = 'postgresql://nobody@127.0.0.1:1/none';

function request(authorization?: string) {
   return new NextRequest('https://example.org/api/test', {
      headers: authorization ? { authorization } : {},
   });
}

const basic = (credentials: string) => `Basic ${Buffer.from(credentials).toString('base64')}`;

const protectedRoute = withGET(async () => NextResponse.json({ ok: true }), { requireAuth: true });

test('a protected route accepts the admin password with any username', async () => {
   // #given
   process.env.ADMIN_PASSWORD = 'pass:wörd';

   // #when
   const response = await protectedRoute(request(basic('owner:pass:wörd')));

   // #then
   assert.equal(response.status, 200);
});

test('a protected route refuses missing, wrong and malformed credentials', async () => {
   // #given
   process.env.ADMIN_PASSWORD = 'right';

   for (const header of [undefined, basic('owner:wrong'), basic('owner:'), basic('right'), 'Basic', 'Bearer right']) {
      // #when
      const response = await protectedRoute(request(header));

      // #then
      assert.equal(response.status, 401, String(header));
   }
});

test('a refusal asks the browser to show its sign-in prompt', async () => {
   // #given
   process.env.ADMIN_PASSWORD = 'right';

   // #when
   const response = await protectedRoute(request());

   // #then
   assert.match(response.headers.get('www-authenticate') ?? '', /^Basic /);
});

test('a protected route stays closed when no admin password is configured', async () => {
   // #given
   delete process.env.ADMIN_PASSWORD;

   for (const header of [undefined, basic('owner:'), basic('owner:undefined')]) {
      // #when
      const response = await protectedRoute(request(header));

      // #then
      assert.equal(response.status, 401, String(header));
   }
});

test('customer data and sending routes refuse anonymous requests', async () => {
   // #given
   delete process.env.ADMIN_PASSWORD;
   delete process.env.RETRY_PROCESS_TOKEN;

   // #when
   const statuses = {
      listTransactions: (await listTransactions(request())).status,
      listFailed: (await listFailed(request())).status,
      retryAll: (await retryAll(request())).status,
      retryOne: (await retryOne(request(), { params: Promise.resolve({ deliveryId: 'x'.repeat(25) }) })).status,
   };

   // #then
   assert.deepEqual(statuses, { listTransactions: 401, listFailed: 401, retryAll: 401, retryOne: 401 });
});
