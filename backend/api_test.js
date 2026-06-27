const API_URL = 'http://localhost:5000/api';

async function runTests() {
  try {
    console.log('--- Starting API Verification Tests ---');

    // Helper for fetch
    const doFetch = async (endpoint, options = {}) => {
      const res = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options.headers }
      });
      const data = await res.json();
      if (!res.ok) throw { status: res.status, data };
      return data;
    };

    // 1. Register User
    const email = `testowner_${Date.now()}@example.com`;
    const password = 'Password@123';
    console.log(`\nRegistering user: ${email}`);
    const regRes = await doFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName: 'Test Owner', email, phone: '1234567890', password, confirmPassword: password })
    });
    console.log('Register Response:', regRes.message);

    // 2. Login
    console.log('\nLogging in...');
    const loginRes = await doFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    const token = loginRes.token;
    console.log('Login successful. Token received.');

    const headers = { Authorization: `Bearer ${token}` };

    // 3. Select Role
    console.log('\nSelecting role as owner...');
    const roleRes = await doFetch('/auth/select-role', { method: 'POST', headers, body: JSON.stringify({ role: 'owner' }) });
    console.log('Role Selection Response:', roleRes.message);
    
    // Update token
    headers.Authorization = `Bearer ${roleRes.token}`;

    // 4. Owner Dashboard
    console.log('\nFetching Owner Dashboard...');
    const dashboardRes = await doFetch('/owner/dashboard', { headers });
    console.log('Dashboard Response:', dashboardRes.message);

    // 5. Create Property
    console.log('\nCreating Property...');
    const propRes = await doFetch('/owner/properties', {
      method: 'POST', headers,
      body: JSON.stringify({ name: 'Test Villa', location: 'New York', rent: '5000', description: 'A beautiful test villa', status: 'Published' })
    });
    const propertyId = propRes.id;
    console.log(`Property created with ID: ${propertyId}`);

    // 6. Get Properties
    console.log('\nFetching Properties...');
    const getPropsRes = await doFetch('/owner/properties', { headers });
    console.log(`Fetched ${getPropsRes.length} properties.`);

    // 7. Appointments & Notifications
    console.log('\nFetching Appointments & Notifications...');
    const apptRes = await doFetch('/owner/appointments', { headers });
    console.log(`Fetched ${apptRes.length} appointments.`);

    const notifRes = await doFetch('/owner/notifications', { headers });
    console.log(`Fetched ${notifRes.length} notifications.`);

    // 8. Delete Property
    console.log(`\nDeleting Property ID: ${propertyId}...`);
    const delPropRes = await doFetch(`/owner/properties/${propertyId}`, { method: 'DELETE', headers });
    console.log('Delete Property Response:', delPropRes.message);

    console.log('\n--- All API Verification Tests Passed Successfully! ---');

  } catch (error) {
    if (error.status) {
      console.error('\n❌ API Test Failed:', error.status, error.data);
    } else {
      console.error('\n❌ Request Failed:', error);
    }
    process.exit(1);
  }
}

runTests();
