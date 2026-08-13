const path = require('path');
const cron = require('node-cron');
const { processCalendarImage } = require('./calendarVisionService');

const projectRoot = path.resolve(__dirname, '../..');

function getCalendarImagePaths() {
  return (process.env.CALENDAR_IMAGE_URLS || './public/calendarMSU3.jpg')
    .split(',')
    .map((imagePath) => imagePath.trim())
    .filter(Boolean)
    .filter((imagePath) => !/^https?:\/\//i.test(imagePath))
    .map((imagePath) => path.resolve(projectRoot, imagePath));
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

cron.schedule('0 3 1 * *', runMonthlyPipeline, {
  timezone: 'Asia/Bangkok'
});
console.log('ZapMind calendar pipeline scheduled for 03:00 on day 1 of every month.');

module.exports = {
  getCalendarImagePaths,
  runMonthlyPipeline
};
