const fs = require('fs');
const path = require('path');

async function run() {
  try {
    const baseUrl = 'http://localhost:5118';
    
    // 1. Register a creator
    console.log("Registering creator...");
    const email = `creator_${Date.now()}@test.com`;
    let res = await fetch(`${baseUrl}/api/Auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: "Test Creator",
        email: email,
        password: "Password123!",
        role: 2 // GroupCreator
      })
    });
    if (!res.ok) throw new Error("Failed to register");
    
    // 2. Login admin to approve creator
    console.log("Logging in admin...");
    res = await fetch(`${baseUrl}/api/Auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: "admin@study.com", password: "Admin123!" })
    });
    const adminData = await res.json();
    const adminToken = adminData.token;
    
    // 3. Admin approves creator
    console.log("Approving creator...");
    const pendingRes = await fetch(`${baseUrl}/api/Admin/creators`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const creators = await pendingRes.json();
    const creator = creators.find(c => c.email === email);
    await fetch(`${baseUrl}/api/Admin/creators/${creator.id}/approve`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    
    // 4. Login creator
    console.log("Logging in creator...");
    res = await fetch(`${baseUrl}/api/Auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: "Password123!" })
    });
    const creatorData = await res.json();
    const creatorToken = creatorData.token;
    
    // 5. Create group
    console.log("Creating group...");
    res = await fetch(`${baseUrl}/api/Groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${creatorToken}` },
      body: JSON.stringify({
        subject: "Test Subject",
        description: "Test Desc",
        maximumMembers: 10,
        meetingType: 1, // Online
        location: "Zoom",
        meetingSchedule: new Date(Date.now() + 86400000).toISOString()
      })
    });
    
    // 6. Admin approves group
    console.log("Approving group...");
    const groupsRes = await fetch(`${baseUrl}/api/Admin/groups`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const groups = await groupsRes.json();
    const group = groups.find(g => g.creatorEmail === email);
    await fetch(`${baseUrl}/api/Admin/groups/${group.id}/approve`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    
    // 7. Upload material
    console.log("Uploading material...");
    const filePath = path.join(__dirname, 'test-material.txt');
    const fileBlob = new Blob([fs.readFileSync(filePath)]);
    
    const formData = new FormData();
    formData.append('title', 'My Test Material');
    formData.append('file', fileBlob, 'test-material.txt');
    
    res = await fetch(`${baseUrl}/api/groups/${group.id}/materials`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${creatorToken}` },
        body: formData
    });
    const text = await res.text();
    console.log("Upload response:", res.status, text);
    
    if (res.ok) console.log("SUCCESS!");
    else console.log("FAILED!");
    
  } catch (e) {
    console.error(e);
  }
}

run();
