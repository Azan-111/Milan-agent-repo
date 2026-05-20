const crypto = require('crypto');

// Mocking sheets.js
const sheetsMock = {
  initSheets: async () => console.log('Mock: Sheets Initialized'),
  addDeal: async (client, amount, transactionId) => {
    console.log(`Mock: Adding Deal - Client: ${client}, Amount: ${amount}, ID: ${transactionId}`);
  },
  updateDashboard: async (amount) => {
    console.log(`Mock: Updating Dashboard with amount: ${amount}`);
  }
};

// Test function
async function testWebhook() {
  console.log('--- Starting Updated Webhook Logic Test ---');

  const payload = JSON.stringify({
    amount: '750.00',
    transactionId: 't-999888',
    reference: 'New Dental Clinic'
  });

  const secret = 'test-secret';
  const hmac = crypto.createHmac('sha256', secret);
  const signature = hmac.update(payload).digest('hex');

  console.log('Raw Payload:', payload);
  console.log('Generated Signature:', signature);

  // Simulate endpoint logic with raw body
  const processWebhook = async (rawBody, headers) => {
    const receivedSignature = headers['x-payoneer-signature'];

    // Manual verification check using raw body
    const checkHmac = crypto.createHmac('sha256', secret);
    const expectedDigest = checkHmac.update(rawBody).digest('hex');

    if (receivedSignature !== expectedDigest) {
      console.log('Test Failed: Signature mismatch');
      return;
    }

    console.log('Test Passed: Signature verified with raw body');

    const body = JSON.parse(rawBody);
    const amount = body.amount;
    const transactionId = body.transactionId;
    const reference = body.reference;

    await sheetsMock.addDeal(reference, amount, transactionId);
    await sheetsMock.updateDashboard(amount);
  };

  await processWebhook(payload, { 'x-payoneer-signature': signature });

  console.log('--- Updated Webhook Logic Test Complete ---');
}

testWebhook();
