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

let orders = [];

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

function formatCurrency(value) {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: Number(value) % 1 === 0 ? 0 : 2
  }).format(Number(value) || 0);
}

function renderOrders(summary = {}) {
  const orderList = $('#orderList');
  orderList.innerHTML = orders.length
    ? orders.map((order) => {
      const sales = order.quantity * order.unit_price;
      const time = String(order.sold_at || '').slice(11, 16);

      return `
        <article class="grid gap-3 rounded-2xl bg-black/[.03] p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <b class="break-words">${escapeHtml(order.menu_name)}</b>
              <span class="rounded-full bg-white px-2.5 py-1 text-xs text-black/55">${order.quantity} ชิ้น</span>
            </div>
            <p class="mt-1 text-xs text-black/45">${time ? `เวลา ${time} น. · ` : ''}ราคาขาย ${formatCurrency(order.unit_price)} ต่อหน่วย</p>
          </div>
          <div class="text-right text-sm">
            <span class="block text-xs text-black/45">ยอดขาย</span>
            <b class="text-base text-orangeDark">${formatCurrency(sales)}</b>
          </div>
        </article>
      `;
    }).join('')
    : '<div class="rounded-2xl border border-dashed border-black/15 p-8 text-center text-sm text-black/45">ยังไม่มีข้อมูลการขายวันนี้ กด “เพิ่มข้อมูลการขาย” เพื่อเริ่มบันทึก</div>';

  const sales = summary.sales || 0;
  const orderCount = summary.order_count || 0;
  $('#todaySalesTotal').textContent = formatCurrency(sales);
  $('#todayItemCount').textContent = summary.item_count || 0;
  $('#todayOrderSummary').textContent = orderCount;
  $('#todayOrderCount').textContent = `${orderCount} รายการ`;
  $('#overviewSalesTotal').textContent = formatCurrency(sales);
  $('#overviewItemCount').textContent = summary.item_count || 0;
  $('#overviewOrderCount').textContent = orderCount;
  $('#overviewAverageSale').textContent = formatCurrency(orderCount ? sales / orderCount : 0);
}

async function readApiJson(response) {
  const contentType = response.headers.get('content-type') || '';
  const responseText = await response.text();

  if (!contentType.includes('application/json')) {
    throw new Error(response.status === 404
      ? 'ไม่พบ API ข้อมูลการขาย กรุณารีสตาร์ต Backend ด้วยคำสั่ง npm start'
      : 'เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง กรุณาเปิดเว็บไซต์ผ่าน http://localhost:3000');
  }

  try {
    return JSON.parse(responseText);
  } catch {
    throw new Error('ข้อมูลตอบกลับจากเซิร์ฟเวอร์ไม่ใช่ JSON ที่ถูกต้อง');
  }
}

async function loadTodayOrders() {
  const errorBox = $('#saleError');
  errorBox.classList.add('hidden');

  try {
    const response = await fetch(`${calendarApiBase}/api/orders/today`);
    const data = await readApiJson(response);

    if (!response.ok) throw new Error(data.message || 'โหลดข้อมูลการขายไม่สำเร็จ');
    orders = Array.isArray(data.orders) ? data.orders : [];
    renderOrders(data.summary);
  } catch (error) {
    console.error(error);
    errorBox.textContent = error.message;
    errorBox.classList.remove('hidden');
  }
}

function switchView(view) {
  const overviewContainer = $('#overview-view');
  const calendarContainer = $('#calendar-view');
  const isCalendar = view === 'calendar';

  if (!overviewContainer || !calendarContainer) return;

  overviewContainer.classList.toggle('hidden', isCalendar);
  calendarContainer.classList.toggle('hidden', !isCalendar);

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

    if (calendarFrame && calendarFrame.src !== new URL(calendarFrame.dataset.src, window.location.href).href) {
      calendarFrame.src = calendarFrame.dataset.src;
    }
  }
}

