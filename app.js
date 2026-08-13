const stock = [
  { icon: '🥩', name: 'หมูสับ', meta: 'เหลือ 2.5 กก. / ขั้นต่ำ 5 กก.', width: '35%', color: 'bg-chili' },
  { icon: '🌿', name: 'ใบกะเพรา', meta: 'เหลือ 1 กก. / ขั้นต่ำ 2 กก.', width: '48%', color: 'bg-green-500' },
  { icon: '🥚', name: 'ไข่ไก่', meta: 'เหลือ 18 ฟอง / ขั้นต่ำ 30 ฟอง', width: '60%', color: 'bg-lime' }
];

const inventory = [
  ['หมูสับ', '2.5 กก.', 'ต้องเติม', 'bg-coral'],
  ['ใบกะเพรา', '1 กก.', 'ต้องเติม', 'bg-yellow-400'],
  ['ไข่ไก่', '18 ฟอง', 'ปกติ', 'bg-green-400'],
  ['ข้าวหอมมะลิ', '12 กก.', 'ปกติ', 'bg-green-400'],
  ['น้ำมันพืช', '4 ลิตร', 'ใกล้หมดอายุ', 'bg-coral']
];

const orders = [
  ['#0126', 'กะเพราหมูกรอบ + ไข่ดาว', '฿75', 'เสร็จแล้ว', 'bg-mint text-green-700'],
  ['#0125', 'ก๋วยเตี๋ยวต้มยำ 2 ชาม', '฿120', 'กำลังทำ', 'bg-yellow-100 text-yellow-700'],
  ['#0124', 'ชาไทยเย็น x 3', '฿105', 'เสร็จแล้ว', 'bg-mint text-green-700'],
  ['#0123', 'ข้าวผัดกุ้ง + น้ำเปล่า', '฿85', 'เสร็จแล้ว', 'bg-mint text-green-700']
];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toast.classList.add('hidden'), 2800);
}

function renderStock() {
  $('#stockList').innerHTML = stock.map((item) => `
    <div class="flex items-center gap-3">
      <div class="grid h-10 w-10 place-items-center rounded-xl bg-black/5 text-lg">${item.icon}</div>
      <div class="min-w-0 flex-1">
        <div class="flex justify-between gap-2 text-sm font-semibold"><span>${item.name}</span><span class="text-coral">ต้องเติม</span></div>
        <div class="mt-2 h-2 rounded-full bg-black/5"><div class="h-full rounded-full ${item.color}" style="width:${item.width}"></div></div>
        <p class="mt-1 text-[11px] text-black/45">${item.meta}</p>
      </div>
    </div>`).join('');
}

function renderInventory() {
  $('#inventoryTable').innerHTML = inventory.map((item) => `
    <div class="flex flex-wrap items-center justify-between gap-3 py-4">
      <div class="flex items-center gap-3"><span class="h-3 w-3 rounded-full ${item[3]}"></span><b>${item[0]}</b></div>
      <span class="text-sm text-black/60">${item[1]}</span>
      <span class="rounded-full px-3 py-1 text-xs ${item[2] === 'ปกติ' ? 'bg-mint text-green-700' : item[2] === 'ใกล้หมดอายุ' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}">${item[2]}</span>
    </div>`).join('');
}

function renderOrders() {
  $('#orderList').innerHTML = orders.map((order) => `
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-black/[.03] p-4">
      <div><b>${order[0]}</b><p class="mt-1 text-sm text-black/55">${order[1]}</p></div>
      <b>${order[2]}</b><span class="rounded-full px-3 py-1 text-xs ${order[4]}">${order[3]}</span>
    </div>`).join('');
}

function switchView(view) {
  const isCalendar = view === 'calendar';
  $('#overview-view').classList.toggle('hidden', isCalendar);
  $('#calendar-view').classList.toggle('hidden', !isCalendar);

  if (!isCalendar) {
    $$('.view').forEach((section) => {
      section.classList.toggle('hidden', section.id !== view);
    });
  }

  $$('.nav-link').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === view);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (isCalendar) {
    const calendarFrame = $('#calendarFrame');
    calendarFrame.src = calendarFrame.dataset.src;
  }
}

$$('[data-view]').forEach((button) => button.addEventListener('click', () => {
  switchView(button.dataset.view);
}));
$$('[data-scroll]').forEach((button) => button.addEventListener('click', () => $('#forecast').scrollIntoView({ behavior: 'smooth' })));

