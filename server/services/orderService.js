const ORDER_STATUS = Object.freeze({
  PENDING_CONTACT: 'pending_contact',
  PENDING_DELIVERY: 'pending_delivery',
  COMPLETED: 'completed',
  AFTER_SALE: 'after_sale',
  DISPUTE: 'dispute'
});

const ORDER_STATUS_LABELS = Object.freeze({
  pending_contact: '待沟通', pending_delivery: '待交付',
  completed: '已完成', after_sale: '售后', dispute: '争议', cancelled: '已取消'
});

const TRANSITIONS = Object.freeze({
  pending: new Set(['pending_contact', 'pending_delivery', 'cancelled']),
  pending_contact: new Set(['pending_delivery', 'cancelled']),
  delivering: new Set(['completed', 'after_sale', 'dispute']),
  pending_delivery: new Set(['completed', 'after_sale', 'dispute']),
  completed: new Set(['after_sale', 'dispute']),
  after_sale: new Set(['dispute', 'completed']),
  dispute: new Set(['completed', 'after_sale']),
  cancelled: new Set()
});

function canTransition(from, to) { return from === to || Boolean(TRANSITIONS[from]?.has(to)); }
function normalizeStatus(status) {
  const aliases = { 0: 'pending_contact', 1: 'completed', 2: 'after_sale', 3: 'cancelled', pending: 'pending_contact', delivering: 'pending_delivery' };
  return aliases[status] || status || 'pending_contact';
}

module.exports = { ORDER_STATUS, ORDER_STATUS_LABELS, TRANSITIONS, canTransition, normalizeStatus };
