// Renders the Activity section from data/activity.json (generated daily by
// .github/workflows/activity.yml).

const section = document.querySelector('[data-activity]');

const CELL_GAP = 3;
const MIN_CELL = 10;
const MAX_CELL = 14;
const LABEL_HEIGHT = 16;
const LEVEL_CLASSES = ['fill-fg/[0.07]', 'fill-accent/30', 'fill-accent/55', 'fill-accent/80', 'fill-accent'];
const SVG_NS = 'http://www.w3.org/2000/svg';

const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const monthLabelFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const monthYearFormat = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const numberFormat = new Intl.NumberFormat('en-US');
const relativeFormat = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });

function addDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function plural(count, word) {
  return `${numberFormat.format(count)} ${word}${count === 1 ? '' : 's'}`;
}

function timeAgo(iso) {
  const days = Math.round((new Date(iso) - Date.now()) / 86_400_000);
  if (Math.abs(days) < 1) return 'today';
  if (Math.abs(days) < 30) return relativeFormat.format(days, 'day');
  if (Math.abs(days) < 365) return relativeFormat.format(Math.round(days / 30), 'month');
  return relativeFormat.format(Math.round(days / 365), 'year');
}

// Quartiles of non-zero days, like GitHub's own calendar.
function levelFor(count, thresholds) {
  if (count === 0) return 0;
  if (count <= thresholds[0]) return 1;
  if (count <= thresholds[1]) return 2;
  if (count <= thresholds[2]) return 3;
  return 4;
}

function quartiles(counts) {
  const sorted = counts.filter((c) => c > 0).sort((a, b) => a - b);
  if (!sorted.length) return [0, 0, 0];
  const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  return [at(0.25), at(0.5), at(0.75)];
}

function svgEl(name, attrs = {}) {
  const el = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
}

function renderStats(stats) {
  const values = {
    total: numberFormat.format(stats.total),
    activeDays: numberFormat.format(stats.activeDays),
    longestStreak: plural(stats.longestStreak, 'day'),
    busiestMonth: stats.busiestMonth ? monthYearFormat.format(new Date(`${stats.busiestMonth.month}-01T00:00:00Z`)) : '—',
  };
  for (const [key, value] of Object.entries(values)) {
    const el = section.querySelector(`[data-stat="${key}"]`);
    if (el) el.textContent = value;
  }
  const busiestCount = section.querySelector('[data-stat="busiestMonthCount"]');
  if (busiestCount && stats.busiestMonth) busiestCount.textContent = ` · ${plural(stats.busiestMonth.count, 'contribution')}`;
}

function renderHeatmap(container, calendar, total) {
  const start = new Date(`${calendar.start}T00:00:00Z`);
  const counts = calendar.counts;
  const thresholds = quartiles(counts);
  // Calendar columns are weeks starting on Sunday; pad so the first column lines up.
  const offset = start.getUTCDay();
  const totalWeeks = Math.ceil((counts.length + offset) / 7);

  const width = container.clientWidth;
  const weeks = Math.max(1, Math.min(totalWeeks, Math.floor((width + CELL_GAP) / (MIN_CELL + CELL_GAP))));
  const cell = Math.min(MAX_CELL, Math.floor(((width - (weeks - 1) * CELL_GAP) / weeks) * 10) / 10);
  const step = cell + CELL_GAP;
  const firstWeek = totalWeeks - weeks;

  const end = addDays(start, counts.length - 1);
  const shownStart = addDays(start, Math.max(0, firstWeek * 7 - offset));
  let shownTotal = 0;

  const svg = svgEl('svg', {
    width: weeks * step - CELL_GAP,
    height: LABEL_HEIGHT + 7 * step - CELL_GAP,
    viewBox: `0 0 ${weeks * step - CELL_GAP} ${LABEL_HEIGHT + 7 * step - CELL_GAP}`,
    role: 'img',
    class: 'block',
  });
  const title = svgEl('title');
  svg.append(title);

  let lastLabelWeek = -Infinity;
  for (let w = 0; w < weeks; w += 1) {
    const week = firstWeek + w;
    for (let d = 0; d < 7; d += 1) {
      const index = week * 7 + d - offset;
      if (index < 0 || index >= counts.length) continue;
      const date = addDays(start, index);
      const count = counts[index];
      shownTotal += count;

      if (date.getUTCDate() === 1 || (w === 0 && d === 0 && index === 0)) {
        if (w - lastLabelWeek >= 3 && w <= weeks - 2) {
          const label = svgEl('text', { x: w * step, y: 10, class: 'fill-subtle text-[10px]' });
          label.textContent = monthLabelFormat.format(date);
          svg.append(label);
          lastLabelWeek = w;
        }
      }

      const rect = svgEl('rect', {
        x: w * step,
        y: LABEL_HEIGHT + d * step,
        width: cell,
        height: cell,
        rx: 2,
        class: LEVEL_CLASSES[levelFor(count, thresholds)],
      });
      const tip = svgEl('title');
      tip.textContent = `${count === 0 ? 'No' : numberFormat.format(count)} contribution${count === 1 ? '' : 's'} on ${dayFormat.format(date)}`;
      rect.append(tip);
      svg.append(rect);
    }
  }

  title.textContent =
    weeks === totalWeeks
      ? `Contribution heatmap: ${plural(total, 'contribution')} from ${dayFormat.format(start)} to ${dayFormat.format(end)}`
      : `Contribution heatmap: ${plural(shownTotal, 'contribution')} from ${dayFormat.format(shownStart)} to ${dayFormat.format(end)}`;

  container.replaceChildren(svg);
  container.dataset.weeks = String(weeks);
}

