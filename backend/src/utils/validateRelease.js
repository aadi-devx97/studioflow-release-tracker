import { ApiError } from '../middleware/errorMiddleware.js';
import { CHANNELS, MEDIUMS, STATUSES } from '../models/Release.js';

export function isValidCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return (
    parsed.getFullYear() === y && parsed.getMonth() === m - 1 && parsed.getDate() === d
  );
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireNonEmptyString(value, field, details) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    details.push(`${field} must be a non-empty string.`);
  }
}

function validateDeliverables(value, details) {
  if (!Array.isArray(value)) {
    details.push('deliverables must be an array.');
    return;
  }
  value.forEach((item, index) => {
    if (!isRecord(item)) {
      details.push(`deliverables[${index}] must be an object.`);
      return;
    }
    requireNonEmptyString(item.id, `deliverables[${index}].id`, details);
    requireNonEmptyString(item.label, `deliverables[${index}].label`, details);
    if (typeof item.completed !== 'boolean') {
      details.push(`deliverables[${index}].completed must be a boolean.`);
    }
  });
}

function validateFields(body, { partial }) {
  if (!isRecord(body)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Request body must be a JSON object.');
  }

  const allowed = [
    'catalogCode',
    'title',
    'medium',
    'status',
    'lead',
    'targetDate',
    'channels',
    'aiTools',
    'deliverables',
    'coverVariant',
    'notes',
  ];
  const data = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key)) data[key] = body[key];
  }

  const details = [];
  const present = (key) => Object.prototype.hasOwnProperty.call(data, key);

  if (!partial || present('catalogCode')) {
    if (data.catalogCode !== undefined) {
      const code = typeof data.catalogCode === 'string' ? data.catalogCode.trim() : '';
      if (!/^SF-\d{3,}$/i.test(code)) {
        details.push('catalogCode must look like SF-001.');
      } else {
        data.catalogCode = code.toUpperCase();
      }
    }
  }

  if (!partial || present('title')) {
    requireNonEmptyString(data.title, 'title', details);
    if (typeof data.title === 'string') data.title = data.title.trim();
  }

  if (!partial || present('medium')) {
    if (!MEDIUMS.includes(data.medium)) {
      details.push(`medium must be one of: ${MEDIUMS.join(', ')}.`);
    }
  }

  if (!partial || present('status')) {
    if (!STATUSES.includes(data.status)) {
      details.push(`status must be one of: ${STATUSES.join(', ')}.`);
    }
  }

  if (present('lead')) {
    if (typeof data.lead !== 'string') {
      details.push('lead must be a string.');
    } else {
      data.lead = data.lead.trim();
    }
  }

  if (!partial || present('targetDate')) {
    if (!isValidCalendarDate(data.targetDate)) {
      details.push('targetDate must be a real calendar date in YYYY-MM-DD format.');
    }
  }

  if (present('channels')) {
    if (!Array.isArray(data.channels)) {
      details.push('channels must be an array.');
    } else {
      const invalid = data.channels.filter((ch) => !CHANNELS.includes(ch));
      if (invalid.length > 0) {
        details.push(`channels contains unsupported values: ${invalid.join(', ')}.`);
      }
    }
  }

  if (present('aiTools')) {
    if (!Array.isArray(data.aiTools) || data.aiTools.some((tool) => typeof tool !== 'string')) {
      details.push('aiTools must be an array of strings.');
    } else {
      data.aiTools = data.aiTools.map((tool) => tool.trim()).filter(Boolean);
    }
  }

  if (present('deliverables')) {
    validateDeliverables(data.deliverables, details);
  }

  if (!partial || present('coverVariant')) {
    if (
      typeof data.coverVariant !== 'number' ||
      !Number.isFinite(data.coverVariant) ||
      !Number.isInteger(data.coverVariant) ||
      data.coverVariant < 0
    ) {
      details.push('coverVariant must be a non-negative integer.');
    }
  }

  if (present('notes')) {
    if (typeof data.notes !== 'string') {
      details.push('notes must be a string.');
    } else {
      data.notes = data.notes.trim();
    }
  }

  if (details.length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Release data is invalid.', details);
  }

  return data;
}

export function validateCreateRelease(body) {
  return validateFields(body, { partial: false });
}

export function validateUpdateRelease(body) {
  const data = validateFields(body, { partial: true });
  if (Object.keys(data).length === 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'No supported fields were provided.');
  }
  return data;
}

export function nextCatalogCode(releases) {
  const max = releases.reduce((current, item) => {
    const match = /^SF-(\d+)$/i.exec(item.catalogCode ?? '');
    if (!match) return current;
    const num = Number.parseInt(match[1], 10);
    return Number.isNaN(num) ? current : Math.max(current, num);
  }, 0);
  return `SF-${String(max + 1).padStart(3, '0')}`;
}
