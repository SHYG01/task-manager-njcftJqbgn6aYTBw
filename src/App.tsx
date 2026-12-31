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
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    bar: 'bg-rose-500',
    dot: 'bg-rose-500',
  },
  medium: {
    label: '中',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    bar: 'bg-amber-500',
    dot: 'bg-amber-500',
  },
  low: {
    label: '低',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'bg-emerald-500',
    dot: 'bg-emerald-500',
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

  const tabs: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'active', label: '进行中' },
    { key: 'done', label: '已完成' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-slate-50 to-sky-50 py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        {/* 头部 */}
        <header className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center shadow-lg shadow-indigo-200">
            <ListTodo className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">智能任务管理</h1>
            <p className="text-sm text-slate-500 mt-0.5">高效规划 · 专注完成 · 轻松掌控每一天</p>
          </div>
        </header>

        {/* 统计卡片 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <StatCard icon={<Layers className="w-4 h-4" />} label="全部任务" value={stats.total} tone="indigo" />
          <StatCard icon={<CircleDashed className="w-4 h-4" />} label="进行中" value={stats.active} tone="sky" />
          <StatCard icon={<CheckCircle2 className="w-4 h-4" />} label="已完成" value={stats.done} tone="emerald" />
          <StatCard icon={<AlertCircle className="w-4 h-4" />} label="完成率" value={`${stats.rate}%`} tone="amber" />
        </div>

        {/* 添加任务 */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-4 sm:p-5 mb-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                placeholder="输入要做的事情，回车快速添加…"
                className="w-full h-11 pl-4 pr-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent bg-slate-50/50"
              />
            </div>
            <div className="flex gap-3">
              <div className="flex bg-slate-100 rounded-xl p-1">
                {(['high', 'medium', 'low'] as Priority[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPriority(p)}
                    className={`px-3 h-9 rounded-lg text-xs font-medium transition-colors ${
                      priority === p ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {priorityMeta[p].label}
                  </button>
                ))}
              </div>
              <button
                onClick={handleAdd}
                className="h-11 px-5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-1.5 shadow-md shadow-indigo-200"
              >
                <Plus className="w-4 h-4" />
                添加
              </button>
            </div>
          </div>
        </div>

        {/* 工具栏 */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索任务…"
              className="w-full h-10 pl-9 pr-3 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex bg-white border border-slate-200 rounded-xl p-1">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setStatusFilter(t.key)}
                  className={`px-3 h-8 rounded-lg text-xs font-medium transition-colors ${
                    statusFilter === t.key ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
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
                className="h-10 pl-3 pr-8 border border-slate-200 rounded-xl text-sm bg-white appearance-none focus:outline-none"
              >
                <option value="all">全部优先级</option>
                <option value="high">高</option>
                <option value="medium">中</option>
                <option value="low">低</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* 列表 */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-slate-400 text-sm">加载中，请稍候…</div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <ListTodo className="w-12 h-12 mx-auto mb-3 text-slate-200" />
              <p className="text-slate-500 text-sm">
                {tasks.length === 0 ? '暂无任务，添加第一件事吧' : '没有符合条件的任务'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((task) => {
                const meta = priorityMeta[task.priority];
                const isEditing = editingId === task.id;
                return (
                  <li key={task.id} className="flex items-center gap-3 px-4 sm:px-5 py-3.5 group hover:bg-slate-50/70 transition-colors">
                    <span className={`w-1 self-stretch rounded-full ${meta.bar}`} />
                    <button
                      onClick={() => handleToggle(task)}
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                        task.is_completed
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-slate-300 hover:border-indigo-400'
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
                            className="w-full h-8 px-2 border border-indigo-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                          />
                        </div>
                      ) : (
                        <span
                          onDoubleClick={() => startEdit(task)}
                          className={`block text-sm truncate ${
                            task.is_completed ? 'line-through text-slate-400' : 'text-slate-700'
                          }`}
                        >
                          {task.title}
                        </span>
                      )}
                    </div>

                    <span className={`hidden sm:inline-flex px-2 py-0.5 rounded-md text-xs border ${meta.badge}`}>
                      {meta.label}
                    </span>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!isEditing && (
                        <button
                          onClick={() => startEdit(task)}
                          className="w-8 h-8 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 flex items-center justify-center"
                          aria-label="编辑任务"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(task.id)}
                        className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center"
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
              className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1"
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
  tone: 'indigo' | 'sky' | 'emerald' | 'amber';
}) {
  const tones: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-600',
    sky: 'bg-sky-50 text-sky-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${tones[tone]}`}>{icon}</div>
      <div className="text-xl font-bold text-slate-800">{value}</div>
      <div className="text-xs text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}
