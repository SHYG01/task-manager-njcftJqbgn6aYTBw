import { useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from 'react';
import {
  Plus,
  Trash2,
  Check,
  Search,
  ListTodo,
  Pencil,
  X,
  CircleDashed,
  CheckCircle2,
  Layers,
  AlertCircle,
  ChevronDown,
  CalendarDays,
} from 'lucide-react';
import { supabase } from './lib/supabase';

type Priority = 'high' | 'medium' | 'low';
type StatusFilter = 'all' | 'active' | 'done';

interface Task {
  id: string;
  title: string;
  priority: Priority;
  is_completed: boolean;
  _created_at: string;
}

const priorityMeta: Record<Priority, { label: string; badge: string; bar: string; dot: string }> = {
  high: {
    label: '高',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
    bar: 'from-rose-500 to-pink-500',
    dot: 'bg-rose-400',
  },
  medium: {
    label: '中',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    bar: 'from-amber-500 to-yellow-400',
    dot: 'bg-amber-400',
  },
  low: {
    label: '低',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    bar: 'from-emerald-500 to-teal-400',
    dot: 'bg-emerald-400',
  },
};

const priorityOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | Priority>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const editInputRef = useRef<HTMLInputElement>(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('_created_at', { ascending: false });
    if (!error && data) setTasks(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleAdd = async () => {
    const text = title.trim();
    if (!text) return;
    const { error } = await supabase
      .from('tasks')
      .insert({ title: text, priority, is_completed: false });
    if (!error) {
      setTitle('');
      setPriority('medium');
      fetchTasks();
    }
  };

  const handleToggle = async (task: Task) => {
    await supabase
      .from('tasks')
      .update({ is_completed: !task.is_completed })
      .eq('id', task.id);
    fetchTasks();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('tasks').delete().eq('id', id);
    fetchTasks();
  };

  const startEdit = (task: Task) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setTimeout(() => editInputRef.current?.focus(), 0);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
  };

  const saveEdit = async (task: Task) => {
    const text = editTitle.trim();
    if (text && text !== task.title) {
      await supabase.from('tasks').update({ title: text }).eq('id', task.id);
    }
    cancelEdit();
    fetchTasks();
  };

  const clearCompleted = async () => {
    await supabase.from('tasks').delete().eq('is_completed', true);
    fetchTasks();
  };

  const filtered = useMemo(() => {
    return tasks
      .filter((t) => {
        if (statusFilter === 'active' && t.is_completed) return false;
        if (statusFilter === 'done' && !t.is_completed) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
  }, [tasks, statusFilter, priorityFilter, search]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.is_completed).length;
    const active = total - done;
    const rate = total === 0 ? 0 : Math.round((done / total) * 100);
    return { total, done, active, rate };
  }, [tasks]);

  const today = new Date().toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });

  const tabs: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'active', label: '进行中' },
    { key: 'done', label: '已完成' },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0b1020] py-10 px-4 sm:px-6">
      {/* 背景发光光斑 */}
      <div className="pointer-events-none absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-violet-600/30 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-32 w-[26rem] h-[26rem] rounded-full bg-sky-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/4 w-[26rem] h-[26rem] rounded-full bg-pink-500/20 blur-3xl" />

      <div className="relative max-w-3xl mx-auto">
        {/* 头部 */}
        <header className="flex items-center justify-between mb-8 fade-up">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-sky-500 flex items-center justify-center shadow-lg shadow-violet-500/40">
                <ListTodo className="w-7 h-7 text-white" />
              </div>
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-sky-500 blur-md -z-10 opacity-60" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-white via-violet-200 to-sky-200 bg-clip-text text-transparent">
                智能任务管理
              </h1>
              <p className="text-sm text-slate-400 mt-0.5">高效规划 · 专注完成 · 轻松掌控每一天</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300 bg-white/5 backdrop-blur px-3 py-1.5 rounded-full border border-white/10">
            <CalendarDays className="w-3.5 h-3.5 text-violet-300" />
            {today}
          </div>
        </header>

        {/* 统计卡片 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 fade-up">
          <StatCard icon={<Layers className="w-4 h-4" />} label="全部任务" value={stats.total} tone="violet" />
          <StatCard icon={<CircleDashed className="w-4 h-4" />} label="进行中" value={stats.active} tone="sky" />
          <StatCard icon={<CheckCircle2 className="w-4 h-4" />} label="已完成" value={stats.done} tone="emerald" />
          <StatCard icon={<AlertCircle className="w-4 h-4" />} label="完成率" value={`${stats.rate}%`} tone="amber" />
        </div>

        {/* 完成进度条 */}
        <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 px-4 py-3 mb-5 fade-up">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
            <span>今日完成进度</span>
            <span className="font-semibold text-white">{stats.rate}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500 shadow-[0_0_12px_rgba(168,85,247,0.6)] transition-all duration-500"
              style={{ width: `${stats.rate}%` }}
            />
          </div>
        </div>

        {/* 添加任务 */}
        <div className="bg-white/[0.06] backdrop-blur-xl rounded-2xl border border-white/10 p-4 sm:p-5 mb-5 shadow-xl shadow-black/20 fade-up">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                placeholder="输入要做的事情，回车快速添加…"
                className="w-full h-11 pl-4 pr-3 border border-white/10 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-400/50 focus:border-transparent bg-white/5"
              />
            </div>
            <div className="flex gap-3">
              <div className="flex bg-white/5 rounded-xl p-1">
                {(['high', 'medium', 'low'] as Priority[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPriority(p)}
                    className={`px-3 h-9 rounded-lg text-xs font-medium transition-colors ${
                      priority === p
                        ? 'bg-gradient-to-r from-violet-500/80 to-sky-500/80 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {priorityMeta[p].label}
                  </button>
                ))}
              </div>
              <button
                onClick={handleAdd}
                className="h-11 px-5 bg-gradient-to-r from-violet-600 to-sky-600 text-white rounded-xl text-sm font-medium hover:opacity-90 active:scale-95 transition-all flex items-center gap-1.5 shadow-lg shadow-violet-600/30"
              >
                <Plus className="w-4 h-4" />
                添加
              </button>
            </div>
          </div>
        </div>

        {/* 工具栏 */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4 fade-up">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索任务…"
              className="w-full h-10 pl-9 pr-3 border border-white/10 rounded-xl text-sm text-white placeholder:text-slate-500 bg-white/5 focus:outline-none focus:ring-2 focus:ring-violet-400/50"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex bg-white/5 border border-white/10 rounded-xl p-1">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setStatusFilter(t.key)}
                  className={`px-3 h-8 rounded-lg text-xs font-medium transition-colors ${
                    statusFilter === t.key
                      ? 'bg-gradient-to-r from-violet-600 to-sky-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'all' | Priority)}
                className="h-10 pl-3 pr-8 border border-white/10 rounded-xl text-sm text-white bg-slate-900 appearance-none focus:outline-none"
              >
                <option value="all" className="bg-slate-900">全部优先级</option>
                <option value="high" className="bg-slate-900">高</option>
                <option value="medium" className="bg-slate-900">中</option>
                <option value="low" className="bg-slate-900">低</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* 列表 */}
        <div className="bg-white/[0.06] backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-xl shadow-black/20 fade-up">
          {loading ? (
            <div className="py-16 text-center text-slate-400 text-sm">加载中，请稍候…</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-3">
                <ListTodo className="w-8 h-8 text-slate-500" />
              </div>
              <p className="text-slate-400 text-sm">
                {tasks.length === 0 ? '暂无任务，添加第一件事吧' : '没有符合条件的任务'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/10">
              {filtered.map((task) => {
                const meta = priorityMeta[task.priority];
                const isEditing = editingId === task.id;
                return (
                  <li key={task.id} className="flex items-center gap-3 px-4 sm:px-5 py-3.5 group hover:bg-white/5 transition-colors">
                    <span className={`w-1 self-stretch rounded-full bg-gradient-to-b ${meta.bar}`} />
                    <button
                      onClick={() => handleToggle(task)}
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                        task.is_completed
                          ? 'bg-emerald-500 border-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                          : 'border-slate-500 hover:border-violet-400'
                      }`}
                      aria-label="切换完成状态"
                    >
                      {task.is_completed && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            ref={editInputRef}
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit(task);
                              if (e.key === 'Escape') cancelEdit();
                            }}
                            onBlur={() => saveEdit(task)}
                            className="w-full h-8 px-2 border border-violet-400/50 rounded-lg text-sm text-white bg-white/5 focus:outline-none focus:ring-2 focus:ring-violet-400/30"
                          />
                        </div>
                      ) : (
                        <span
                          onDoubleClick={() => startEdit(task)}
                          className={`block text-sm truncate ${
                            task.is_completed ? 'line-through text-slate-500' : 'text-slate-100'
                          }`}
                        >
                          {task.title}
                        </span>
                      )}
                    </div>

                    <span className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs border ${meta.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!isEditing && (
                        <button
                          onClick={() => startEdit(task)}
                          className="w-8 h-8 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-violet-500/10 flex items-center justify-center"
                          aria-label="编辑任务"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(task.id)}
                        className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center"
                        aria-label="删除任务"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {tasks.some((t) => t.is_completed) && (
          <div className="flex justify-end mt-4">
            <button
              onClick={clearCompleted}
              className="text-xs text-slate-400 hover:text-rose-300 flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              清空已完成任务
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  tone: 'violet' | 'sky' | 'emerald' | 'amber';
}) {
  const tones: Record<string, string> = {
    violet: 'bg-violet-500/15 text-violet-300',
    sky: 'bg-sky-500/15 text-sky-300',
    emerald: 'bg-emerald-500/15 text-emerald-300',
    amber: 'bg-amber-500/15 text-amber-300',
  };
  return (
    <div className="bg-white/[0.06] backdrop-blur-xl rounded-2xl border border-white/10 p-4 shadow-lg shadow-black/20 hover:-translate-y-0.5 transition-all">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${tones[tone]}`}>{icon}</div>
      <div className="text-xl font-bold text-white tabular-nums">{value}</div>
      <div className="text-xs text-slate-400 mt-0.5">{label}</div>
    </div>
  );
}
