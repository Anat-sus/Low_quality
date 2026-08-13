require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { all, run } = require('./src/config/db');
const { processCalendarImage } = require('./src/services/calendarVisionService');
const { analyzeMenuData, analyzeMenuImage } = require('./src/services/menuVisionService');
require('./src/services/calendarCronService');

const app = express();
const port = Number(process.env.PORT || 3000);
const publicDirectory = path.join(__dirname, 'public');
const msuCalendarImage = path.join(publicDirectory, 'calendarMSU3.jpg');
const restaurantMenuImage = path.join(publicDirectory, 'menu.jpg');
let menuAnalysisCache = null;
let calendarRefreshPromise = null;
let lastCalendarRefreshAt = 0;

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use((req, res, next) => {
  if (req.path === '/app.js' || req.path === '/index.html') {
    res.set('Cache-Control', 'no-store');
  }
  next();
});
app.use(express.static(publicDirectory));
app.get('/', (_req, res) => {
  res.sendFile(path.join(publicDirectory, 'index.html'));
});

function formatEvents(events, source) {
  return events.map((item) => ({
    ...item,
    institution: item.uni_name,
    event: item.event_type,
    date: item.start_date === item.end_date
      ? item.start_date
      : `${item.start_date} - ${item.end_date}`,
    source
  }));
}

async function queryCalendarEvents(activeOnly = true) {
  const whereClause = activeOnly ? "WHERE end_date >= date('now')" : '';

  return all(`
    SELECT id, uni_name, event_type, start_date, end_date
    FROM master_university_calendar
    ${whereClause}
    ORDER BY start_date ASC, uni_name ASC
  `);
}

async function refreshCalendarFromImage(force = false) {
  const refreshCooldown = 5 * 60 * 1000;

  if (!force && Date.now() - lastCalendarRefreshAt < refreshCooldown) {
    return null;
  }

  if (!calendarRefreshPromise) {
    calendarRefreshPromise = processCalendarImage(msuCalendarImage)
      .then((result) => {
        lastCalendarRefreshAt = Date.now();
        return result;
      })
      .finally(() => {
        calendarRefreshPromise = null;
      });
  }

  return calendarRefreshPromise;
}

function toBangkokDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

