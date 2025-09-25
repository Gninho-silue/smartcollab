import fetch from 'node-fetch';

async function testTaskStatusEndpoint() {
  try {
    console.log('🧪 Testing task status endpoint...');

    const taskId = 'c4724c42-0ef3-4618-9a5b-bab0d0ea196a';
    const token = 'your-jwt-token-here'; // Remplacez par un vrai token

    const response = await fetch(`http://localhost:3001/api/tasks/${taskId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: 'in_progress' }),
    });

    console.log('📊 Response status:', response.status);
    console.log('📊 Response headers:', Object.fromEntries(response.headers.entries()));

    const responseText = await response.text();
    console.log('📊 Response body:', responseText);

    if (!response.ok) {
      console.log('❌ Request failed');
    } else {
      console.log('✅ Request successful');
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

testTaskStatusEndpoint();
