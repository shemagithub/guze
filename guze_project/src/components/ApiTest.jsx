import { useState } from 'react';
import { createUser, loginUser, sendVerificationCode, verifyCode } from '~api/userService.js';
import { API_BASE_URL, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const ApiTest = () => {
  const [testResults, setTestResults] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const testApiConnection = async () => {
    setIsLoading(true);
    const results = {};

    try {
      // Test 1: Create user
      const testUserData = {
        name: 'Test User',
        email: `test${Date.now()}@example.com`,
        phone: '+1234567890',
        password: 'testpassword123'
      };

      try {
        const createResponse = await createUser(testUserData);
        results.createUser = { success: true, data: createResponse };
      } catch (error) {
        results.createUser = { success: false, error: error.message };
      }

      // Test 2: Login
      try {
        const loginResponse = await loginUser(testUserData.email, testUserData.password);
        results.login = { success: true, data: loginResponse };
      } catch (error) {
        results.login = { success: false, error: error.message };
      }

      // Test 3: Send verification code
      try {
        const verificationResponse = await sendVerificationCode(testUserData.email);
        results.sendVerification = { success: true, data: verificationResponse };
      } catch (error) {
        results.sendVerification = { success: false, error: error.message };
      }

    } catch (error) {
      results.general = { success: false, error: error.message };
    }

    setTestResults(results);
    setIsLoading(false);
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">API Connection Test</h2>
      
      <button
        onClick={testApiConnection}
        disabled={isLoading}
        className="mb-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
      >
        {isLoading ? 'Testing...' : 'Test API Connection'}
      </button>

      {Object.keys(testResults).length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Test Results:</h3>
          
          {Object.entries(testResults).map(([testName, result]) => (
            <div key={testName} className="p-3 border rounded">
              <h4 className="font-medium capitalize">{testName.replace(/([A-Z])/g, ' $1')}</h4>
              {result.success ? (
                <div className="text-green-600">
                  ✅ Success
                  {result.data && (
                    <pre className="text-xs mt-1 bg-gray-100 p-2 rounded overflow-auto">
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  )}
                </div>
              ) : (
                <div className="text-red-600">
                  ❌ Failed: {result.error}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 bg-gray-100 rounded">
        <h4 className="font-medium mb-2">API Base URL:</h4>
        <code className="text-sm">${API_BASE_URL}</code>
      </div>
    </div>
  );
};

export default ApiTest;
