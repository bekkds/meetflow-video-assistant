// ===== Utilities =====
function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Set default date to today
document.addEventListener('DOMContentLoaded', () => {
  const dateInput = document.getElementById('meetingDate');
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }
});

// ===== Mock Data Generators =====
const mockAgenda = [
  { time: '0:00 - 0:05', topic: '开场与上次纪要回顾', owner: '主持人' },
  { time: '0:05 - 0:15', topic: 'Q3 数据复盘：用户增长 & 活跃度分析', owner: '张伟' },
  { time: '0:15 - 0:30', topic: '产品路线图讨论：移动端适配 vs AI 功能优先级', owner: '李娜 / 全体' },
  { time: '0:30 - 0:45', topic: '技术可行性评估与资源分配', owner: '王强' },
  { time: '0:45 - 0:55', topic: '确认里程碑时间节点 & 负责人', owner: '全体' },
  { time: '0:55 - 1:00', topic: '总结 & Action Items 确认', owner: '主持人' },
];

const mockBriefing = {
  background:
    '本次会议为 Q3 产品规划系列会议的第二轮。上次会议初步讨论了产品方向，本轮需确定具体优先级和执行计划。当前产品月活用户突破 50 万，但移动端用户占比偏低（仅 28%），移动端体验已成为用户反馈的高频问题。',
  carryOver: [
    '移动端响应式适配方案尚未确认 — 需本次定稿',
    'AI 推荐功能的模型选型（自研 vs 第三方）待决策',
    '设计团队将在本次会议展示移动端原型方案',
  ],
  focusPoints: [
    '数据驱动：基于用户增长数据和反馈确定功能优先级',
    '资源评估：当前技术团队 Q3 可用人力约 4.5 人月',
    '竞品动态：主要竞品已上线 AI 智能推荐功能，需尽快跟进',
  ],
};

const mockQuestions = [
  '移动端适配的优先级是否高于 AI 推荐功能？如并行推进，资源如何分配？',
  'AI 功能是采用自研模型还是接入第三方 API？对数据安全有何影响？',
  'Q3 的核心 OKR 指标（用户增长 vs 留存率）权重如何分配？',
  '设计团队移动端原型的完成进度如何？是否需要额外的设计评审？',
];

const mockSummary = {
  summary:
    '本次 Q3 产品路线图评审会围绕移动端适配和 AI 智能推荐两大核心功能展开讨论。会议确认了 Q3 的战略方向：以移动端适配为第一优先级，同步启动 AI 推荐功能的技术预研。月活增长 15% 的数据验证了产品发展势头，但移动端用户占比偏低的问题需要重点解决。',
  decisions: [
    'Q3 第一优先级：移动端全面适配，6月底完成核心页面适配',
    'AI 智能推荐功能启动技术预研，Q4 进入正式开发',
    '采用「自研模型 + 第三方 API 双路并行」策略，前期快速验证',
    '新增 1 名前端工程师专注移动端开发',
  ],
  todos: [
    { assignee: '王强', task: '完成移动端技术方案设计文档', deadline: '6月15日', priority: 'high' },
    { assignee: 'Sarah', task: '完成移动端用户调研报告', deadline: '6月10日', priority: 'high' },
    { assignee: '李娜', task: '输出 AI 推荐功能 PRD 初稿', deadline: '6月20日', priority: 'medium' },
    { assignee: '张伟', task: '梳理 Q3 用户增长数据周报模板', deadline: '6月8日', priority: 'low' },
    { assignee: '王强', task: '调研第三方 AI 推荐服务商并输出对比报告', deadline: '6月25日', priority: 'medium' },
  ],
  risks: [
    '移动端适配工作量可能被低估，建议预留 20% buffer 时间',
    'AI 推荐功能的数据量目前不足，自研模型短期内效果可能不理想',
    '新增前端工程师的招聘进度可能影响移动端开发启动时间',
  ],
  email: `主题：Q3 产品路线图评审会 — 会议纪要 & Action Items

各位好，

以下是今天 Q3 产品路线图评审会的纪要和待办事项。

【关键决定】
• Q3 第一优先级确定为移动端全面适配
• AI 推荐功能启动技术预研，Q4 进入正式开发

【Action Items】
1. 王强 — 移动端技术方案设计（截止：6月15日）
2. Sarah — 移动端用户调研报告（截止：6月10日）
3. 李娜 — AI 推荐功能 PRD 初稿（截止：6月20日）
4. 张伟 — 用户增长数据周报模板（截止：6月8日）

请各位确认自己的待办事项和时间节点，如有问题请及时沟通。

谢谢！`,
};

