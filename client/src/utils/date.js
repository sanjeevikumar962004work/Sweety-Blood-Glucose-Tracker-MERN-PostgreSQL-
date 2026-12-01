export const SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export const SLOT_INFO = {
  'Morning (fasting)': {
    icon: '🌅',
    label: 'Morning (fasting)',
    desc: 'Before your first meal of the day',
  },
  'After breakfast': {
    icon: '🍳',
    label: 'After breakfast',
    desc: '1–2 hours after breakfast',
  },
  'After lunch': {
    icon: '🥗',
    label: 'After lunch',
    desc: '1–2 hours after lunch',
  },
  'After dinner': {
    icon: '🍲',
    label: 'After dinner',
    desc: '1–2 hours after evening meal',
  },
};

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getTodayDateString() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatFriendlyDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${day} ${months[month - 1]} ${year}`;
}