function addDays(dateText, amount) {
  const date = new Date(`${dateText}T00:00:00+07:00`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function buildPrediction(calendarEvents, targetDate = addDays(toBangkokDate(), 1)) {
  const eventLabels = {
    midterm: 'สอบกลางภาค',
    final: 'สอบปลายภาค',
    commencement: 'พิธีพระราชทานปริญญาบัตร'
  };
  const dailyEvents = calendarEvents.filter((event) => {
    return event.start_date <= targetDate && event.end_date >= targetDate;
  });
  const upcomingEvent = calendarEvents.find((event) => event.start_date > targetDate);
  const eventTypes = dailyEvents.map((event) => event.event_type);
  const hasExam = eventTypes.some((type) => type === 'midterm' || type === 'final');
  const hasCommencement = eventTypes.includes('commencement');
  const traffic = hasCommencement ? 'High' : hasExam ? 'High' : upcomingEvent ? 'Medium' : 'Low';
  const dailyEventText = dailyEvents
    .map((event) => eventLabels[event.event_type] || event.event_type)
    .join(', ');
  const nextEventText = upcomingEvent
    ? `${eventLabels[upcomingEvent.event_type] || upcomingEvent.event_type} วันที่ ${upcomingEvent.start_date}`
    : '';

  let situationSummary = `วันที่วิเคราะห์ ${targetDate}: `;
  let operationalAdvice;
  let inventoryAdvice;
  let actions;

  if (dailyEvents.length) {
    situationSummary += `ตรงกับช่วง${dailyEventText}ของ มมส. คาดว่าลูกค้าจะหนาแน่นก่อนเข้าสอบ ช่วงพัก และหลังสอบ`;
    operationalAdvice = hasCommencement
      ? 'เพิ่มพนักงานรับออเดอร์และครัว เน้นช่วงเช้า เที่ยง และหลังพิธี พร้อมจัดจุดรับอาหารกลับบ้านให้ชัดเจน'
      : 'เพิ่มพนักงานช่วง 07:00-09:00, 11:00-13:00 และ 16:00-20:00 เพื่อลดคิวในช่วงก่อนและหลังสอบ';
    inventoryAdvice = hasCommencement
      ? 'เตรียมอาหารชุด เมนูสำหรับครอบครัว เครื่องดื่ม และบรรจุภัณฑ์มากกว่าวันปกติ'
      : 'เพิ่มเมนูทำเร็ว ข้าวกล่อง กาแฟ เครื่องดื่มชูกำลัง ไข่ เนื้อสัตว์ ข้าว และบรรจุภัณฑ์';
    actions = [
      'เพิ่มสต๊อกวัตถุดิบหลักก่อนเปิดร้าน',
      'เตรียมเมนูทำเร็วและข้าวกล่องล่วงหน้า',
      'เพิ่มพนักงานในช่วงก่อนและหลังเวลาสอบ',
      'ติดตามยอดขายรายชั่วโมงและปรับการเตรียมอาหารระหว่างวัน'
    ];
  } else {
    situationSummary += nextEventText
      ? `ไม่มีกิจกรรมการศึกษาที่ตรงกับวันนี้ กิจกรรมถัดไปคือ${nextEventText}`
      : 'ไม่พบกิจกรรมการศึกษาที่ตรงกับวันนี้หรือกิจกรรมถัดไปในปฏิทิน';
    operationalAdvice = 'ใช้จำนวนพนักงานตามวันปกติ และเตรียมตารางกำลังคนล่วงหน้าสำหรับกิจกรรมการศึกษาครั้งถัดไป';
    inventoryAdvice = 'เตรียมสต๊อกตามค่าเฉลี่ยรายวัน ไม่ควรเพิ่มวัตถุดิบจำนวนมากจนเสี่ยงเหลือทิ้ง';
    actions = upcomingEvent
      ? [
        `ตรวจสอบแผนร้านก่อน${nextEventText}`,
        'คำนวณวัตถุดิบเพิ่มตามยอดขายช่วงกิจกรรมครั้งก่อน',
        'จัดตารางพนักงานล่วงหน้า'
      ]
      : [
        'ใช้แผนกำลังคนและสต๊อกของวันปกติ',
        'ตรวจสอบปฏิทินฉบับล่าสุดเมื่อมหาวิทยาลัยประกาศข้อมูลใหม่'
      ];
  }

  return {
    analysis_date: targetDate,
    matching_events: dailyEvents,
    next_event: upcomingEvent || null,
    situation_summary: situationSummary,
    customer_traffic_prediction: traffic,
    operational_advice: operationalAdvice,
    menu_and_inventory_advice: inventoryAdvice,
    recommended_actions: actions
  };
}

app.all('/api/v1/predict-demand', async (req, res) => {
  try {
    const requestedDate = req.body?.target_date || req.query.target_date;
    const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate || '')
      ? requestedDate
      : addDays(toBangkokDate(), 1);
    let calendarEvents = Array.isArray(req.body?.calendar_events)
      ? req.body.calendar_events
      : [];

    if (!calendarEvents.length) {
      calendarEvents = formatEvents(await queryCalendarEvents(true), 'database');
    }

    if (!calendarEvents.length) {
      try {
        await refreshCalendarFromImage();
        calendarEvents = formatEvents(await queryCalendarEvents(true), 'image');
      } catch (imageError) {
        console.error('Calendar image analysis failed:', imageError.message);
      }
    }

    res.status(200).json(buildPrediction(calendarEvents, targetDate));
  } catch (error) {
    console.error('Demand prediction failed:', error);
    res.status(500).json({ error: 'PREDICTION_FAILED' });
  }
});

app.get('/api/calendar/active-events', async (req, res) => {
  try {
    let source = 'database';
    let events = await queryCalendarEvents(true);

    if (!events.length) {
      try {
        await refreshCalendarFromImage();
        events = await queryCalendarEvents(true);
        source = 'image';
      } catch (imageError) {
        console.error('MSU calendar image fallback failed:', imageError.message);
      }
    }

    const formattedEvents = formatEvents(events, source);

    res.status(200).json({
      count: formattedEvents.length,
      source,
      image: source === 'image' ? 'calendarMSU3.jpg' : null,
      events: formattedEvents,
      university_calendar: formattedEvents,
      local_events: []
    });
  } catch (error) {
    console.error('Calendar query failed:', error);
    res.status(500).json({ error: 'CALENDAR_QUERY_FAILED' });
  }
});

app.post('/api/calendar/refresh-from-image', async (_req, res) => {
  try {
    const result = await refreshCalendarFromImage(true);
    const events = formatEvents(await queryCalendarEvents(false), 'image');

    res.status(200).json({
      source: 'image',
      image: 'calendarMSU3.jpg',
      inserted_or_updated: result.insertedOrUpdated,
      count: events.length,
      events
    });
  } catch (error) {
    console.error('Forced calendar image refresh failed:', error);
    res.status(500).json({
      error: 'CALENDAR_IMAGE_ANALYSIS_FAILED',
      message: error.message
    });
  }
});

function sendMenuAnalysis(res, analysis, source) {
  const menuCount = analysis.categories.reduce((total, category) => {
    return total + category.items.length;
  }, 0);

  res.status(200).json({
    ...analysis,
    menu_count: menuCount,
    category_count: analysis.categories.length,
    source
  });
}

app.get('/api/menu/analyze', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1';

    if (!menuAnalysisCache || forceRefresh) {
      menuAnalysisCache = await analyzeMenuImage(restaurantMenuImage);
    }

    sendMenuAnalysis(res, menuAnalysisCache, 'menu.jpg');
  } catch (error) {
    console.error('Menu image analysis failed:', error.message);
    res.status(500).json({
      error: 'MENU_IMAGE_ANALYSIS_FAILED',
      message: error.message
    });
  }
});

