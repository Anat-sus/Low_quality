const path = require('path');
const cron = require('node-cron');
const { processCalendarImage } = require('./visionPipeline');

function getCalendarImagePaths() {
  return (process.env.CALENDAR_IMAGE_URLS || './calendarMSU3.jpg')
    .split(',')
    .map((imagePath) => imagePath.trim())
    .filter(Boolean)
    .filter((imagePath) => !/^https?:\/\//i.test(imagePath))
    .map((imagePath) => path.resolve(__dirname, imagePath));
}

async function runMonthlyPipeline() {
  const imagePaths = getCalendarImagePaths();

  if (!imagePaths.length) {
    console.warn('No local calendar images configured; pipeline skipped.');
    return [];
  }

  const results = [];

  for (const imagePath of imagePaths) {
    try {
      const result = await processCalendarImage(imagePath);
      results.push(result);
      console.log(`Calendar image processed: ${imagePath} (${result.insertedOrUpdated} events)`);
    } catch (error) {
      console.error(`Calendar image pipeline failed for ${imagePath}:`, error.message);
    }
  }

  return results;
}

cron.schedule('0 3 1 * *', runMonthlyPipeline, { timezone: 'Asia/Bangkok' });
console.log('ZapMind calendar pipeline scheduled for 03:00 on day 1 of every month.');

if (require.main === module && process.env.RUN_PIPELINE_NOW === 'true') {
  runMonthlyPipeline();
}

module.exports = {
  getCalendarImagePaths,
  runMonthlyPipeline
};