$$('[data-view]').forEach((button) => button.addEventListener('click', () => {
  switchView(button.dataset.view);

  if (button.dataset.view === 'insights') {
    loadMenuAnalysis();
  }

  if (button.dataset.view === 'orders') {
    loadSaleMenuOptions();
    loadTodayOrders();
  }

  if (button.dataset.view === 'overview') {
    loadTodayOrders();
  }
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

const calendarApiBase = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  && window.location.port !== '3000'
  ? 'http://localhost:3000'
  : window.location.protocol === 'file:'
    ? 'http://localhost:3000'
    : window.location.origin;

function parseNumericMenuPrice(price) {
  const match = String(price || '').replaceAll(',', '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function populateSaleMenuOptions(data) {
  const menuSelect = $('#saleMenuName');
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const menuCount = categories.reduce((count, category) => {
    return count + (Array.isArray(category.items) ? category.items.length : 0);
  }, 0);

  menuSelect.innerHTML = '<option value="">เลือกเมนูที่ขาย</option>' + categories.map((category) => `
    <optgroup label="${escapeHtml(category.name || 'เมนูอื่น ๆ')}">
      ${(category.items || []).map((item) => {
        const price = parseNumericMenuPrice(item.price);
        const priceLabel = price === null ? 'ไม่พบราคา' : formatCurrency(price);
        return `<option value="${escapeHtml(item.name)}" data-price="${price ?? ''}">${escapeHtml(item.name)} — ${priceLabel}</option>`;
      }).join('')}
    </optgroup>
  `).join('');
  menuSelect.disabled = menuCount === 0;
  $('#saleMenuHint').textContent = menuCount
    ? `เลือกได้ ${menuCount} เมนูจากหน้าวิเคราะห์เมนู`
    : 'ยังไม่มีรายการจากหน้าวิเคราะห์เมนู';
}

async function loadSaleMenuOptions() {
  const menuSelect = $('#saleMenuName');
  const hint = $('#saleMenuHint');
  menuSelect.disabled = true;
  menuSelect.innerHTML = '<option value="">กำลังโหลดข้อมูลเมนู...</option>';
  hint.textContent = 'กำลังดึงรายการจากหน้าวิเคราะห์เมนู';

  try {
    const response = await fetch(`${calendarApiBase}/api/menu/analyze`);
    const data = await response.json();

    if (!response.ok) throw new Error(data.message || 'โหลดรายการเมนูไม่สำเร็จ');
    populateSaleMenuOptions(data);
  } catch (error) {
    console.error(error);
    menuSelect.innerHTML = '<option value="">ไม่สามารถโหลดรายการเมนูได้</option>';
    menuSelect.disabled = true;
    hint.textContent = 'กรุณาวิเคราะห์รูปเมนูในหน้าวิเคราะห์เมนูก่อน';
  }
}

function toggleSaleForm(show) {
  const form = $('#saleForm');
  form.classList.toggle('hidden', !show);

  if (show) {
    $('#saleMenuName').focus();
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

$('#saleMenuName').addEventListener('change', (event) => {
  const selectedOption = event.currentTarget.selectedOptions[0];
  const analyzedPrice = Number(selectedOption?.dataset.price);

  if (selectedOption?.dataset.price !== '' && Number.isFinite(analyzedPrice)) {
    $('#saleUnitPrice').value = analyzedPrice;
  } else {
    $('#saleUnitPrice').value = '';
  }
});

$('#openSaleForm').addEventListener('click', () => toggleSaleForm(true));
$('#closeSaleForm').addEventListener('click', () => toggleSaleForm(false));
$('#cancelSaleForm').addEventListener('click', () => toggleSaleForm(false));
$('#saleForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const saleForm = event.currentTarget;
  const saveButton = $('#saveSaleButton');
  const errorBox = $('#saleError');
  errorBox.classList.add('hidden');
  saveButton.disabled = true;
  saveButton.textContent = 'กำลังบันทึก...';

  try {
    const response = await fetch(`${calendarApiBase}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        menu_name: $('#saleMenuName').value.trim(),
        quantity: Number($('#saleQuantity').value),
        unit_price: Number($('#saleUnitPrice').value)
      })
    });
    const data = await readApiJson(response);

    if (!response.ok) throw new Error(data.message || 'บันทึกข้อมูลการขายไม่สำเร็จ');
    saleForm.reset();
    $('#saleQuantity').value = '1';
    toggleSaleForm(false);
    await loadTodayOrders();
    showToast('บันทึกข้อมูลการขายเรียบร้อยแล้ว');
  } catch (error) {
    console.error(error);
    errorBox.textContent = error.message;
    errorBox.classList.remove('hidden');
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = 'บันทึกการขาย';
  }
});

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

let menuAnalysisLoaded = false;
let selectedMenuFile = null;
let selectedMenuPreviewUrl = '';

function setMenuLoading(isLoading, message = 'AI กำลังอ่านรายการอาหารจากรูปภาพ...') {
  const defaultButton = $('#analyzeMenuButton');
  const uploadButton = $('#uploadMenuButton');
  $('#menuAnalysisLoading p.font-semibold').textContent = message;
  $('#menuAnalysisLoading').classList.toggle('hidden', !isLoading);
  defaultButton.disabled = isLoading;
  defaultButton.textContent = isLoading ? 'กำลังอ่านรูป...' : 'ใช้รูปตัวอย่างเดิม';

  if (uploadButton) {
    uploadButton.disabled = isLoading;
    uploadButton.textContent = isLoading ? 'กำลังวิเคราะห์ โปรดรอ...' : '✨ วิเคราะห์และนำข้อมูลเข้า';
  }
}

function showMenuError(message) {
  const error = $('#menuAnalysisError');
  error.textContent = message;
  error.classList.remove('hidden');
}

function formatMenuPrice(price) {
  const value = String(price || '').trim();

  if (!value || value === 'ไม่พบราคา') {
    return '<span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-400">ไม่พบราคา</span>';
  }

  const displayPrice = value
    .replace(/\s*บาท\s*$/u, '')
    .replace(/^฿\s*/, '');

  return `<span class="whitespace-nowrap text-base font-semibold text-orange-600">฿${escapeHtml(displayPrice)}</span>`;
}

function renderMenuAnalysis(data) {
  const categories = Array.isArray(data.categories) ? data.categories : [];
  populateSaleMenuOptions(data);
  $('#menuRestaurantName').textContent = data.restaurant_name || 'ร้านอาหาร';
  $('#menuSummary').textContent = data.summary || 'วิเคราะห์รายการอาหารจากรูปภาพเรียบร้อยแล้ว';
  $('#menuCount').textContent = data.menu_count ?? categories.reduce((total, category) => total + category.items.length, 0);
  $('#menuCategoryCount').textContent = data.category_count ?? categories.length;
  $('#menuCategories').innerHTML = categories.map((category, categoryIndex) => `
    <article class="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-card">
      <div class="flex items-center justify-between gap-3 border-b border-orange/15 bg-orangeSoft px-4 py-3 sm:px-5">
        <div class="flex min-w-0 items-center gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-lg">${['🍽️', '🍜', '🥤', '🍳'][categoryIndex % 4]}</span>
          <h2 class="truncate text-base font-bold text-ink">${escapeHtml(category.name || 'เมนูอื่น ๆ')}</h2>
        </div>
        <span class="shrink-0 text-xs font-semibold text-orangeDark">${category.items.length} เมนู</span>
      </div>
      <div>
        ${category.items.map((item, itemIndex) => `
          <div class="grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-2 border-b border-slate-100 px-4 py-3 last:border-b-0 hover:bg-orange/[.025] sm:px-5">
            <span class="pt-0.5 text-xs font-semibold text-slate-400">${itemIndex + 1}</span>
            <div class="min-w-0">
              <h3 class="text-sm font-semibold leading-5 text-slate-800">${escapeHtml(item.name)}</h3>
              ${item.description && item.description !== item.name ? `
                <details class="mt-0.5">
                  <summary class="cursor-pointer text-[11px] text-slate-400 hover:text-orange-600">รายละเอียด ▾</summary>
                  <p class="mt-1 text-xs leading-5 text-slate-500">${escapeHtml(item.description)}</p>
                </details>
              ` : ''}
            </div>
            <div class="min-w-20 shrink-0 text-right">${formatMenuPrice(item.price)}</div>
          </div>
        `).join('')}
      </div>
    </article>
  `).join('');
  $('#menuAnalysisResult').classList.remove('hidden');
}

async function loadMenuAnalysis(forceRefresh = false) {
  if (menuAnalysisLoaded && !forceRefresh) return;

  $('#menuAnalysisError').classList.add('hidden');
  setMenuLoading(true);

  try {
    const response = await fetch(`${calendarApiBase}/api/menu/analyze${forceRefresh ? '?refresh=1' : ''}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'ไม่สามารถวิเคราะห์รูปภาพเมนูได้');
    }

    $('#menuUploadPreview').src = 'menu.jpg';
    $('#menuPreviewTitle').textContent = 'รูปภาพเมนูเดิม';
    $('#menuPreviewHint').textContent = 'ผลวิเคราะห์ด้านล่างอ่านจากรูปภาพนี้ คุณสามารถเลือกรูปใหม่ได้ทุกเมื่อ';
    renderMenuAnalysis(data);
    menuAnalysisLoaded = true;
  } catch (requestError) {
    console.error(requestError);
    showMenuError(`ไม่สามารถอ่านไฟล์ menu.jpg ได้: ${requestError.message}`);
  } finally {
    setMenuLoading(false);
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('ไม่สามารถเปิดไฟล์รูปภาพได้'));
    reader.readAsDataURL(file);
  });
}

async function uploadMenuImage() {
  if (!selectedMenuFile) {
    showMenuError('กรุณาเลือกหรือถ่ายรูปเมนูก่อนเริ่มวิเคราะห์');
    return;
  }

  $('#menuAnalysisError').classList.add('hidden');
  setMenuLoading(true, 'AI กำลังอ่านรูปเมนูที่คุณเลือก...');
  const fileBeingUploaded = selectedMenuFile;

  try {
    const image = await fileToBase64(fileBeingUploaded);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90000);
    let response;

    try {
      response = await fetch(`${calendarApiBase}/api/menu/analyze-upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image,
          mime_type: fileBeingUploaded.type,
          file_name: fileBeingUploaded.name
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const responseText = await response.text();
    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(response.status === 413
        ? 'รูปภาพมีขนาดใหญ่เกินกว่าที่เซิร์ฟเวอร์รองรับ'
        : 'เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง กรุณาเปิดผ่าน http://localhost:3000');
    }

    if (!response.ok) {
      throw new Error(data.message || 'ไม่สามารถวิเคราะห์รูปเมนูได้');
    }

    if (selectedMenuFile !== fileBeingUploaded) {
      return;
    }

    $('#menuUploadPreview').src = selectedMenuPreviewUrl;
    $('#menuPreviewTitle').textContent = 'รูปภาพต้นฉบับที่วิเคราะห์';
    $('#menuPreviewHint').textContent = 'ผลวิเคราะห์ด้านล่างอ่านจากรูปภาพนี้ หากต้องการเปลี่ยนข้อมูลให้เลือกรูปใหม่';
    renderMenuAnalysis(data);
    menuAnalysisLoaded = true;
    const uploadDetails = $('#menuUploadDetails');
    if (uploadDetails) uploadDetails.open = false;
    showToast(`อ่านข้อมูลสำเร็จ พบ ${data.menu_count} เมนู`);
    $('#menuAnalysisResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (requestError) {
    console.error(requestError);
    const message = requestError.name === 'AbortError'
      ? 'ใช้เวลาวิเคราะห์นานเกินไป กรุณาลองรูปที่มีขนาดเล็กลง'
      : requestError instanceof TypeError
        ? 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาเปิดเว็บไซต์ที่ http://localhost:3000 และตรวจสอบว่า Backend ทำงานอยู่'
        : requestError.message;
    showMenuError(`วิเคราะห์รูปไม่สำเร็จ: ${message}`);
  } finally {
    setMenuLoading(false);
  }
}

function selectMenuFile(file, input = null) {
  $('#menuAnalysisError').classList.add('hidden');

  if (!file) return;

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    if (input) input.value = '';
    showMenuError('ชนิดไฟล์ไม่รองรับ กรุณาเลือก JPG, PNG หรือ WEBP');
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    if (input) input.value = '';
    showMenuError('รูปภาพมีขนาดเกิน 8 MB กรุณาเลือกรูปที่เล็กลง');
    return;
  }

  if (selectedMenuPreviewUrl) URL.revokeObjectURL(selectedMenuPreviewUrl);
  selectedMenuFile = file;
  selectedMenuPreviewUrl = URL.createObjectURL(file);
  $('#menuUploadPreview').src = selectedMenuPreviewUrl;
  $('#menuPreviewTitle').textContent = 'รูปภาพใหม่ที่เลือก';
  $('#menuPreviewHint').textContent = 'ตรวจสอบว่าข้อความในภาพอ่านง่าย แล้วกดปุ่มวิเคราะห์และนำข้อมูลเข้า';
  $('#selectedMenuFile').textContent = `พร้อมวิเคราะห์: ${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB`;
  $('#selectedMenuFile').classList.remove('hidden');
  $('#uploadMenuButton').classList.remove('hidden');
  $('#menuPreviewPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

const menuImageInput = $('#menuImageInput');
const menuImageGalleryInput = $('#menuImageGalleryInput');

[menuImageInput, menuImageGalleryInput].filter(Boolean).forEach((input) => {
  input.addEventListener('change', () => selectMenuFile(input.files[0], input));
});

const menuUploadZone = $('#menuUploadZone');
if (menuUploadZone) {
  ['dragenter', 'dragover'].forEach((eventName) => {
    menuUploadZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      menuUploadZone.classList.add('is-dragging');
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    menuUploadZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      menuUploadZone.classList.remove('is-dragging');
    });
  });

  menuUploadZone.addEventListener('drop', (event) => {
    selectMenuFile(event.dataTransfer.files[0]);
  });
}

const analyzeMenuButton = $('#analyzeMenuButton');
if (analyzeMenuButton) {
  analyzeMenuButton.addEventListener('click', () => loadMenuAnalysis(true));
}

const uploadMenuButton = $('#uploadMenuButton');
if (uploadMenuButton) {
  uploadMenuButton.addEventListener('click', uploadMenuImage);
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
loadTodayOrders();

const todayLabel = $('#todayLabel');
if (todayLabel) {
  todayLabel.textContent = new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'full',
    timeZone: 'Asia/Bangkok'
  }).format(new Date());
}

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