app.post('/api/menu/analyze-upload', async (req, res) => {
  try {
    const { image, mime_type: mimeType = 'image/jpeg', file_name: fileName = 'uploaded-menu' } = req.body || {};

    if (!/^image\/(jpeg|png|webp)$/.test(mimeType)) {
      return res.status(400).json({
        error: 'UNSUPPORTED_IMAGE_TYPE',
        message: 'รองรับเฉพาะไฟล์ JPG, PNG และ WEBP'
      });
    }

    if (!image || typeof image !== 'string') {
      return res.status(400).json({
        error: 'IMAGE_REQUIRED',
        message: 'กรุณาเลือกรูปภาพเมนู'
      });
    }

    const analysis = await analyzeMenuData(image, mimeType);
    menuAnalysisCache = analysis;
    sendMenuAnalysis(res, analysis, fileName);
  } catch (error) {
    console.error('Uploaded menu image analysis failed:', error.message);
    res.status(500).json({
      error: 'MENU_IMAGE_ANALYSIS_FAILED',
      message: error.message
    });
  }
});

async function getTodaySales(_req, res) {
  try {
    const orders = await all(`
      SELECT id, menu_name, quantity, unit_price, unit_cost, sold_at
      FROM sales_orders
      WHERE date(sold_at) = date('now', 'localtime')
      ORDER BY sold_at DESC, id DESC
    `);
    const summary = orders.reduce((result, order) => {
      result.sales += order.quantity * order.unit_price;
      result.cost += order.quantity * order.unit_cost;
      result.item_count += order.quantity;
      return result;
    }, { sales: 0, cost: 0, item_count: 0 });

    res.status(200).json({
      orders,
      sales: orders,
      summary: {
        ...summary,
        profit: summary.sales - summary.cost,
        order_count: orders.length
      }
    });
  } catch (error) {
    console.error('Today sales query failed:', error);
    res.status(500).json({
      error: 'SALES_QUERY_FAILED',
      message: 'ไม่สามารถโหลดข้อมูลการขายวันนี้ได้'
    });
  }
}

app.get('/api/orders/today', getTodaySales);
app.get('/api/sales', getTodaySales);

async function createSale(req, res) {
  try {
    const menuName = String(req.body?.menu_name || '').trim();
    const quantity = Number(req.body?.quantity);
    const unitPrice = Number(req.body?.unit_price);
    const analyzedMenu = menuAnalysisCache?.categories
      ?.flatMap((category) => category.items)
      .find((item) => item.name === menuName);

    if (!menuName || menuName.length > 120) {
      return res.status(400).json({ message: 'กรุณาเลือกเมนูที่ขาย' });
    }

    if (!analyzedMenu) {
      return res.status(400).json({
        message: 'เมนูนี้ไม่มีอยู่ในข้อมูลหน้าวิเคราะห์เมนู กรุณาเลือกเมนูจากรายการ'
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'จำนวนที่ขายต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป' });
    }

    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return res.status(400).json({ message: 'ราคาขายต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป' });
    }

    const result = await run(`
      INSERT INTO sales_orders (menu_name, quantity, unit_price, unit_cost)
      VALUES (?, ?, ?, 0)
    `, [menuName, quantity, unitPrice]);

    res.status(201).json({
      id: result.lastID,
      menu_name: menuName,
      quantity,
      unit_price: unitPrice
    });
  } catch (error) {
    console.error('Order creation failed:', error);
    res.status(500).json({
      error: 'ORDER_CREATE_FAILED',
      message: 'ไม่สามารถบันทึกข้อมูลการขายได้'
    });
  }
}

app.post('/api/orders', createSale);
app.post('/api/sales', createSale);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

if (require.main === module) {
  app.listen(port, () => {
    console.log(`ZapMind API listening on http://localhost:${port}`);
  });
}

module.exports = app;
