require('dotenv').config();

const fs = require('fs/promises');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const MENU_PROMPT = `คุณเป็นผู้ช่วยอ่านรูปภาพเมนูร้านอาหารไทย อ่านรายการอาหารและเครื่องดื่มทั้งหมดที่เห็นชัดจากภาพ ห้ามแต่งรายการที่ไม่มีในภาพ ตอบเป็น JSON เท่านั้นตามรูปแบบ:
{
  "restaurant_name": "ชื่อร้านถ้ามี หรือ ร้านอาหาร",
  "summary": "คำอธิบายเมนูโดยรวมแบบสั้นสำหรับเจ้าของร้าน",
  "categories": [
    {
      "name": "ชื่อหมวดหมู่ภาษาไทย",
      "items": [
        {
          "name": "ชื่อเมนู",
          "price": "ราคา เช่น 50 บาท หรือ ไม่พบราคา",
          "description": "รายละเอียดที่เห็นในภาพ หรือข้อความสั้นจากชื่อเมนู"
        }
      ]
    }
  ]
}`;

function parseJsonResponse(text) {
  const cleaned = String(text)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');

  return JSON.parse(cleaned);
}

function validateMenu(data) {
  if (!data || !Array.isArray(data.categories)) {
    throw new Error('ผลวิเคราะห์เมนูไม่มีหมวดหมู่');
  }

  const categories = data.categories
    .map((category) => ({
      name: String(category.name || 'เมนูอื่น ๆ').trim(),
      items: Array.isArray(category.items)
        ? category.items
          .filter((item) => item && item.name)
          .map((item) => ({
            name: String(item.name).trim(),
            price: String(item.price || 'ไม่พบราคา').trim(),
            description: String(item.description || '').trim()
          }))
        : []
    }))
    .filter((category) => category.items.length);

  if (!categories.length) {
    throw new Error('ไม่พบรายการอาหารในรูปภาพเมนู');
  }

  return {
    restaurant_name: String(data.restaurant_name || 'ร้านอาหาร').trim(),
    summary: String(data.summary || `พบเมนูทั้งหมด ${categories.reduce((sum, category) => sum + category.items.length, 0)} รายการ`).trim(),
    categories
  };
}

async function analyzeMenuData(image, mimeType = 'image/jpeg') {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is required');
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-flash-latest',
    contents: [{
      role: 'user',
      parts: [
        { text: MENU_PROMPT },
        {
          inlineData: {
            mimeType,
            data: Buffer.isBuffer(image) ? image.toString('base64') : image
          }
        }
      ]
    }],
    config: {
      responseMimeType: 'application/json'
    }
  });

  return validateMenu(parseJsonResponse(response.text));
}

async function analyzeMenuImage(imagePath) {
  const image = await fs.readFile(imagePath);
  const mimeType = path.extname(imagePath).toLowerCase() === '.png'
    ? 'image/png'
    : 'image/jpeg';

  return analyzeMenuData(image, mimeType);
}

module.exports = {
  analyzeMenuData,
  analyzeMenuImage
};
