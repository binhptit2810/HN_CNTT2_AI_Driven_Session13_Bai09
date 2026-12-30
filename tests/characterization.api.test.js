import {after, before, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {startServer} from './server-helper.js';

describe('Booking API characterization', () => {
  let server;
  before(async () => {
    server = await startServer();
  });
  after(async () => {
    await server.stop();
  });

  it('GET /api/rooms without date returns all rooms without bookedSlots', async () => {
    const res = await server.api('/api/rooms');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.equal(res.body.length, 3);
    for (const room of res.body) {
      assert.equal('bookedSlots' in room, false);
      assert.ok(room.id);
      assert.ok(room.name);
      assert.ok(typeof room.capacity === 'number');
    }
  });

  it('GET /api/bookings without owner returns all owners sorted by date, startTime, id', async () => {
    const res = await server.api('/api/bookings');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
    const owners = new Set(res.body.map((b) => b.owner));
    assert.ok(owners.has('Nam'));
    assert.ok(owners.has('Hà'));
    for (let i = 1; i < res.body.length; i++) {
      const prev = res.body[i - 1];
      const curr = res.body[i];
      const prevKey = `${prev.date}|${prev.startTime}|${String(prev.id).padStart(10, '0')}`;
      const currKey = `${curr.date}|${curr.startTime}|${String(curr.id).padStart(10, '0')}`;
      assert.ok(prevKey <= currKey);
    }
  });

  it('POST /api/bookings rejects weeks > 12 or non-integer with 400 and all-conflict recurring with 409', async () => {
    const overMax = await server.api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 1,
        owner: 'Nam',
        title: 'Lặp quá 12 tuần',
        date: '2032-01-05',
        startTime: '09:00',
        endTime: '10:00',
        repeatWeekly: true,
        weeks: 13,
      }),
    });
    assert.equal(overMax.status, 400);

    const nonInt = await server.api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 1,
        owner: 'Nam',
        title: 'Lặp số lẻ',
        date: '2032-01-05',
        startTime: '09:00',
        endTime: '10:00',
        repeatWeekly: true,
        weeks: 2.5,
      }),
    });
    assert.equal(nonInt.status, 400);

    // Block 2 consecutive weeks
    for (const d of ['2032-02-02', '2032-02-09']) {
      const b = await server.api('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          roomId: 2,
          owner: 'Hà',
          title: 'Chặn hết',
          date: d,
          startTime: '10:00',
          endTime: '11:00',
        }),
      });
      assert.equal(b.status, 201);
    }

    const allConflict = await server.api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 2,
        owner: 'Nam',
        title: 'Trùng toàn bộ',
        date: '2032-02-02',
        startTime: '10:00',
        endTime: '11:00',
        repeatWeekly: true,
        weeks: 2,
        skipConflicts: true,
      }),
    });
    assert.equal(allConflict.status, 409);
    assert.equal(allConflict.body.error, 'Tất cả các tuần được chọn đều đã có lịch đặt');
  });

  it('POST /api/bookings/:id/cancel with empty body cancels single and is idempotent for future bookings', async () => {
    const createRes = await server.api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Hủy bằng POST',
        date: '2032-03-01',
        startTime: '08:00',
        endTime: '09:00',
      }),
    });
    assert.equal(createRes.status, 201);

    const created = (await server.api('/api/bookings?owner=Nam')).body.find(
      (b) => b.title === 'Hủy bằng POST' && b.date === '2032-03-01',
    );
    assert.ok(created);

    const firstCancel = await server.api(`/api/bookings/${created.id}/cancel`, {
      method: 'POST',
    });
    assert.equal(firstCancel.status, 200);
    assert.equal(firstCancel.body.status, 'cancelled');
    assert.deepEqual(firstCancel.body.cancelledIds, [created.id]);

    const secondCancel = await server.api(`/api/bookings/${created.id}/cancel`, {
      method: 'POST',
    });
    assert.equal(secondCancel.status, 200);
    assert.equal(secondCancel.body.status, 'cancelled');
    assert.deepEqual(secondCancel.body.cancelledIds, []);
  });

  it('returns 400 on broken JSON for reschedule and 404 on unknown /api/* routes', async () => {
    const badReschedule = await server.api('/api/bookings/1/reschedule', {
      method: 'PATCH',
      body: '{bad',
    });
    assert.equal(badReschedule.status, 400);

    const notFound = await server.api('/api/unknown-endpoint');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.error, 'Không tìm thấy');
  });
});
