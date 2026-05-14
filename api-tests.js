/**
 * StudyGroup API – Full Endpoint Test Suite
 * Run: node api-tests.js
 *
 * UserRole enum (1-based):  Admin=1  GroupCreator=2  Student=3
 * MeetingType enum:         InPerson=0  Online=1
 */

const BASE = 'http://localhost:5118';
let pass = 0, fail = 0;
const results = [];

// ─── helpers ──────────────────────────────────────────────────────────────────

async function req(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data;
  const text = await res.text();
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

function check(label, condition, got, expected) {
  const ok = !!condition;
  const sym = ok ? '✅' : '❌';
  console.log(`${sym} [${label}]  got=${JSON.stringify(got)}  expected=${expected}`);
  results.push({ label, ok, got: String(got), expected: String(expected) });
  if (ok) pass++; else fail++;
  return ok;
}

function safeFind(arr, predicate) {
  return Array.isArray(arr) ? arr.find(predicate) : undefined;
}

// unique suffix so repeated runs don't collide
const RUN = Date.now().toString().slice(-5);

// ─── test runner ──────────────────────────────────────────────────────────────

async function run() {
  console.log('\n══════════════════════════════════════════');
  console.log('  StudyGroup API – Full Test Suite');
  console.log(`  Run ID: ${RUN}`);
  console.log('══════════════════════════════════════════\n');

  const S_EMAIL  = `student_${RUN}@test.com`;
  const C_EMAIL  = `creator_${RUN}@test.com`;
  const S2_EMAIL = `student2_${RUN}@test.com`;
  const R_EMAIL  = `reject_creator_${RUN}@test.com`;

  let adminToken, creatorToken, studentToken;
  let creatorId, groupId, requestId;

  // ── 1. Register Student (role=3) ─────────────────────────────────────────────
  {
    const r = await req('POST', '/api/auth/register', {
      fullName: 'Test Student', email: S_EMAIL, password: 'Test123!', role: 3
    });
    check('1  Register Student', r.status === 200, r.status, 200);
  }

  // ── 2. Register GroupCreator (role=2) ─────────────────────────────────────────
  {
    const r = await req('POST', '/api/auth/register', {
      fullName: 'Test Creator', email: C_EMAIL, password: 'Test123!', role: 2
    });
    check('2  Register GroupCreator', r.status === 200, r.status, 200);
  }

  // ── 3. Registering as Admin (role=1) must be rejected ────────────────────────
  {
    const r = await req('POST', '/api/auth/register', {
      fullName: 'Hacker', email: `hacker_${RUN}@test.com`, password: 'Test123!', role: 1
    });
    check('3  Register as Admin is blocked', r.status === 400, r.status, 400);
  }

  // ── 4. Admin Login ───────────────────────────────────────────────────────────
  {
    const r = await req('POST', '/api/auth/login', { email: 'admin@study.com', password: 'Admin123!' });
    check('4  Admin Login', r.status === 200 && r.data?.token, r.status, 200);
    adminToken = r.data?.token;
  }

  // ── 5. Student Login (auto-approved) ─────────────────────────────────────────
  {
    const r = await req('POST', '/api/auth/login', { email: S_EMAIL, password: 'Test123!' });
    check('5  Student Login (auto-approved)', r.status === 200 && r.data?.token, r.status, 200);
    studentToken = r.data?.token;
  }

  // ── 6. Creator Login before approval must fail ───────────────────────────────
  {
    const r = await req('POST', '/api/auth/login', { email: C_EMAIL, password: 'Test123!' });
    check('6  Creator Login before admin approval (expect 401)', r.status === 401, r.status, 401);
  }

  // ── 7. Admin: Get Pending Creators ───────────────────────────────────────────
  {
    const r = await req('GET', '/api/admin/pending-creators', null, adminToken);
    check('7  Admin Get Pending Creators', r.status === 200 && Array.isArray(r.data), r.status, 200);
    const creator = safeFind(r.data, c => c.email === C_EMAIL);
    creatorId = creator?.id;
    console.log(`   → Found creator id: ${creatorId}`);
  }

  // ── 8. Admin: Approve Creator ────────────────────────────────────────────────
  if (creatorId) {
    const r = await req('POST', `/api/admin/creators/${creatorId}/approve`, null, adminToken);
    check('8  Admin Approve Creator', r.status === 200, r.status, 200);
  } else {
    check('8  Admin Approve Creator', false, 'no creatorId', 'a valid ID');
  }

  // ── 9. Creator Login after approval ──────────────────────────────────────────
  {
    const r = await req('POST', '/api/auth/login', { email: C_EMAIL, password: 'Test123!' });
    check('9  Creator Login after approval', r.status === 200 && r.data?.token, r.status, 200);
    creatorToken = r.data?.token;
  }

  // ── 10. Admin: Dashboard Stats ───────────────────────────────────────────────
  {
    const r = await req('GET', '/api/admin/dashboard-stats', null, adminToken);
    check('10 Admin Dashboard Stats', r.status === 200, r.status, 200);
    if (r.status === 200) console.log(`   → ${JSON.stringify(r.data)}`);
  }

  // ── 11. Admin: Get All Creators ──────────────────────────────────────────────
  {
    const r = await req('GET', '/api/admin/creators', null, adminToken);
    check('11 Admin Get All Creators', r.status === 200 && Array.isArray(r.data), r.status, 200);
  }

  // ── 12. Admin: Get All Groups ────────────────────────────────────────────────
  {
    const r = await req('GET', '/api/admin/groups', null, adminToken);
    check('12 Admin Get All Groups', r.status === 200 && Array.isArray(r.data), r.status, 200);
  }

  // ── 13. Public: Get Approved Groups (unauthenticated) ────────────────────────
  {
    const r = await req('GET', '/api/groups');
    check('13 Public Get Approved Groups', r.status === 200 && Array.isArray(r.data), r.status, 200);
  }

  // ── 14. Creator: Create Study Group ─────────────────────────────────────────
  {
    const r = await req('POST', '/api/groups', {
      subject: `Mathematics_${RUN}`,
      description: 'Advanced calculus group',
      maximumMembers: 5,
      meetingType: 0,
      location: 'Library Room 3',
      meetingSchedule: '2026-06-01T10:00:00'
    }, creatorToken);
    check('14 Creator Create Group', r.status === 200, r.status, 200);
  }

  // ── 15. Creator: Get My Groups ───────────────────────────────────────────────
  {
    const r = await req('GET', '/api/groups/my', null, creatorToken);
    check('15 Creator Get My Groups', r.status === 200 && Array.isArray(r.data), r.status, 200);
    const mathGroup = safeFind(r.data, g => g.subject === `Mathematics_${RUN}`);
    groupId = mathGroup?.id;
    console.log(`   → Group id: ${groupId}`);
  }

  // ── 16. Creator: Update Group ─────────────────────────────────────────────────
  if (groupId) {
    const r = await req('PUT', `/api/groups/${groupId}`, {
      subject: `Mathematics_${RUN}`,
      description: 'Updated description',
      maximumMembers: 8,
      meetingType: 0,
      location: 'Library Room 4',
      meetingSchedule: '2026-06-01T10:00:00'
    }, creatorToken);
    check('16 Creator Update Group', r.status === 200, r.status, 200);
  } else {
    check('16 Creator Update Group', false, 'no groupId', 'a valid ID');
  }

  // ── 17. Admin: Get Pending Groups ────────────────────────────────────────────
  {
    const r = await req('GET', '/api/admin/pending-groups', null, adminToken);
    check('17 Admin Get Pending Groups', r.status === 200 && Array.isArray(r.data), r.status, 200);
    if (!groupId) groupId = safeFind(r.data, g => g.subject?.includes(RUN))?.id;
    console.log(`   → Pending groups: ${r.data?.map?.(g => g.id).join(', ')}`);
  }

  // ── 18. Admin: Approve Group ─────────────────────────────────────────────────
  if (groupId) {
    const r = await req('POST', `/api/admin/groups/${groupId}/approve`, null, adminToken);
    check('18 Admin Approve Group', r.status === 200, r.status, 200);
  } else {
    check('18 Admin Approve Group', false, 'no groupId', 'a valid ID');
  }

  // ── 19. Public: Approved group now visible ───────────────────────────────────
  {
    const r = await req('GET', '/api/groups');
    const found = Array.isArray(r.data) && r.data.some(g => g.id === groupId);
    check('19 Approved Group visible publicly', r.status === 200 && found, r.status, '200 + group in list');
  }

  // ── 20. Student: Request to Join ─────────────────────────────────────────────
  if (groupId && studentToken) {
    const r = await req('POST', `/api/joinrequests/${groupId}`, null, studentToken);
    check('20 Student Request to Join', r.status === 200, r.status, 200);
  } else {
    check('20 Student Request to Join', false, 'no groupId/token', 'a valid ID + token');
  }

  // ── 21. Creator: Get Join Requests ───────────────────────────────────────────
  if (groupId && creatorToken) {
    const r = await req('GET', `/api/joinrequests/group/${groupId}`, null, creatorToken);
    check('21 Creator Get Join Requests', r.status === 200 && Array.isArray(r.data), r.status, 200);
    requestId = r.data?.[0]?.id;
    console.log(`   → Request id: ${requestId}`);
  } else {
    check('21 Creator Get Join Requests', false, 'no groupId/token', 'a valid ID + token');
  }

  // ── 22. Creator: Approve Join Request ────────────────────────────────────────
  if (requestId) {
    const r = await req('POST', `/api/joinrequests/${requestId}/approve`, null, creatorToken);
    check('22 Creator Approve Join Request', r.status === 200, r.status, 200);
  } else {
    check('22 Creator Approve Join Request', false, 'no requestId', 'a valid ID');
  }

  // ── 23. Student: View Group Member Roster ────────────────────────────────────
  if (groupId && studentToken) {
    const r = await req('GET', `/api/groups/${groupId}/members`, null, studentToken);
    check('23 Student Get Group Member Roster', r.status === 200 && r.data?.studentMembers, r.status, 200);
    if (r.status === 200) console.log(`   → Total members: ${r.data?.totalMemberCount}`);
  } else {
    check('23 Student Get Group Member Roster', false, 'no groupId/token', 'valid data');
  }

  // ── 24. Student: Get Materials (empty) ───────────────────────────────────────
  if (groupId && studentToken) {
    const r = await req('GET', `/api/groups/${groupId}/materials`, null, studentToken);
    check('24 Student Get Materials', r.status === 200 && Array.isArray(r.data), r.status, 200);
  } else {
    check('24 Student Get Materials', false, 'no groupId/token', 'valid data');
  }

  // ── 25. Student: Upload Material (multipart) ─────────────────────────────────
  if (groupId && studentToken) {
    const form = new FormData();
    form.append('title', 'Test Notes');
    form.append('file', new Blob(['Hello study world!'], { type: 'text/plain' }), 'test-notes.txt');

    const res = await fetch(`${BASE}/api/groups/${groupId}/materials`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${studentToken}` },
      body: form
    });
    let data; try { data = JSON.parse(await res.text()); } catch { data = {}; }
    check('25 Student Upload Material', res.status === 200, res.status, 200);
    if (res.status === 200) console.log(`   → File URL: ${data.url}`);
  } else {
    check('25 Student Upload Material', false, 'no groupId/token', 'valid data');
  }

  // ── 26. Student: Get Materials (now has 1 file) ───────────────────────────────
  if (groupId && studentToken) {
    const r = await req('GET', `/api/groups/${groupId}/materials`, null, studentToken);
    check('26 Materials list after upload', r.status === 200 && r.data?.length > 0, r.status, '200 with items');
  } else {
    check('26 Materials list after upload', false, 'no groupId/token', 'valid data');
  }

  // ── 27. Creator: Reject another join request ─────────────────────────────────
  {
    const r2 = await req('POST', '/api/auth/register', {
      fullName: 'Second Student', email: S2_EMAIL, password: 'Test123!', role: 3
    });
    const loginR = await req('POST', '/api/auth/login', { email: S2_EMAIL, password: 'Test123!' });
    const s2Token = loginR.data?.token;

    if (groupId && s2Token) {
      await req('POST', `/api/joinrequests/${groupId}`, null, s2Token);
      const listR = await req('GET', `/api/joinrequests/group/${groupId}`, null, creatorToken);
      const pending = safeFind(listR.data, r => r.status === 'Pending');
      if (pending) {
        const rR = await req('POST', `/api/joinrequests/${pending.id}/reject`, null, creatorToken);
        check('27 Creator Reject Join Request', rR.status === 200, rR.status, 200);
      } else {
        console.log('   ℹ️  No pending request to reject');
        results.push({ label: '27 Creator Reject Join Request', ok: null, got: 'skipped', expected: '200' });
      }
    } else {
      check('27 Creator Reject Join Request', false, 'no data', 'valid data');
    }
  }

  // ── 28. Admin: Reject Group ──────────────────────────────────────────────────
  {
    await req('POST', '/api/groups', {
      subject: `Physics_${RUN}`, description: 'To be rejected', maximumMembers: 3,
      meetingType: 0, location: 'Nowhere', meetingSchedule: '2026-07-01T10:00:00'
    }, creatorToken);

    const pendingR = await req('GET', '/api/admin/pending-groups', null, adminToken);
    const physicsGroup = safeFind(pendingR.data, g => g.subject === `Physics_${RUN}`);
    if (physicsGroup) {
      const r = await req('POST', `/api/admin/groups/${physicsGroup.id}/reject`, null, adminToken);
      check('28 Admin Reject Group', r.status === 200, r.status, 200);
    } else {
      console.log('   ℹ️  Physics group not found in pending');
      results.push({ label: '28 Admin Reject Group', ok: null, got: 'skipped', expected: '200' });
    }
  }

  // ── 29. Admin: Reject Creator ─────────────────────────────────────────────────
  {
    await req('POST', '/api/auth/register', {
      fullName: 'Reject Me', email: R_EMAIL, password: 'Test123!', role: 2
    });
    const pendingR = await req('GET', '/api/admin/pending-creators', null, adminToken);
    const rejectMe = safeFind(pendingR.data, c => c.email === R_EMAIL);
    if (rejectMe) {
      const r = await req('POST', `/api/admin/creators/${rejectMe.id}/reject`, null, adminToken);
      check('29 Admin Reject Creator', r.status === 200, r.status, 200);
    } else {
      console.log('   ℹ️  Creator to reject not found');
      results.push({ label: '29 Admin Reject Creator', ok: null, got: 'skipped', expected: '200' });
    }
  }

  // ── 30. Creator: Delete Group ─────────────────────────────────────────────────
  {
    await req('POST', '/api/groups', {
      subject: `TempDelete_${RUN}`, description: 'delete me', maximumMembers: 2,
      meetingType: 0, location: 'Nowhere', meetingSchedule: '2026-08-01T10:00:00'
    }, creatorToken);
    const myR = await req('GET', '/api/groups/my', null, creatorToken);
    const tmp = safeFind(myR.data, g => g.subject === `TempDelete_${RUN}`);
    if (tmp) {
      const r = await req('DELETE', `/api/groups/${tmp.id}`, null, creatorToken);
      check('30 Creator Delete Group', r.status === 200, r.status, 200);
    } else {
      check('30 Creator Delete Group', false, 'group not found', 'valid ID');
    }
  }

  // ── 31. Unauthenticated access to admin routes is blocked ─────────────────────
  {
    const r = await req('GET', '/api/admin/pending-creators');
    check('31 Unauthorized admin access blocked (401)', r.status === 401, r.status, 401);
  }

  // ── 32. Wrong password login is rejected ──────────────────────────────────────
  {
    const r = await req('POST', '/api/auth/login', { email: 'admin@study.com', password: 'WrongPass!' });
    check('32 Wrong password is rejected (401)', r.status === 401, r.status, 401);
  }

  // ─── Summary ─────────────────────────────────────────────────────────────────
  const skipped = results.filter(r => r.ok === null).length;
  console.log('\n══════════════════════════════════════════');
  console.log(`  RESULTS: ${pass} passed  |  ${fail} failed  |  ${skipped} skipped`);
  console.log('══════════════════════════════════════════\n');
  console.log('Label'.padEnd(45) + ' Result  Code    Expected');
  console.log('-'.repeat(80));
  for (const r of results) {
    const sym = r.ok === true ? '✅ PASS' : r.ok === false ? '❌ FAIL' : '⏭  SKIP';
    console.log(`${r.label.padEnd(45)} ${sym}  ${String(r.got).padEnd(6)}  ${r.expected}`);
  }

  if (fail > 0) process.exit(1);
}

run().catch(err => { console.error('Fatal:', err); process.exit(1); });
