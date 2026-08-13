export function showStockAlert(result) {
  const container = document.getElementById('stock-alert-container');
  if (!container) return;

  const alert = document.createElement('div');
  const success = Boolean(result?.success);
  const itemName = result?.itemName || result?.item?.name || 'สินค้า';
  const unit = result?.unit || result?.item?.unit || 'หน่วย';
  const detail = success
    ? `${itemName}: ${result.before} → ${result.after} ${unit}${result.costCalculated ? ` (ซื้อเพิ่ม ${result.costCalculated} บาท)` : ''}`
    : `${itemName}: อัปเดตไม่สำเร็จ (${result.reason || 'เกิดข้อผิดพลาด'})`;

  Object.assign(alert.style, {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    minWidth: '280px',
    maxWidth: '380px',
    marginBottom: '10px',
    padding: '14px 16px',
    borderRadius: '12px',
    boxShadow: '0 8px 24px rgba(0,0,0,.16)',
    color: '#222',
    background: success ? '#dcfce7' : '#fee2e2',
    border: `1px solid ${success ? '#86efac' : '#fca5a5'}`,
    fontSize: '14px',
    lineHeight: '1.5'
  });

  const icon = document.createElement('strong');
  icon.textContent = success ? '✓' : '✕';
  icon.style.color = success ? '#15803d' : '#b91c1c';

  const message = document.createElement('span');
  message.textContent = detail;
  alert.append(icon, message);
  container.appendChild(alert);

  const timeout = setTimeout(() => alert.remove(), 5000);
  alert.addEventListener('click', () => {
    clearTimeout(timeout);
    alert.remove();
  });
}
