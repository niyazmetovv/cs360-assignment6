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

function getStatusLabel(status) {
  return STATUS_LABELS[status] ?? DEFAULT_STATUS_LABEL;
}

function isHighPriority(request, ageHours) {
  return request.impact === "high" || ageHours >= HIGH_PRIORITY_AGE_HOURS;
}

function isMediumPriority(request, ageHours) {
  return request.impact === "medium" || ageHours >= MEDIUM_PRIORITY_AGE_HOURS;
}

function determinePriority(request, ageHours) {
  if (isHighPriority(request, ageHours)) {
    return PRIORITY_LABELS.high;
  }
  if (isMediumPriority(request, ageHours)) {
    return PRIORITY_LABELS.medium;
  }
  return PRIORITY_LABELS.low;
}

function buildReportItems(requests, nowText) {
  const reportItems = [];

  for (const request of requests) {
    const ageHours = hoursSince(request.createdAt, nowText);
    if (Number.isNaN(ageHours)) {
      throw new Error(`Invalid date in request ${request.id}`);
    }

    const priority = determinePriority(request, ageHours);
    reportItems.push({
      id: request.id,
      priority,
      priorityRank: PRIORITY_RANKS[priority],
      ageHours,
      status: request.status,
      title: request.title,
    });
  }

  return reportItems;
}

function countRequests(requests, nowText) {
  const counts = {
    total: 0,
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
    overdue: 0,
  };

  for (const request of requests) {
    counts.total += 1;
    if (Object.hasOwn(STATUS_RANKS, request.status)) {
      counts[request.status] += 1;
    }
    if (isOverdueFor(request.createdAt, nowText, request.status)) {
      counts.overdue += 1;
    }
  }

  return counts;
}

function compareReportItems(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.ageHours !== right.ageHours) {
    return right.ageHours - left.ageHours;
  }
  return STATUS_RANKS[left.status] - STATUS_RANKS[right.status];
}

function sortReportItems(reportItems) {
  return [...reportItems].sort(compareReportItems);
}

function formatReportLine(reportItem) {
  return [
    reportItem.id,
    reportItem.priority,
    getStatusLabel(reportItem.status),
    formatAge(reportItem.ageHours),
    reportItem.title,
  ].join(" | ");
}

function formatReport(counts, sortedItems) {
  const lines = [
    "MAINTENANCE REPORT",
    `Total: ${counts.total}`,
    `Open: ${counts.open}`,
    `In progress: ${counts["in-progress"]}`,
    `Blocked: ${counts.blocked}`,
    `Review: ${counts.review}`,
    `Done: ${counts.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
  ];

  for (const reportItem of sortedItems) {
    lines.push(formatReportLine(reportItem));
  }

  return lines.join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const reportItems = buildReportItems(requests, nowText);
  const counts = countRequests(requests, nowText);
  const sortedItems = sortReportItems(reportItems);

  return formatReport(counts, sortedItems);
}
