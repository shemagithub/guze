const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:5000/api/contactinfo';

async function testLegalContactInfoIntegration() {
  console.log('🧪 Testing Legal Page Contact Info Integration...\n');

  try {
    // Test 1: Get public contact info (what Legal page uses)
    console.log('1. Testing GET /api/contactinfo/public');
    const publicResponse = await fetch(`${BASE_URL}/public`);
    const publicData = await publicResponse.json();
    
    console.log('✅ Public contact info:', publicData.success ? 'SUCCESS' : 'FAILED');
    if (publicData.success) {
      console.log(`   Found ${publicData.data.length} active contact records`);
      publicData.data.forEach(contact => {
        console.log(`   - ${contact.contact_type}: ${contact.contact_value}`);
      });
    } else {
      console.log('❌ Error:', publicData.message);
    }

    // Test 2: Verify data structure matches what Legal page expects
    console.log('\n2. Testing data structure compatibility...');
    if (publicData.success && publicData.data.length > 0) {
      const contactMap = {};
      publicData.data.forEach(contact => {
        contactMap[contact.contact_type] = {
          value: contact.contact_value,
          display_name: contact.display_name,
          is_primary: contact.is_primary
        };
      });
      
      console.log('✅ Data transformation successful');
      console.log('   Transformed contact map:', Object.keys(contactMap));
      
      // Test specific fields that Legal page displays
      const requiredFields = ['email', 'phone', 'address', 'website'];
      const availableFields = requiredFields.filter(field => contactMap[field]);
      
      console.log(`   Available fields for Legal page: ${availableFields.join(', ')}`);
      console.log(`   Missing fields: ${requiredFields.filter(field => !contactMap[field]).join(', ')}`);
    }

    // Test 3: Test with sample data that Legal page would display
    console.log('\n3. Testing Legal page display logic...');
    if (publicData.success) {
      const contactMap = {};
      publicData.data.forEach(contact => {
        contactMap[contact.contact_type] = {
          value: contact.contact_value,
          display_name: contact.display_name,
          is_primary: contact.is_primary
        };
      });

      // Simulate Legal page contact display
      const displayFields = [
        { key: 'email', label: 'Main Contact' },
        { key: 'support_email', label: 'Support' },
        { key: 'sales_email', label: 'Sales' },
        { key: 'press_email', label: 'Press' },
        { key: 'address', label: 'Address' },
        { key: 'phone', label: 'Phone' },
        { key: 'emergency_contact', label: 'Emergency' },
        { key: 'business_hours', label: 'Business Hours' },
        { key: 'website', label: 'Website' }
      ];

      console.log('   Legal page would display:');
      displayFields.forEach(field => {
        if (contactMap[field.key]) {
          console.log(`   ✅ ${field.label}: ${contactMap[field.key].value}`);
        } else {
          console.log(`   ❌ ${field.label}: Not available`);
        }
      });
    }

    // Test 4: Test fallback behavior
    console.log('\n4. Testing fallback behavior...');
    if (publicData.success && publicData.data.length === 0) {
      console.log('   ⚠️  No contact data available - Legal page will show fallback info');
    } else {
      console.log('   ✅ Contact data available - Legal page will show real data');
    }

    console.log('\n🎉 Legal Contact Info integration test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testLegalContactInfoIntegration();
