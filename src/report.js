import { formatAge, hoursSince } from "./format.js";
import {
  DEFAULT_STATUS_LABEL,
  HIGH_PRIORITY_AGE_HOURS,
  MEDIUM_PRIORITY_AGE_HOURS,
  PRIORITY_LABELS,
  PRIORITY_RANKS,
  STATUS_LABELS,
  STATUS_RANKS,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function statusLabel(st) {
  return STATUS_LABELS[st] ?? DEFAULT_STATUS_LABEL;
}

function getPriority(item, age) {
  let x;
  if (item.impact === "high") {
    x = PRIORITY_LABELS.high;
  } else if (age >= HIGH_PRIORITY_AGE_HOURS) {
    x = PRIORITY_LABELS.high;
  } else if (item.impact === "medium" || age >= MEDIUM_PRIORITY_AGE_HOURS) {
    x = PRIORITY_LABELS.medium;
  } else {
    x = PRIORITY_LABELS.low;
  }
  return x;
}

function prepareItems(requests, nowText) {
  const d = [];

  for (const item of requests) {
    const age = hoursSince(item.createdAt, nowText);
    if (Number.isNaN(age)) {
      throw new Error(`Invalid date in request ${item.id}`);
    }

    const x = getPriority(item, age);
    d.push({
      id: item.id,
      priority: x,
      priorityRank: PRIORITY_RANKS[x],
      age,
      status: item.status,
      title: item.title,
    });
  }

  return d;
}

function countRequests(requests, nowText) {
  const counts = {
    n: 0,
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
    overdue: 0,
  };

  for (const item of requests) {
    counts.n += 1;
    if (Object.hasOwn(STATUS_RANKS, item.status)) {
      counts[item.status] += 1;
    }
    if (isOverdueFor(item.createdAt, nowText, item.status)) {
      counts.overdue += 1;
    }
  }

  return counts;
}

function compareItems(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return STATUS_RANKS[left.status] - STATUS_RANKS[right.status];
}

function sortItems(d) {
  return [...d].sort(compareItems);
}

function formatItemLine(item) {
  return [
    item.id,
    item.priority,
    statusLabel(item.status),
    formatAge(item.age),
    item.title,
  ].join(" | ");
}

function formatReport(counts, sortedItems) {
  const lines = [
    "MAINTENANCE REPORT",
    `Total: ${counts.n}`,
    `Open: ${counts.open}`,
    `In progress: ${counts["in-progress"]}`,
    `Blocked: ${counts.blocked}`,
    `Review: ${counts.review}`,
    `Done: ${counts.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
  ];

  for (const item of sortedItems) {
    lines.push(formatItemLine(item));
  }

  return lines.join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const d = prepareItems(requests, nowText);
  const counts = countRequests(requests, nowText);
  const sortedItems = sortItems(d);

  return formatReport(counts, sortedItems);
}
