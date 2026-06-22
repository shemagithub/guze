const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:5000/api/contactinfo';

async function testContactInfoFix() {
  console.log('🧪 Testing Contact Info Fix...\n');

  try {
    // Test with problematic data that was causing the error
    const testData = {
      contactInfo: {
        email: {
          value: 'test@example.com',
          display_name: 'Test Email',
          is_primary: true,
          is_active: true
        },
        phone: {
          value: '+1234567890',
          display_name: 'Test Phone',
          is_primary: false,
          is_active: true
        },
        // Test with undefined values
        website: {
          value: 'https://test.com',
          display_name: undefined, // This was causing the error
          is_primary: undefined,
          is_active: undefined
        },
        // Test with empty values
        address: {
          value: '',
          display_name: 'Empty Address',
          is_primary: false,
          is_active: true
        }
      }
    };

    console.log('1. Testing bulk update with mixed data...');
    const response = await fetch(`${BASE_URL}/bulk/update`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData)
    });

    const result = await response.json();
    console.log('✅ Bulk update result:', result.success ? 'SUCCESS' : 'FAILED');
    if (!result.success) {
      console.log('❌ Error:', result.message);
    }

    // Test 2: Get all contact info to verify
    console.log('\n2. Verifying updated data...');
    const getAllResponse = await fetch(`${BASE_URL}`);
    const getAllData = await getAllResponse.json();
    
    if (getAllData.success) {
      console.log('✅ Retrieved contact info successfully');
      getAllData.data.forEach(contact => {
        console.log(`   ${contact.contact_type}: ${contact.contact_value}`);
      });
    }

    console.log('\n🎉 Contact Info fix test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testContactInfoFix();
