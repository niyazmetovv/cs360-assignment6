import { formatAge, hoursSince } from "./format.js";
import { isOverdueFor } from "./week.js";

const statusRank = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

function statusLabel(st) {
  if (st === "in-progress") {
    return "In progress";
  }
  if (st === "blocked") {
    return "Blocked";
  }
  if (st === "review") {
    return "Review";
  }
  if (st === "done") {
    return "Done";
  }
  return "Open";
}

function getPriority(item, age) {
  let x;
  if (item.impact === "high") {
    x = "HIGH";
  } else if (age >= 72) {
    x = "HIGH";
  } else if (item.impact === "medium" || age >= 24) {
    x = "MEDIUM";
  } else {
    x = "LOW";
  }
  return x;
}

function getPriorityRank(x) {
  if (x === "HIGH") {
    return 3;
  }
  if (x === "MEDIUM") {
    return 2;
  }
  return 1;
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
      priorityRank: getPriorityRank(x),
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
    if (Object.hasOwn(statusRank, item.status)) {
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
  return statusRank[left.status] - statusRank[right.status];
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