// ===== Pre-Meeting Generation =====
async function generatePreMeeting() {
  const title = document.getElementById('meetingTitle').value.trim();
  const attendees = document.getElementById('meetingAttendees').value.trim();
  const goal = document.getElementById('meetingGoal').value.trim();

  if (!title) {
    highlightField('meetingTitle');
    return;
  }

  const container = document.getElementById('preMeetingContent');

  // Show loading skeletons
  container.innerHTML = `
    <div class="pre-results">
      <div class="skeleton skeleton-card"></div>
      <div class="skeleton skeleton-card"></div>
      <div class="skeleton skeleton-card"></div>
    </div>
  `;

  await sleep(1200);

  // Generate agenda HTML
  const agendaItems = mockAgenda
    .map(
      (item, i) => `
    <li>
      <span class="li-bullet agenda-num">${i + 1}</span>
      <span><strong>${item.time}</strong> &nbsp;${item.topic} <span style="color:var(--text-tertiary);font-size:13px">— ${item.owner}</span></span>
    </li>`
    )
    .join('');

  // Generate briefing HTML
  const carryOverItems = mockBriefing.carryOver.map((item) => `<li>${item}</li>`).join('');
  const focusItems = mockBriefing.focusPoints.map((item) => `<li>${item}</li>`).join('');

  // Generate questions HTML
  const questionItems = mockQuestions
    .map(
      (q, i) => `
    <div class="question-item">
      <span class="question-num">${i + 1}</span>
      <span class="question-text">${q}</span>
    </div>`
    )
    .join('');

  container.innerHTML = `
    <div class="pre-results">
      <div class="result-card">
        <div class="result-card-header">
          <div class="result-card-icon agenda">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
          </div>
          <h3>会议议程</h3>
        </div>
        <ul>${agendaItems}</ul>
      </div>

      <div class="result-card">
        <div class="result-card-header">
          <div class="result-card-icon briefing">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          </div>
          <h3>会前简报</h3>
        </div>
        <div class="briefing-section">
          <div class="briefing-label">会议背景</div>
          <div class="briefing-content">${mockBriefing.background}</div>
        </div>
        <div class="briefing-section">
          <div class="briefing-label">上次遗留问题</div>
          <div class="briefing-content"><ul>${carryOverItems}</ul></div>
        </div>
        <div class="briefing-section">
          <div class="briefing-label">建议讨论重点</div>
          <div class="briefing-content"><ul>${focusItems}</ul></div>
        </div>
      </div>

      <div class="result-card">
        <div class="result-card-header">
          <div class="result-card-icon questions">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <h3>需要提前确认的问题</h3>
        </div>
        ${questionItems}
      </div>
    </div>
  `;

  scrollToSection('pre-meeting');
}

