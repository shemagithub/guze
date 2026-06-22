const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:5000/api/contactinfo';

async function testContactInfoAPI() {
  console.log('🧪 Testing Contact Info API...\n');

  try {
    // Test 1: Get all contact info
    console.log('1. Testing GET /api/contactinfo');
    const getAllResponse = await fetch(`${BASE_URL}`);
    const getAllData = await getAllResponse.json();
    console.log('✅ Get all contact info:', getAllData.success ? 'SUCCESS' : 'FAILED');
    if (getAllData.success) {
      console.log(`   Found ${getAllData.data.length} contact records`);
    }

    // Test 2: Get contact info by type
    console.log('\n2. Testing GET /api/contactinfo/type/email');
    const getByTypeResponse = await fetch(`${BASE_URL}/type/email`);
    const getByTypeData = await getByTypeResponse.json();
    console.log('✅ Get contact by type:', getByTypeData.success ? 'SUCCESS' : 'FAILED');
    if (getByTypeData.success) {
      console.log(`   Email: ${getByTypeData.data.contact_value}`);
    }

    // Test 3: Update contact info
    console.log('\n3. Testing PUT /api/contactinfo/bulk/update');
    const updateData = {
      contactInfo: {
        email: {
          value: 'updated@guze.com',
          display_name: 'Updated Main Email',
          is_primary: true,
          is_active: true
        },
        phone: {
          value: '+1 (555) 999-8888',
          display_name: 'Updated Main Phone',
          is_primary: true,
          is_active: true
        }
      }
    };

    const updateResponse = await fetch(`${BASE_URL}/bulk/update`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updateData)
    });
    const updateResult = await updateResponse.json();
    console.log('✅ Bulk update contact info:', updateResult.success ? 'SUCCESS' : 'FAILED');

    // Test 4: Verify updates
    console.log('\n4. Verifying updates...');
    const verifyResponse = await fetch(`${BASE_URL}`);
    const verifyData = await verifyResponse.json();
    if (verifyData.success) {
      const emailContact = verifyData.data.find(c => c.contact_type === 'email');
      const phoneContact = verifyData.data.find(c => c.contact_type === 'phone');
      console.log(`   Updated email: ${emailContact?.contact_value}`);
      console.log(`   Updated phone: ${phoneContact?.contact_value}`);
    }

    // Test 5: Create new contact info
    console.log('\n5. Testing POST /api/contactinfo (create new)');
    const newContactData = {
      contact_type: 'test_contact',
      contact_value: 'test@example.com',
      display_name: 'Test Contact',
      is_primary: false,
      is_active: true,
      sort_order: 99
    };

    const createResponse = await fetch(`${BASE_URL}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(newContactData)
    });
    const createResult = await createResponse.json();
    console.log('✅ Create new contact:', createResult.success ? 'SUCCESS' : 'FAILED');

    // Test 6: Update specific contact by ID
    if (createResult.success && createResult.data?.id) {
      console.log('\n6. Testing PUT /api/contactinfo/:id');
      const updateSpecificData = {
        contact_value: 'updated-test@example.com',
        display_name: 'Updated Test Contact'
      };

      const updateSpecificResponse = await fetch(`${BASE_URL}/${createResult.data.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateSpecificData)
      });
      const updateSpecificResult = await updateSpecificResponse.json();
      console.log('✅ Update specific contact:', updateSpecificResult.success ? 'SUCCESS' : 'FAILED');
    }

    // Test 7: Delete contact info
    if (createResult.success && createResult.data?.id) {
      console.log('\n7. Testing DELETE /api/contactinfo/:id');
      const deleteResponse = await fetch(`${BASE_URL}/${createResult.data.id}`, {
        method: 'DELETE'
      });
      const deleteResult = await deleteResponse.json();
      console.log('✅ Delete contact:', deleteResult.success ? 'SUCCESS' : 'FAILED');
    }

    console.log('\n🎉 Contact Info API tests completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the tests
testContactInfoAPI();
