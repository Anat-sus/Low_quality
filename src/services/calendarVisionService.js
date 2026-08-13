require('dotenv').config();

const fs = require('fs/promises');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');
const { run } = require('../config/db');

const VISION_SYSTEM_PROMPT = "You are an academic calendar parser. Read the university calendar image and extract key events like Midterm Exams, Final Exams, and Commencement Day. Return ONLY a valid JSON array of objects with keys: uni_name (string, e.g., 'มมส.' or 'ราชภัฏฯ'), event_type (string, e.g., 'midterm', 'final', 'commencement'), start_date (YYYY-MM-DD), end_date (YYYY-MM-DD).";

function getMimeType(imagePath) {
  const extension = path.extname(imagePath).toLowerCase();
  const mimeTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif'
  };

  return mimeTypes[extension] || 'image/jpeg';
}

function parseJsonResponse(text) {
  const cleaned = String(text)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');
  const parsed = JSON.parse(cleaned);

  if (!Array.isArray(parsed)) {
    throw new Error('Gemini response must be a JSON array');
  }

  return parsed;
}

function validateEvent(event) {
  const validEventTypes = ['midterm', 'final', 'commencement'];
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  return event
    && typeof event.uni_name === 'string'
    && validEventTypes.includes(event.event_type)
    && datePattern.test(event.start_date)
    && datePattern.test(event.end_date);
}

async function extractDataWithVision(imagePath) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is required for vision extraction');
  }

  const imageBuffer = await fs.readFile(imagePath);
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const configuredModel = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const models = [...new Set([
    configuredModel,
    'gemini-flash-latest',
    'gemini-3-flash-preview',
    'gemini-3.5-flash'
  ])];
  let lastError;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{
          role: 'user',
          parts: [
            { text: VISION_SYSTEM_PROMPT },
            {
              inlineData: {
                mimeType: getMimeType(imagePath),
                data: imageBuffer.toString('base64')
              }
            }
          ]
        }],
        config: {
          responseMimeType: 'application/json'
        }
      });

      return parseJsonResponse(response.text);
    } catch (error) {
      lastError = error;

      if (!String(error.message).includes('404')) {
        throw error;
      }
    }
  }

  throw lastError;
}

async function upsertCalendarData(extractedEvents) {
  if (!Array.isArray(extractedEvents)) {
    throw new Error('Extracted calendar data must be an array');
  }

  for (const event of extractedEvents) {
    if (!validateEvent(event)) {
      throw new Error(`Invalid calendar event: ${JSON.stringify(event)}`);
    }

    await run(`
      INSERT INTO master_university_calendar
        (uni_name, event_type, start_date, end_date)
      VALUES (?, ?, ?, ?)
      ON CONFLICT (uni_name, event_type, start_date, end_date)
      DO UPDATE SET
        uni_name = excluded.uni_name,
        event_type = excluded.event_type,
        start_date = excluded.start_date,
        end_date = excluded.end_date
    `, [
      event.uni_name,
      event.event_type,
      event.start_date,
      event.end_date
    ]);
  }

  return { insertedOrUpdated: extractedEvents.length };
}

async function processCalendarImage(imagePath) {
  if (!imagePath || typeof imagePath !== 'string') {
    throw new Error('imagePath is required');
  }

  const extractedEvents = await extractDataWithVision(imagePath);
  const databaseResult = await upsertCalendarData(extractedEvents);

  return {
    imagePath,
    events: extractedEvents,
    ...databaseResult
  };
}

module.exports = {
  VISION_SYSTEM_PROMPT,
  extractDataWithVision,
  upsertCalendarData,
  processCalendarImage
};
