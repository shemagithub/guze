// Test script for company settings API
import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:5000/api/company-settings';

// Test data
const testSettings = {
  company_name: 'GUZE Test',
  founded_year: '2020',
  company_description: 'Test company description',
  mission_statement: 'Test mission statement',
  vision_statement: 'Test vision statement'
};

const testContactInfo = {
  email: 'test@guze.com',
  phone: '+1 (555) 123-4567',
  website: 'https://guze.com',
  business_hours: 'Mon-Fri: 9AM-6PM',
  address: '123 Test Street, Test City, TC 12345'
};

const testSocialMedia = {
  whatsapp: { url: 'https://wa.me/1234567890', username: '@guze_test', display_name: 'GUZE Test' },
  instagram: { url: 'https://instagram.com/guze_test', username: '@guze_test', display_name: 'GUZE Test' }
};

async function testCompanySettingsAPI() {
  console.log('🧪 Testing Company Settings API...\n');

  try {
    // Test 1: Get company profile
    console.log('1. Testing GET /profile...');
    const profileResponse = await fetch(`${API_BASE_URL}/profile`);
    const profileData = await profileResponse.json();
    console.log('✅ Profile loaded:', profileData.success ? 'Success' : 'Failed');
    console.log('   Data keys:', Object.keys(profileData.data || {}));

    // Test 2: Update company settings
    console.log('\n2. Testing PUT /settings...');
    const settingsResponse = await fetch(`${API_BASE_URL}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: testSettings })
    });
    const settingsData = await settingsResponse.json();
    console.log('✅ Settings updated:', settingsData.success ? 'Success' : 'Failed');

    // Test 3: Update contact info
    console.log('\n3. Testing PUT /contact...');
    const contactResponse = await fetch(`${API_BASE_URL}/contact`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contactInfo: testContactInfo })
    });
    const contactData = await contactResponse.json();
    console.log('✅ Contact info updated:', contactData.success ? 'Success' : 'Failed');

    // Test 4: Update social media
    console.log('\n4. Testing PUT /social-media...');
    const socialResponse = await fetch(`${API_BASE_URL}/social-media`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ socialMedia: testSocialMedia })
    });
    const socialData = await socialResponse.json();
    console.log('✅ Social media updated:', socialData.success ? 'Success' : 'Failed');

    // Test 5: Get team members
    console.log('\n5. Testing GET /team...');
    const teamResponse = await fetch(`${API_BASE_URL}/team`);
    const teamData = await teamResponse.json();
    console.log('✅ Team members loaded:', teamData.success ? 'Success' : 'Failed');
    console.log('   Team members count:', teamData.data?.length || 0);

    console.log('\n🎉 All tests completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testCompanySettingsAPI();
