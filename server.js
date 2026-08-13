require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { all } = require('./db');
const { processCalendarImage } = require('./visionPipeline');
require('./cron');

const app = express();
const port = Number(process.env.PORT || 3000);
const msuCalendarImage = path.join(__dirname, 'calendarMSU3.jpg');
let calendarRefreshPromise = null;
let lastCalendarRefreshAt = 0;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(__dirname));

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

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

if (require.main === module) {
  app.listen(port, () => {
    console.log(`ZapMind API listening on http://localhost:${port}`);
  });
}

module.exports = app;
