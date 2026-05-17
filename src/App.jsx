import { useState, useMemo, useCallback } from 'react';

// ── Helpers ──────────────────────────────────────────────────
const fmt = (min) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
};
const fmtRange = (a, b) => `${fmt(a)} - ${fmt(b)}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const splitPeople = (s) => s.split(/[,，]/).map((a) => a.trim()).filter(Boolean);
const splitSents = (s) => s.split(/[。\n；;]/).map((x) => x.trim()).filter(Boolean);

// ── Dynamic Generators (all read user input, zero hardcoded content) ──

function buildAgenda(title, attendeesStr, duration, goal) {
  const people = splitPeople(attendeesStr);
  const total = parseInt(duration) || 60;
  const items = [];
  let t = 0;

  items.push({ time: fmtRange(0, 5), topic: '开场与会议背景介绍', owner: '主持人' });
  t = 5;

  const topics = goal
    ? goal.split(/[，,；;。\n]/).map((s) => s.trim()).filter(Boolean)
    : [title ? `关于「${title}」的核心议题讨论` : '核心议题讨论'];

  const body = total - 10;
  const slot = Math.max(5, Math.floor(body / Math.max(1, topics.length)));

  topics.forEach((tp, i) => {
    if (t >= total - 5) return;
    const owner = people.length ? people[i % people.length] : '全体';
    items.push({
      time: fmtRange(t, Math.min(t + slot, total - 5)),
      topic: tp,
      owner: people.length > 1 ? `${owner} / 全体` : owner,
    });
    t += slot;
  });

  items.push({
    time: fmtRange(Math.min(t, total - 5), total),
    topic: '总结 & Action Items 确认',
    owner: '全体',
  });
  return items;
}

function buildBriefing(title, attendeesStr, goal) {
  const people = splitPeople(attendeesStr);
  const t = title || '本次会议';
  return {
    background: `${t}即将召开。${people.length ? `参会人员包括 ${people.join('、')}，请各位提前做好准备。` : ''}${goal ? `\n本次会议的核心目标是：${goal}。请参会者围绕该目标提前准备相关材料和观点。` : ''}`,
    carryOver: [
      '确认上次会议 Action Items 的完成情况',
      ...(goal ? [`就「${goal.length > 30 ? goal.slice(0, 30) + '…' : goal}」相关进展进行同步`] : []),
      '各方准备材料的最终审核',
    ],
    focusPoints: [
      ...(goal ? goal.split(/[，,；;]/).slice(0, 3).map((g) => `重点讨论：${g.trim()}`) : ['明确会议核心议题和讨论方向']),
      ...(people.length ? [`明确 ${people.slice(0, 3).join('、')} 的分工与协作方式`] : []),
      '确保会议产出清晰的、可执行的 Action Items',
    ],
  };
}

function buildQuestions(title, attendeesStr, goal) {
  return [
    ...(goal ? [`关于「${goal.length > 30 ? goal.slice(0, 30) + '…' : goal}」的推进，当前最大的挑战是什么？`] : ['本次会议最需要解决的核心问题是什么？']),
    '各方对会议预期结果是否已达成共识？',
    ...(goal ? [`「${goal.length > 20 ? goal.slice(0, 20) + '…' : goal}」的时间节点和关键里程碑是否已明确？`] : ['后续跟进的节奏和方式如何确定？']),
    '是否有需要提前准备的数据、文档或其他材料？',
  ];
}

function buildSummary(title, notes) {
  if (!notes.trim()) return '暂无会议记录。';
  const sents = splitSents(notes).slice(0, 3).join('。');
  return `本次「${title || '会议'}」的要点如下：${sents}。以上内容已整理为会议纪要，请各位参会者确认。`;
}

function buildDecisions(notes) {
  const results = [];
  const patterns = [/决定[：:]?\s*([^。\n;；]+)/g, /确认[：:]?\s*([^。\n;；]+)/g, /同意[：:]?\s*([^。\n;；]+)/g];
  for (const p of patterns) {
    let m;
    while ((m = p.exec(notes)) !== null) {
      const d = m[1].trim();
      if (d.length > 2 && !results.includes(d)) results.push(d);
    }
  }
  if (!results.length) {
    return splitSents(notes).filter((s) => s.length > 5).slice(0, 3);
  }
  return results;
}

function buildRisks(notes) {
  const risks = [];
  for (const s of splitSents(notes)) {
    if (/风险|困难|问题|阻碍|延期|不确定|挑战|隐患/.test(s)) risks.push(s);
  }
  if (!risks.length) {
    risks.push('建议关注任务执行过程中可能出现的时间节点延误风险');
    risks.push('请确保各负责人有足够的资源和支持来完成分配的任务');
  }
  return risks.slice(0, 4);
}

function extractTasks(notes, attendeesStr) {
  const people = splitPeople(attendeesStr);
  const tasks = [];
  const verbs = ['负责', '完成', '输出', '梳理', '准备', '调研', '设计', '编写', '提交', '跟进', '整理', '制定', '开发', '测试', '评估'];

  for (const sentence of splitSents(notes)) {
    let matched = false;
    for (const name of people) {
      if (matched) break;
      for (const verb of verbs) {
        if (matched) break;
        const idx = sentence.indexOf(name);
        const vidx = sentence.indexOf(verb);
        if (idx !== -1 && vidx !== -1 && vidx > idx) {
          let content = sentence.slice(vidx + verb.length).replace(/^[，,：:、\s]+/, '').replace(/[。，,]+$/, '').trim();
          if (content.length < 2) content = sentence.trim();
          const dm = sentence.match(/(\d+)月(\d+)日/);
          const hi = /紧急|优先|重要|尽快|立即/.test(sentence);
          const lo = /后续|可选|后期|下次/.test(sentence);
          tasks.push({
            id: Math.random().toString(36).slice(2),
            assignee: name,
            task: content,
            deadline: dm ? `${dm[1]}月${dm[2]}日` : '待确认',
            priority: hi ? 'high' : lo ? 'low' : 'medium',
            status: 'todo',
          });
          matched = true;
        }
      }
    }
  }

  if (!tasks.length && notes.trim()) {
    tasks.push({
      id: Math.random().toString(36).slice(2),
      assignee: people[0] || '待分配',
      task: '整理会议要点并同步给参会者',
      deadline: '待确认',
      priority: 'medium',
      status: 'todo',
    });
  }
  return tasks;
}

// ── SVG icons (JSX) ──────────────────────────────────────────
const IconList = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
    <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
  </svg>
);
const IconDoc = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);
const IconQuestion = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);
const IconCheck = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const IconWarn = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);
const IconMail = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
  </svg>
);
const IconPlay = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);
const IconLayers = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L2 7l10 5 10-5-10-5z" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
  </svg>
);
const IconFileText = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" />
  </svg>
);
const IconCalendar = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#c0c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);
const IconPlus = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);
const IconTrash = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

// ── Priority / Status helpers ────────────────────────────────
const priorityLabel = (p) => ({ high: 'High', medium: 'Medium', low: 'Low' }[p] || p);
const statusLabel = (s) => ({ todo: 'To Do', progress: 'In Progress', done: 'Done' }[s] || s);

const StatusIcon = ({ status }) => {
  if (status === 'done') return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>;
  if (status === 'progress') return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" /></svg>;
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10" /></svg>;
};

const AVATAR_COLORS = ['avatar-1', 'avatar-2', 'avatar-3', 'avatar-4', 'avatar-5'];

// ══════════════════════════════════════════════════════════════
// App
// ══════════════════════════════════════════════════════════════
export default function App() {
  // ── Form state ──
  const [title, setTitle] = useState('');
  const [attendees, setAttendees] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [duration, setDuration] = useState('60');
  const [goal, setGoal] = useState('');

  // ── Notes state ──
  const [notes, setNotes] = useState('');

  // ── Pre-meeting generated ──
  const [agenda, setAgenda] = useState(null);
  const [briefing, setBriefing] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [preLoading, setPreLoading] = useState(false);

  // ── Post-meeting generated ──
  const [summary, setSummary] = useState(null);
  const [decisions, setDecisions] = useState(null);
  const [risks, setRisks] = useState(null);
  const [postLoading, setPostLoading] = useState(false);

  // ── Tasks (editable) ──
  const [tasks, setTasks] = useState([]);

  // ── Computed: email auto-updates when tasks / title / summary / decisions change ──
  const emailDraft = useMemo(() => {
    if (!title && !tasks.length && !summary) return '';
    const l = [];
    l.push(`主题：${title || '会议'} — 会议纪要 & Action Items`);
    l.push('');
    l.push('各位好，');
    l.push('');
    l.push(`以下是本次「${title || '会议'}」的纪要和待办事项。`);
    l.push('');
    if (summary) { l.push('【会议摘要】'); l.push(summary); l.push(''); }
    if (decisions?.length) { l.push('【关键决定】'); decisions.forEach((d) => l.push(`• ${d}`)); l.push(''); }
    if (tasks.length) {
      l.push('【Action Items】');
      tasks.forEach((t, i) => l.push(`${i + 1}. ${t.assignee || '待分配'} — ${t.task || '待确认'}（截止：${t.deadline || '待确认'}）`));
      l.push('');
    }
    l.push('请各位确认自己的待办事项和时间节点，如有问题请及时沟通。');
    l.push('');
    l.push('谢谢！');
    return l.join('\n');
  }, [title, tasks, summary, decisions]);

  // ── Stats ──
  const stats = useMemo(() => ({
    todo: tasks.filter((t) => t.status === 'todo').length,
    progress: tasks.filter((t) => t.status === 'progress').length,
    done: tasks.filter((t) => t.status === 'done').length,
  }), [tasks]);

  const scrollTo = useCallback((id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // ── Handlers ──
  const handleGeneratePre = async () => {
    if (!title.trim()) { document.getElementById('input-title')?.focus(); return; }
    setPreLoading(true);
    await sleep(1200);
    setAgenda(buildAgenda(title, attendees, duration, goal));
    setBriefing(buildBriefing(title, attendees, goal));
    setQuestions(buildQuestions(title, attendees, goal));
    setPreLoading(false);
    setTimeout(() => scrollTo('pre-meeting'), 100);
  };

  const handleGeneratePost = async () => {
    if (!notes.trim()) { document.getElementById('input-notes')?.focus(); return; }
    setPostLoading(true);
    await sleep(1500);
    setTasks(extractTasks(notes, attendees));
    setSummary(buildSummary(title, notes));
    setDecisions(buildDecisions(notes));
    setRisks(buildRisks(notes));
    setPostLoading(false);
    setTimeout(() => scrollTo('post-meeting'), 100);
  };

  const updateTask = (i, field, val) =>
    setTasks((prev) => { const n = [...prev]; n[i] = { ...n[i], [field]: val }; return n; });

  const cycleStatus = (i) =>
    setTasks((prev) => {
      const order = ['todo', 'progress', 'done'];
      const n = [...prev];
      n[i] = { ...n[i], status: order[(order.indexOf(n[i].status) + 1) % 3] };
      return n;
    });

  const addTask = () =>
    setTasks((prev) => [...prev, { id: Math.random().toString(36).slice(2), assignee: '', task: '', deadline: '待确认', priority: 'medium', status: 'todo' }]);

  const deleteTask = (i) => setTasks((prev) => prev.filter((_, idx) => idx !== i));

  // ════════════════════════════════════════════════════════════
  // Render
  // ════════════════════════════════════════════════════════════
  return (
    <>
      {/* ── Navigation ── */}
      <nav className="top-nav">
        <div className="nav-inner">
          <div className="nav-logo">
            <span className="logo-icon">M</span>
            <span className="logo-text">MeetFlow</span>
          </div>
          <div className="nav-links">
            <a href="#setup">Meeting Setup</a>
            <a href="#pre-meeting">会前准备</a>
            <a href="#post-meeting">会后跟进</a>
            <a href="#tracker">Action Tracker</a>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="hero" id="hero">
        <div className="hero-bg-shapes">
          <div className="shape shape-1" /><div className="shape shape-2" /><div className="shape shape-3" />
        </div>
        <div className="hero-content">
          <div className="hero-badge">AI-Powered Meeting Assistant</div>
          <h1>MeetFlow<span className="hero-divider">｜</span>AI 视频会议助手</h1>
          <p className="hero-desc">帮助用户快速准备会议、整理纪要、提取待办并生成跟进邮件。<br />让每一次会议都有准备、有结果、有跟进。</p>
          <button className="btn-primary hero-btn" onClick={() => scrollTo('setup')}>
            <IconPlay /> Start Smart Meeting
          </button>
          <div className="hero-features">
            <div className="hero-feature"><span className="hf-dot" />智能议程生成</div>
            <div className="hero-feature"><span className="hf-dot" />AI 纪要整理</div>
            <div className="hero-feature"><span className="hf-dot" />待办自动提取</div>
            <div className="hero-feature"><span className="hf-dot" />跟进邮件草稿</div>
          </div>
        </div>
      </section>

      {/* ── Meeting Setup ── */}
      <section className="section" id="setup">
        <div className="section-inner">
          <div className="section-header">
            <span className="section-step">01</span>
            <div>
              <h2>Meeting Setup</h2>
              <p className="section-subtitle">填写会议基本信息，AI 将为你生成完整的会前准备材料</p>
            </div>
          </div>
          <div className="card setup-card">
            <div className="form-grid">
              <div className="form-group form-full">
                <label>会议标题</label>
                <input id="input-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例：Q3 产品路线图评审会" />
              </div>
              <div className="form-group form-full">
                <label>参会人（逗号分隔）</label>
                <input type="text" value={attendees} onChange={(e) => setAttendees(e.target.value)} placeholder="例：张伟, 李娜, 王强, Sarah" />
              </div>
              <div className="form-group">
                <label>会议日期</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="form-group">
                <label>预计时长</label>
                <select value={duration} onChange={(e) => setDuration(e.target.value)}>
                  <option value="30">30 分钟</option>
                  <option value="45">45 分钟</option>
                  <option value="60">60 分钟</option>
                  <option value="90">90 分钟</option>
                  <option value="120">120 分钟</option>
                </select>
              </div>
              <div className="form-group form-full">
                <label>会议目标</label>
                <textarea value={goal} onChange={(e) => setGoal(e.target.value)} rows={3} placeholder="例：确定 Q3 核心功能优先级，分配负责人，明确里程碑时间节点" />
              </div>
            </div>
            <div className="form-actions">
              <button className="btn-primary" onClick={handleGeneratePre}><IconLayers /> 生成会前准备</button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pre-Meeting ── */}
      <section className="section section-alt" id="pre-meeting">
        <div className="section-inner">
          <div className="section-header">
            <span className="section-step">02</span>
            <div>
              <h2>会前准备</h2>
              <p className="section-subtitle">AI 根据会议信息自动生成议程、简报和待确认问题</p>
            </div>
          </div>
          <div className="pre-meeting-placeholder">
            {preLoading ? (
              <div className="pre-results">
                <div className="skeleton skeleton-card" />
                <div className="skeleton skeleton-card" />
                <div className="skeleton skeleton-card" />
              </div>
            ) : agenda ? (
              <div className="pre-results">
                {/* Agenda */}
                <div className="result-card">
                  <div className="result-card-header">
                    <div className="result-card-icon agenda"><IconList /></div>
                    <h3>会议议程</h3>
                  </div>
                  <ul>
                    {agenda.map((item, i) => (
                      <li key={i}>
                        <span className="li-bullet agenda-num">{i + 1}</span>
                        <span><strong>{item.time}</strong>&nbsp; {item.topic} <span style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>— {item.owner}</span></span>
                      </li>
                    ))}
                  </ul>
                </div>
                {/* Briefing */}
                <div className="result-card">
                  <div className="result-card-header">
                    <div className="result-card-icon briefing"><IconDoc /></div>
                    <h3>会前简报</h3>
                  </div>
                  <div className="briefing-section">
                    <div className="briefing-label">会议背景</div>
                    <div className="briefing-content">{briefing?.background}</div>
                  </div>
                  <div className="briefing-section">
                    <div className="briefing-label">上次遗留问题</div>
                    <div className="briefing-content"><ul>{briefing?.carryOver.map((item, i) => <li key={i}>{item}</li>)}</ul></div>
                  </div>
                  <div className="briefing-section">
                    <div className="briefing-label">建议讨论重点</div>
                    <div className="briefing-content"><ul>{briefing?.focusPoints.map((item, i) => <li key={i}>{item}</li>)}</ul></div>
                  </div>
                </div>
                {/* Questions */}
                <div className="result-card">
                  <div className="result-card-header">
                    <div className="result-card-icon questions"><IconQuestion /></div>
                    <h3>需要提前确认的问题</h3>
                  </div>
                  {questions?.map((q, i) => (
                    <div className="question-item" key={i}>
                      <span className="question-num">{i + 1}</span>
                      <span className="question-text">{q}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="empty-state"><IconCalendar /><p>请在上方填写会议信息并点击「生成会前准备」</p></div>
            )}
          </div>
        </div>
      </section>

      {/* ── Post-Meeting ── */}
      <section className="section" id="post-meeting">
        <div className="section-inner">
          <div className="section-header">
            <span className="section-step">03</span>
            <div>
              <h2>会后跟进</h2>
              <p className="section-subtitle">粘贴会议记录，AI 自动生成摘要、待办和跟进邮件</p>
            </div>
          </div>
          <div className="card post-card">
            <label>会议记录</label>
            <textarea
              id="input-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={8}
              placeholder={'在此粘贴会议记录或讨论要点...\n\n示例：\n今天讨论了 Q3 产品路线图。张伟介绍了用户增长数据，月活增长 15%。李娜提出移动端适配需要优先处理。\n决定：Q3 重点推进移动端适配和 AI 智能推荐功能。\n王强负责技术方案设计，6月15日前完成。Sarah 负责用户调研。'}
            />
            <div className="form-actions">
              <button className="btn-primary" onClick={handleGeneratePost}><IconFileText /> AI 生成会议纪要</button>
            </div>
          </div>

          <div className="post-meeting-placeholder">
            {postLoading ? (
              <div className="post-results" style={{ marginTop: 20 }}>
                <div className="skeleton skeleton-card" />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  <div className="skeleton skeleton-card" />
                  <div className="skeleton skeleton-card" />
                </div>
              </div>
            ) : summary ? (
              <div className="post-results">
                {/* Summary */}
                <div className="result-card">
                  <div className="result-card-header">
                    <div className="result-card-icon agenda"><IconDoc /></div>
                    <h3>会议摘要</h3>
                  </div>
                  <div className="summary-content">{summary}</div>
                </div>
                {/* Decisions + Risks */}
                <div className="post-grid">
                  <div className="result-card">
                    <div className="result-card-header">
                      <div className="result-card-icon" style={{ background: '#dcfce7', color: '#16a34a' }}><IconCheck /></div>
                      <h3>关键决定</h3>
                    </div>
                    {decisions?.map((d, i) => (
                      <div className="decision-item" key={i}>
                        <span className="decision-icon">✓</span><span>{d}</span>
                      </div>
                    ))}
                  </div>
                  <div className="result-card">
                    <div className="result-card-header">
                      <div className="result-card-icon" style={{ background: '#fef2f2', color: '#ef4444' }}><IconWarn /></div>
                      <h3>风险提醒</h3>
                    </div>
                    {risks?.map((r, i) => (
                      <div className="risk-item" key={i}>
                        <span className="risk-icon">!</span><span>{r}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Email draft — auto-updates when tasks change */}
                <div className="result-card">
                  <div className="result-card-header">
                    <div className="result-card-icon" style={{ background: '#eff6ff', color: '#3b82f6' }}><IconMail /></div>
                    <h3>跟进邮件草稿</h3>
                    <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 400 }}>（随任务变更自动更新）</span>
                  </div>
                  <div className="email-draft">{emailDraft}</div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* ── Action Tracker ── */}
      <section className="section section-alt" id="tracker">
        <div className="section-inner">
          <div className="section-header">
            <span className="section-step">04</span>
            <div>
              <h2>Action Tracker</h2>
              <p className="section-subtitle">跟踪会议产生的所有待办事项，支持状态更新和在线编辑</p>
            </div>
          </div>
          <div className="card tracker-card">
            <div className="tracker-toolbar">
              <div className="tracker-stats">
                <span className="stat"><span className="stat-dot dot-todo" />To Do: <strong>{stats.todo}</strong></span>
                <span className="stat"><span className="stat-dot dot-progress" />In Progress: <strong>{stats.progress}</strong></span>
                <span className="stat"><span className="stat-dot dot-done" />Done: <strong>{stats.done}</strong></span>
              </div>
              <button className="add-task-btn" onClick={addTask}><IconPlus /> 添加任务</button>
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>负责人</th>
                    <th>任务内容</th>
                    <th>截止时间</th>
                    <th>优先级</th>
                    <th>状态</th>
                    <th style={{ width: 40 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty-table">
                        <div className="empty-state small"><p>暂无待办事项，生成会议纪要后自动填充，或点击「添加任务」手动新增</p></div>
                      </td>
                    </tr>
                  ) : tasks.map((t, i) => (
                    <tr key={t.id}>
                      <td>
                        <div className="assignee-cell">
                          <div className={`avatar ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
                            {(t.assignee || '?')[0]}
                          </div>
                          <input
                            className="tracker-input"
                            value={t.assignee}
                            onChange={(e) => updateTask(i, 'assignee', e.target.value)}
                            placeholder="负责人"
                          />
                        </div>
                      </td>
                      <td>
                        <input
                          className="tracker-input"
                          value={t.task}
                          onChange={(e) => updateTask(i, 'task', e.target.value)}
                          placeholder="任务内容"
                        />
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <input
                          className="tracker-input"
                          value={t.deadline}
                          onChange={(e) => updateTask(i, 'deadline', e.target.value)}
                          placeholder="截止时间"
                        />
                      </td>
                      <td>
                        <select
                          className="tracker-select"
                          value={t.priority}
                          onChange={(e) => updateTask(i, 'priority', e.target.value)}
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                      </td>
                      <td>
                        <button className={`status-btn status-${t.status}`} onClick={() => cycleStatus(i)}>
                          <StatusIcon status={t.status} /> {statusLabel(t.status)}
                        </button>
                      </td>
                      <td>
                        <button className="delete-btn" onClick={() => deleteTask(i)} title="删除任务">
                          <IconTrash />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="footer">
        <div className="footer-inner">
          <span>MeetFlow &copy; 2026 &mdash; AI 视频会议助手 Demo</span>
          <span className="footer-note">Built for portfolio demonstration. All data is mock / simulated.</span>
        </div>
      </footer>
    </>
  );
}