$('#askAi').addEventListener('click', () => showToast('AI: วันนี้ควรเตรียมหมูเพิ่ม 30 กก. และโปรโมตเมนูของทอดช่วง 21:00 น.'));
$('#voiceButton').addEventListener('click', () => showToast('กำลังฟังอยู่... ลองพูดว่า “ซื้อหมูสับมา 150 บาท”'));
$('#quickAi').addEventListener('click', () => {
  showToast('กำลังฟังอยู่... ลองพูดว่า “ซื้อหมูสับมา 150 บาท”');
  $('#quickAi').classList.add('ring-4', 'ring-orange/30');
  setTimeout(() => $('#quickAi').classList.remove('ring-4', 'ring-orange/30'), 1200);
});
$('#voiceInventory').addEventListener('click', () => showToast('เปิดโหมดบันทึกด้วยเสียงแล้ว'));
$('#addStock').addEventListener('click', () => showToast('เพิ่มรายการใหม่: พูดชื่อวัตถุดิบและจำนวนได้เลย'));

const calendarApiBase = window.location.protocol === 'file:'
  ? 'http://localhost:3000'
  : window.location.origin;

function renderCalendarEvents(data) {
  const events = Array.isArray(data.events)
    ? data.events
    : Array.isArray(data.university_calendar)
      ? data.university_calendar
      : [];

  $('#calendarEvents').innerHTML = events.length
    ? events.map((item) => {
      const event = escapeHtml(item.event || item.event_type || 'กิจกรรมมหาวิทยาลัย');
      const date = escapeHtml(item.date || `${item.start_date || ''} - ${item.end_date || ''}`);
      const institution = escapeHtml(item.institution || item.uni_name || 'มหาวิทยาลัย');

      return `
        <div class="py-3">
          <b>${event}</b>
          <p class="mt-1 text-xs text-black/50">${date} · ${institution}</p>
        </div>
      `;
    }).join('')
    : '<p class="py-3 text-sm text-black/45">ยังไม่มีข้อมูลปฏิทิน</p>';
}

async function loadCalendarPrediction() {
  const button = $('#calendarAnalyzeButton');
  const error = $('#calendarError');
  error.classList.add('hidden');
  button.disabled = true;
  button.textContent = 'กำลังวิเคราะห์...';

  try {
    const [predictionResponse, calendarResponse] = await Promise.all([
      fetch(`${calendarApiBase}/api/v1/predict-demand`),
      fetch(`${calendarApiBase}/api/calendar/active-events`)
    ]);

    if (!predictionResponse.ok || !calendarResponse.ok) {
      throw new Error('API request failed');
    }

    const [prediction, calendar] = await Promise.all([
      predictionResponse.json(),
      calendarResponse.json()
    ]);

    $('#calendarSummary').textContent = prediction.situation_summary || '-';
    $('#calendarTraffic').textContent = prediction.customer_traffic_prediction || '-';
    $('#calendarOperations').textContent = prediction.operational_advice || '-';
    $('#calendarInventory').textContent = prediction.menu_and_inventory_advice || '-';
    const actions = Array.isArray(prediction.recommended_actions)
      ? prediction.recommended_actions
      : [];
    $('#calendarActions').innerHTML = actions.length
      ? actions.map((action) => `<li>${escapeHtml(action)}</li>`).join('')
      : '<li class="list-none text-black/45">ยังไม่มีคำแนะนำเพิ่มเติม</li>';
    renderCalendarEvents(calendar);
    $('#calendarResult').classList.remove('hidden');
  } catch (requestError) {
    console.error(requestError);
    error.textContent = 'ไม่สามารถดึงข้อมูลจากเซิร์ฟเวอร์ได้ กรุณาตรวจสอบว่า Backend ทำงานอยู่ที่พอร์ต 3000';
    error.classList.remove('hidden');
  } finally {
    button.disabled = false;
    button.textContent = 'วิเคราะห์ข้อมูล AI อีกครั้ง';
  }
}

const calendarAnalyzeButton = $('#calendarAnalyzeButton');
if (calendarAnalyzeButton) {
  calendarAnalyzeButton.addEventListener('click', loadCalendarPrediction);
}

renderStock();
renderInventory();
renderOrders();

new Chart($('#salesChart'), {
  type: 'line',
  data: {
    labels: ['พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์', 'อาทิตย์', 'จันทร์', 'วันนี้'],
    datasets: [{
      data: [11200, 13800, 12100, 16900, 14500, 16380, 18420],
      borderColor: '#ea580c',
      backgroundColor: 'rgba(234, 88, 12, .12)',
      fill: true,
      tension: .4,
      pointRadius: 4,
      pointBackgroundColor: '#fffaf0',
      pointBorderWidth: 3
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: (context) => ` ฿${context.raw.toLocaleString()}` } } },
    scales: {
      y: { beginAtZero: false, grid: { color: 'rgba(23,32,42,.07)' }, ticks: { callback: (value) => `฿${value / 1000}k`, font: { size: 11 } } },
      x: { grid: { display: false }, ticks: { font: { size: 11 } } }
    }
  }
});