function renderRecentRepos(list, repos) {
  if (!repos.length) {
    list.closest('[data-recent]')?.remove();
    return;
  }
  const items = repos.map((repo) => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = repo.url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.className = 'group flex items-start justify-between gap-4 py-4';

    const text = document.createElement('div');
    text.className = 'min-w-0';
    const name = document.createElement('p');
    name.className = 'font-medium text-fg transition-colors group-hover:text-accent';
    name.textContent = repo.name;
    text.append(name);
    if (repo.description) {
      const description = document.createElement('p');
      description.className = 'mt-1 line-clamp-2 text-sm text-muted';
      description.textContent = repo.description;
      text.append(description);
    }

    const meta = document.createElement('div');
    meta.className = 'flex shrink-0 flex-col items-end gap-1 pt-0.5 text-xs text-subtle';
    if (repo.language) {
      const language = document.createElement('span');
      language.className = 'inline-flex items-center gap-1.5';
      const dot = document.createElement('span');
      dot.className = 'size-2 rounded-full bg-fg/30';
      if (/^#[0-9a-f]{3,8}$/i.test(repo.languageColor ?? '')) dot.style.backgroundColor = repo.languageColor;
      dot.setAttribute('aria-hidden', 'true');
      language.append(dot, repo.language);
      meta.append(language);
    }
    const pushed = document.createElement('time');
    pushed.dateTime = repo.pushedAt;
    pushed.textContent = `Updated ${timeAgo(repo.pushedAt)}`;
    meta.append(pushed);

    link.append(text, meta);
    li.append(link);
    return li;
  });
  list.replaceChildren(...items);
}

function showError() {
  section.querySelector('[data-activity-content]')?.remove();
  section.querySelector('[data-activity-error]')?.removeAttribute('hidden');
}

async function init() {
  if (!section) return;
  try {
    const response = await fetch('./data/activity.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const activity = await response.json();

    renderStats(activity.stats);

    const heatmap = section.querySelector('[data-heatmap]');
    const draw = () => renderHeatmap(heatmap, activity.calendar, activity.stats.total);
    draw();
    let lastWidth = heatmap.clientWidth;
    new ResizeObserver(() => {
      if (heatmap.clientWidth !== lastWidth) {
        lastWidth = heatmap.clientWidth;
        draw();
      }
    }).observe(heatmap);

    const recent = section.querySelector('[data-recent-repos]');
    if (recent) renderRecentRepos(recent, activity.recentRepos ?? []);

    const updated = section.querySelector('[data-activity-updated]');
    if (updated) {
      updated.dateTime = activity.generatedAt;
      updated.textContent = dayFormat.format(new Date(activity.generatedAt));
    }
  } catch (error) {
    console.error('Could not load activity data.', error);
    showError();
  }
}

init();
