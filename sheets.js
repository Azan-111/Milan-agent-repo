const { GoogleSpreadsheet } = require('google-spreadsheet');
const { JWT } = require('google-auth-library');
require('dotenv').config();

const jwt = new JWT({
  email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
  key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEETS_ID, jwt);

async function initSheets() {
  await doc.loadInfo();

  // Dashboard tab - B1=Today_Revenue, B2=Leads_Sent_Today, B3=Status
  let dashboard = doc.sheetsByTitle['Dashboard'];
  if (!dashboard) {
    dashboard = await doc.addSheet({ title: 'Dashboard', rowCount: 10, columnCount: 5 });
  }

  await dashboard.loadCells('B1:B3');
  const b1 = dashboard.getCellByA1('B1');
  const b2 = dashboard.getCellByA1('B2');
  const b3 = dashboard.getCellByA1('B3');

  if (b1.value === null) b1.value = 0;
  if (b2.value === null) b2.value = 0;
  if (b3.value === null) b3.value = 'ACTIVE';
  await dashboard.saveUpdatedCells();

  // Outreach_Queue tab
  let outreach = doc.sheetsByTitle['Outreach_Queue'];
  if (!outreach) {
    await doc.addSheet({
      title: 'Outreach_Queue',
      headerValues: ['Email', 'Clinic', 'Phone', 'Services', 'Pain_Point', 'Status', 'Reply_Date']
    });
  }

  // Deals tab
  let deals = doc.sheetsByTitle['Deals'];
  if (!deals) {
    await doc.addSheet({
      title: 'Deals',
      headerValues: ['Client', 'Amount', 'Payoneer_ID', 'Date']
    });
  }
}

async function addDeal(client, amount, transactionId) {
  await doc.loadInfo();
  const deals = doc.sheetsByTitle['Deals'];
  await deals.addRow({
    Client: client || 'Unknown',
    Amount: amount,
    Payoneer_ID: transactionId,
    Date: new Date().toISOString()
  });
}

async function updateDashboard(amount) {
  await doc.loadInfo();
  const dashboard = doc.sheetsByTitle['Dashboard'];
  await dashboard.loadCells('B1:B3');

  const b1 = dashboard.getCellByA1('B1');
  const b3 = dashboard.getCellByA1('B3');

  const currentRevenue = parseFloat(b1.value) || 0;
  const newRevenue = currentRevenue + parseFloat(amount);

  b1.value = newRevenue;

  if (newRevenue >= 1500) {
    b3.value = 'CAPPED';
    console.log("Daily cap hit");
  }

  await dashboard.saveUpdatedCells();
}

module.exports = {
  initSheets,
  addDeal,
  updateDashboard
};