// ===== Post-Meeting Generation =====
async function generatePostMeeting() {
  const notes = document.getElementById('meetingNotes').value.trim();

  if (!notes) {
    highlightField('meetingNotes');
    return;
  }

  const container = document.getElementById('postMeetingContent');

  // Show loading skeletons
  container.innerHTML = `
    <div class="post-results">
      <div class="skeleton skeleton-card"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">
        <div class="skeleton skeleton-card"></div>
        <div class="skeleton skeleton-card"></div>
      </div>
    </div>
  `;

  await sleep(1500);

  const decisionsHtml = mockSummary.decisions
    .map(
      (d) => `
    <div class="decision-item">
      <span class="decision-icon">✓</span>
      <span>${d}</span>
    </div>`
    )
    .join('');

  const risksHtml = mockSummary.risks
    .map(
      (r) => `
    <div class="risk-item">
      <span class="risk-icon">!</span>
      <span>${r}</span>
    </div>`
    )
    .join('');

  container.innerHTML = `
    <div class="post-results">
      <div class="result-card">
        <div class="result-card-header">
          <div class="result-card-icon agenda">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
          <h3>会议摘要</h3>
        </div>
        <div class="summary-content">${mockSummary.summary}</div>
      </div>

      <div class="post-grid">
        <div class="result-card">
          <div class="result-card-header">
            <div class="result-card-icon questions" style="background:#dcfce7;color:#16a34a;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h3>关键决定</h3>
          </div>
          ${decisionsHtml}
        </div>

        <div class="result-card">
          <div class="result-card-header">
            <div class="result-card-icon" style="background:#fef2f2;color:#ef4444;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <h3>风险提醒</h3>
          </div>
          ${risksHtml}
        </div>
      </div>

      <div class="result-card">
        <div class="result-card-header">
          <div class="result-card-icon" style="background:#eff6ff;color:#3b82f6;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
          </div>
          <h3>跟进邮件草稿</h3>
        </div>
        <div class="email-draft">${mockSummary.email}</div>
      </div>
    </div>
  `;

  // Populate tracker
  populateTracker(mockSummary.todos);

  scrollToSection('post-meeting');
}

// ===== Action Tracker =====
let trackerData = [];

function populateTracker(todos) {
  trackerData = todos.map((t) => ({
    assignee: t.assignee,
    task: t.task,
    deadline: t.deadline,
    priority: t.priority,
    status: 'todo',
  }));

  renderTracker();
  updateStats();
}

function renderTracker() {
  const tbody = document.getElementById('trackerBody');
  if (trackerData.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="empty-table">
          <div class="empty-state small">
            <p>暂无待办事项，生成会议纪要后自动填充</p>
          </div>
        </td>
      </tr>`;
    return;
  }

  const avatarColors = ['avatar-1', 'avatar-2', 'avatar-3', 'avatar-4', 'avatar-5'];

  tbody.innerHTML = trackerData
    .map(
      (item, i) => `
    <tr>
      <td>
        <div class="assignee-cell">
          <div class="avatar ${avatarColors[i % avatarColors.length]}">${item.assignee[0]}</div>
          <span>${item.assignee}</span>
        </div>
      </td>
      <td>${item.task}</td>
      <td style="white-space:nowrap">${item.deadline}</td>
      <td><span class="priority-badge priority-${item.priority}">${priorityLabel(item.priority)}</span></td>
      <td>
        <button class="status-btn status-${item.status}" onclick="cycleStatus(${i})">
          ${statusIcon(item.status)} ${statusLabel(item.status)}
        </button>
      </td>
    </tr>`
    )
    .join('');
}

function cycleStatus(index) {
  const order = ['todo', 'progress', 'done'];
  const current = order.indexOf(trackerData[index].status);
  trackerData[index].status = order[(current + 1) % order.length];
  renderTracker();
  updateStats();
}

function updateStats() {
  const todo = trackerData.filter((t) => t.status === 'todo').length;
  const progress = trackerData.filter((t) => t.status === 'progress').length;
  const done = trackerData.filter((t) => t.status === 'done').length;

  document.getElementById('statTodo').textContent = todo;
  document.getElementById('statProgress').textContent = progress;
  document.getElementById('statDone').textContent = done;
}

function statusLabel(status) {
  const map = { todo: 'To Do', progress: 'In Progress', done: 'Done' };
  return map[status] || status;
}

function statusIcon(status) {
  const map = {
    todo: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/></svg>',
    progress: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>',
    done: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  };
  return map[status] || '';
}

function priorityLabel(p) {
  const map = { high: 'High', medium: 'Medium', low: 'Low' };
  return map[p] || p;
}

// ===== Helpers =====
function highlightField(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.borderColor = '#ef4444';
  el.style.boxShadow = '0 0 0 3px rgba(239,68,68,0.1)';
  el.focus();
  setTimeout(() => {
    el.style.borderColor = '';
    el.style.boxShadow = '';
  }, 2000);
}
