const express = require('express');
const crypto = require('crypto');
const sheets = require('./sheets');
require('dotenv').config();

const app = express();

// Use raw body for signature verification
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));

function verifyPayoneerSignature(req) {
  const secret = process.env.PAYONEER_WEBHOOK_SECRET;
  const signature = req.headers['x-payoneer-signature'] || req.headers['x-signature'];

  if (!signature || !secret || !req.rawBody) return false;

  const hmac = crypto.createHmac('sha256', secret);
  const digest = hmac.update(req.rawBody).digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(digest, 'hex'));
  } catch (e) {
    return false;
  }
}

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

app.post('/payoneer', async (req, res) => {
  if (process.env.PAYONEER_WEBHOOK_SECRET && !verifyPayoneerSignature(req)) {
    return res.status(401).send('Invalid signature');
  }

  // Payoneer Checkout payload typically has amount and transactionId at top level or in transaction object
  // Based on docs: { amount: "9.99", transactionId: "t-..." }
  const amount = req.body.amount || req.body.transaction?.amount;
  const transactionId = req.body.transactionId || req.body.transaction?.transactionId || req.body.shortId;
  const reference = req.body.reference || req.body.transaction?.reference;

  if (!amount || !transactionId) {
    return res.status(400).send('Missing required fields');
  }

  try {
    await sheets.addDeal(reference, amount, transactionId);
    await sheets.updateDashboard(amount);
    res.status(200).send('Webhook processed');
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).send('Internal Server Error');
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  try {
    await sheets.initSheets();
    console.log('Google Sheets initialized');
  } catch (error) {
    console.error('Failed to initialize sheets:', error);
  }
});
