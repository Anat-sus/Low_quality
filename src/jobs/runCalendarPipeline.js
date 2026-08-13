require('dotenv').config();

const { runMonthlyPipeline } = require('../services/calendarCronService');

runMonthlyPipeline()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Calendar pipeline failed:', error);
    process.exit(1);
  });
