const STORAGE_KEY = 'webnovel_pacing_tracker_safe_chapters_v1';
let chapters = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

const form = document.getElementById('chapterForm');
const conflictLevel = document.getElementById('conflictLevel');
const conflictValue = document.getElementById('conflictValue');

conflictLevel.addEventListener('input', () => {
  conflictValue.textContent = conflictLevel.value;
});

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(chapters));
}

function avg(list) {
  return list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0;
}

function mostCommon(values) {
  if (!values.length) return 'None';
  const counts = {};
  for (const value of values) counts[value] = (counts[value] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

function getFeedback() {
  const notes = [];
  if (!chapters.length) return ['Add your first chapter to get pacing feedback.'];
  const last = chapters[chapters.length - 1];
  const last3 = chapters.slice(-3);
  const last4 = chapters.slice(-4);

  if (last.wordCount < 1000) notes.push('This chapter may feel short for a webnovel chapter. Consider whether it has enough progression.');
  if (last.wordCount > 2500) notes.push('This chapter may feel long. Check if any scenes can be tightened or split.');
  if (last.worldTerms > 5) notes.push('This chapter introduces many worldbuilding terms. A glossary or slower explanation may help readers.');
  if (last3.length === 3 && last3.every(c => c.conflictLevel <= 2)) notes.push('The last 3 chapters are low-conflict. Consider adding tension, a choice, or a consequence soon.');
  const slowTypes = ['Setup', 'Worldbuilding', 'Transition'];
  if (last3.length === 3 && last3.every(c => slowTypes.includes(c.chapterType))) notes.push('Three setup/worldbuilding/transition chapters in a row may slow momentum. A payoff or conflict beat could help.');
  if (last4.length === 4 && last4.every(c => !c.majorEvent)) notes.push('No major event in the last 4 chapters. Consider a reveal, fight, decision, or turning point.');

  if (!notes.length) notes.push('Pacing looks balanced based on the current rules. Keep tracking chapters to catch longer patterns.');
  return notes;
}

function render() {
  const totalWords = chapters.reduce((sum, c) => sum + c.wordCount, 0);
  const majorEvents = chapters.filter(c => c.majorEvent).length;
  document.getElementById('stats').innerHTML = `
    <div class="stat"><strong>${chapters.length}</strong><span>Total Chapters</span></div>
    <div class="stat"><strong>${totalWords.toLocaleString()}</strong><span>Total Words</span></div>
    <div class="stat"><strong>${avg(chapters.map(c => c.wordCount)).toLocaleString()}</strong><span>Average Words</span></div>
    <div class="stat"><strong>${avg(chapters.map(c => c.conflictLevel))}</strong><span>Average Conflict</span></div>
    <div class="stat"><strong>${majorEvents}</strong><span>Major Events</span></div>
    <div class="stat"><strong>${mostCommon(chapters.map(c => c.chapterType))}</strong><span>Most Common Type</span></div>
  `;

  document.getElementById('feedback').innerHTML = getFeedback().map(n => `<div class="note">${escapeHtml(n)}</div>`).join('');

  document.getElementById('chapterList').innerHTML = chapters.length ? chapters.map((c, index) => `
    <article class="card">
      <h3>${escapeHtml(c.title)}</h3>
      <div class="meta">${c.wordCount.toLocaleString()} words • ${escapeHtml(c.chapterType)} • Conflict ${c.conflictLevel}/5 • ${c.majorEvent ? 'Major event' : 'No major event'} • ${c.worldTerms} new terms</div>
      ${c.targetWordCount ? `<div class="meta">Target: ${c.targetWordCount.toLocaleString()} words</div>` : ''}
      ${c.summary ? `<p>${escapeHtml(c.summary)}</p>` : ''}
      <button onclick="deleteChapter(${index})" class="danger">Delete</button>
    </article>
  `).join('') : '<p class="meta">No chapters yet.</p>';
}

function escapeHtml(text) {
  return String(text).replace(/[&<>'"]/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#039;', '"':'&quot;' }[char]));
}

function deleteChapter(index) {
  chapters.splice(index, 1);
  save();
  render();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  chapters.push({
    title: document.getElementById('title').value.trim(),
    wordCount: Number(document.getElementById('wordCount').value || 0),
    targetWordCount: Number(document.getElementById('targetWordCount').value || 0),
    chapterType: document.getElementById('chapterType').value,
    conflictLevel: Number(document.getElementById('conflictLevel').value),
    majorEvent: document.getElementById('majorEvent').value === 'true',
    worldTerms: Number(document.getElementById('worldTerms').value || 0),
    summary: document.getElementById('summary').value.trim(),
    createdAt: new Date().toISOString()
  });
  save();
  form.reset();
  conflictLevel.value = 3;
  conflictValue.textContent = '3';
  render();
});

document.getElementById('clearBtn').addEventListener('click', () => {
  if (confirm('Clear all saved chapters in this browser?')) {
    chapters = [];
    save();
    render();
  }
});

document.getElementById('exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(chapters, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'webnovel-pacing-data.json';
  a.click();
  URL.revokeObjectURL(url);
});

render();
