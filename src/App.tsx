import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar as CalendarIcon,
  CheckSquare,
  FileUp,
  FileText,
  Sparkles,
  HelpCircle,
  Clock,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  Layers,
  ArrowRight,
  X
} from 'lucide-react';

// === Type Definitions ===
interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  description: string;
  fileName?: string;
  fileSize?: string;
  fileType?: string;
}

interface UserTask {
  id: string;
  title: string;
  priority: 'high' | 'medium' | 'low';
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  category: string;
  attachments?: TaskAttachment[];
}

interface TaskAttachment {
  name: string;
  size: string;
  type: string;
}

interface RecommendedTask {
  id: string;
  title: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
}

export default function App() {
  // --- Persistent States from LocalStorage ---
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<UserTask[]>([]);
  
  // --- My Assigned Role & 1-Year Development Plan ---
  const [userAssignedRole, setUserAssignedRole] = useState<string>('');
  const [userYearlyPlan, setUserYearlyPlan] = useState<string>('');
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);

  // Initialize states with local data or defaults on mount
  useEffect(() => {
    const savedEvents = localStorage.getItem('gemini_events_list');
    const savedTasks = localStorage.getItem('gemini_tasks_list');
    const savedRole = localStorage.getItem('user_assigned_role');
    const savedPlan = localStorage.getItem('user_yearly_plan');

    // Load Role Profile
    if (savedRole) {
      setUserAssignedRole(savedRole);
    } else {
      const defaultRole = "브랜드 마케팅 매니저 (SNS 마케팅 채널 관리, 브랜드 캠페인 기획, 제품 카탈로그 및 홍보 콘텐츠 제작 담당)";
      setUserAssignedRole(defaultRole);
      localStorage.setItem('user_assigned_role', defaultRole);
    }

    // Load Development Plan
    if (savedPlan) {
      setUserYearlyPlan(savedPlan);
    } else {
      const defaultPlan = "데이터 기반 퍼포먼스 광고 지표 분석 역량 강화 및 마케팅 포트폴리오 3건 완성";
      setUserYearlyPlan(defaultPlan);
      localStorage.setItem('user_yearly_plan', defaultPlan);
    }

    // Load Events
    if (savedEvents) {
      try { setEvents(JSON.parse(savedEvents)); } catch (e) { console.error(e); }
    } else {
      // Setup default events for June 2026
      const defaultEvents: CalendarEvent[] = [
        {
          id: 'e1',
          title: '브랜드 인스타그램 마케팅 기획 검토 및 피드백',
          date: '2026-06-28',
          time: '14:00',
          description: '기획 부서에서 올린 초안 문서를 검토하고 피드백 가이드라인 작성',
          fileName: 'marketing_campaign_draft.pdf',
          fileSize: '1.8 MB'
        },
        {
          id: 'e2',
          title: '노션 자동화 연동 파이프라인 정기 테스트',
          date: '2026-06-30',
          time: '10:30',
          description: '스마트 스케줄러 데이터 Notion DB 전송 동기화 API 연결 상태 확인'
        }
      ];
      setEvents(defaultEvents);
      localStorage.setItem('gemini_events_list', JSON.stringify(defaultEvents));
    }

    // Load Tasks
    if (savedTasks) {
      try { setTasks(JSON.parse(savedTasks)); } catch (e) { console.error(e); }
    } else {
      // Setup default tasks
      const defaultTasks: UserTask[] = [
        {
          id: 't1',
          title: '브랜드 홍보 리플렛 카피라이팅 작성 완료',
          priority: 'high',
          dueDate: '2026-06-29',
          completed: false,
          category: '기획'
        },
        {
          id: 't2',
          title: '노션 데이터베이스 연결 가이드 매뉴얼 정독',
          priority: 'medium',
          dueDate: '2026-06-28',
          completed: true,
          category: '학습'
        },
        {
          id: 't3',
          title: 'AI 추천 업무 리스트 검토 및 차주 스케줄 배정',
          priority: 'low',
          dueDate: '2026-07-02',
          completed: false,
          category: '스케줄'
        }
      ];
      setTasks(defaultTasks);
      localStorage.setItem('gemini_tasks_list', JSON.stringify(defaultTasks));
    }

    // Load Notion Config
    const savedNotionApiKey = localStorage.getItem('notion_api_key');
    const savedNotionDbId = localStorage.getItem('notion_database_id');
    const savedNotionSync = localStorage.getItem('notion_sync_enabled');
    if (savedNotionApiKey) setNotionApiKey(savedNotionApiKey);
    if (savedNotionDbId) setNotionDatabaseId(savedNotionDbId);
    if (savedNotionSync) setNotionSyncEnabled(savedNotionSync === 'true');
  }, []);

  const saveEventsToStorage = (updated: CalendarEvent[]) => {
    setEvents(updated);
    localStorage.setItem('gemini_events_list', JSON.stringify(updated));
  };

  const saveTasksToStorage = (updated: UserTask[]) => {
    setTasks(updated);
    localStorage.setItem('gemini_tasks_list', JSON.stringify(updated));
  };

  const handleSaveProfile = () => {
    localStorage.setItem('user_assigned_role', userAssignedRole);
    localStorage.setItem('user_yearly_plan', userYearlyPlan);
    setIsEditingProfile(false);
    // Automatically trigger fresh recommendations using new role metadata!
    handleRegenerateAiRecommendations();
  };

  // --- UI Interactive States ---
  const [activeFormTab, setActiveFormTab] = useState<'event' | 'task'>('event');
  const [showNotionModal, setShowNotionModal] = useState(false);
  const [currentDate, setCurrentDate] = useState<Date>(new Date('2026-06-28')); // June 2026 start
  const [selectedDateStr, setSelectedDateStr] = useState<string>('2026-06-28');
  
  // Event Form Input States
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('2026-06-28');
  const [eventTime, setEventTime] = useState('12:00');
  const [eventDesc, setEventDesc] = useState('');
  const [attachedFile, setAttachedFile] = useState<{ name: string; size: string; data: string; mimeType: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // File Parsing States
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [parseResult, setParseResult] = useState<{ events: number; tasks: number } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  // Task Form Input States
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDate, setTaskDate] = useState('2026-06-28');
  const [taskPriority, setTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [taskCategory, setTaskCategory] = useState('기본 업무');
  const [taskAttachments, setTaskAttachments] = useState<TaskAttachment[]>([]);
  const taskFileInputRef = useRef<HTMLInputElement>(null);

  // --- AI Recommendations State ---
  const [recommendations, setRecommendations] = useState<RecommendedTask[]>([
    {
      id: 'rec1',
      title: '나의 브랜드 마케터 직무 맞춤 분석 수행하기',
      reason: '현재 설정된 마케팅 기획 직무 흐름에 부합하는 소셜 미디어 트렌드 조사를 추천합니다.',
      priority: 'high'
    },
    {
      id: 'rec2',
      title: '발전계획 연동: 데이터 분석 정규 교육 일정 수립',
      reason: '1년 발전계획인 광고 지표 분석 역량 강화를 위해 일주일 내 관련 자격증 스터디 범위를 설정해보세요.',
      priority: 'medium'
    },
    {
      id: 'rec3',
      title: '미완료 핵심 태스크 및 파일 첨부 일정 확인',
      reason: '현재 기한이 도래했거나 미완료 상태인 주간 기획 업무가 1건 남아 있습니다.',
      priority: 'low'
    }
  ]);
  const [isGeneratingAiRec, setIsGeneratingAiRec] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // --- Notion Auto-Sync State ---
  const [notionApiKey, setNotionApiKey] = useState<string>('');
  const [notionDatabaseId, setNotionDatabaseId] = useState<string>('');
  const [notionSyncEnabled, setNotionSyncEnabled] = useState<boolean>(false);
  const [notionSyncStatus, setNotionSyncStatus] = useState<string | null>(null);
  const [isSyncingToNotion, setIsSyncingToNotion] = useState(false);

  // --- Helper: Generate Custom AI Recommendations based on role + yearly plan + tasks ---
  const handleRegenerateAiRecommendations = async () => {
    setIsGeneratingAiRec(true);
    setAiError(null);
    try {
      const prompt = `당신은 사용자의 [담당 업무]와 [1년 발전 계획], 그리고 현재 [일정 및 할 일] 데이터를 분석하여 가장 실질적인 시너지와 자기계발을 도모할 수 있는 다음 행동 요령 3가지를 추천해주는 업무 효율성 코치입니다.

사용자의 인적 프로필 정보:
- 나의 담당 업무: ${userAssignedRole || '미설정'}
- 1년 발전 계획: ${userYearlyPlan || '미설정'}

현재 등록된 일정 목록:
${JSON.stringify(events.map(e => ({ title: e.title, date: e.date, time: e.time, desc: e.description })))}

현재 등록된 업무 목록:
${JSON.stringify(tasks.map(t => ({ title: t.title, dueDate: t.dueDate, priority: t.priority, completed: t.completed })))}

위의 데이터를 종합 분석하여, 사용자가 본인의 "담당 업무"를 더 효율적으로 처리하도록 돕거나 "1년 발전 계획" 성장에 다가설 수 있는 구체적인 실행 과제 3가지를 한국어로 맞춤 추천해주세요.
단순히 일정에 적힌 일을 반복하는 것을 피하고, '이러한 업무를 담당하고 있으므로 ~를 병행해보면 어떨까요?' 혹은 '발전 계획 달성을 위해 오늘의 할 일 외에 ~를 기획해보세요'와 같은 생산성 촉진 행동을 제안하십시오.

반드시 다음 형식의 순수한 JSON 배열 형태로만 대답하세요 (추가 설명 텍스트나 markdown backticks는 일절 금지, JSON 포맷만 반환):
[
  {
    "id": "rec_1",
    "title": "추천 업무 요약 제목 (예: 광고 지표 모니터링 대시보드 구조화)",
    "reason": "사용자의 브랜드 마케터 업무 범위 및 광고 분석 역량 성장 계획을 보완하기 위해 이 행동을 제안합니다.",
    "priority": "high 또는 medium 또는 low"
  },
  ...
]`;

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gemini-3.5-flash',
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          systemInstruction: 'You are an elite productivity strategist who only answers with a valid JSON array matching the exact structure requested.',
          temperature: 0.3
        })
      });

      if (!response.ok) {
        throw new Error('API 호출에 실패했습니다.');
      }

      // Read SSE stream
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let rawText = '';
      if (reader) {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.substring(6).trim();
              if (dataStr === '[DONE]') continue;
              try {
                const payload = JSON.parse(dataStr);
                if (payload.text) {
                  rawText += payload.text;
                }
              } catch (e) {}
            }
          }
        }
      }

      // Clean up markdown block if model wrapped it in ```json ... ```
      let cleanedText = rawText.trim();
      if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      }

      const parsedArray = JSON.parse(cleanedText);
      if (Array.isArray(parsedArray)) {
        setRecommendations(parsedArray.map((item: any, index: number) => ({
          id: `ai-rec-${index}-${Date.now()}`,
          title: item.title || '추천 업무',
          reason: item.reason || '현재 프로필 및 업무 상태를 기반으로 추천된 항목입니다.',
          priority: ['high', 'medium', 'low'].includes(item.priority) ? item.priority : 'medium'
        })));
      } else {
        throw new Error('올바른 배열 형식의 추천 데이터가 아닙니다.');
      }
    } catch (err: any) {
      console.error('AI Recommendation Error:', err);
      setAiError('Gemini API 연동 중 오류가 발생했거나 API 키가 설정되지 않았습니다. 사용자의 담당 업무와 발전 계획에 기초한 최적의 디폴트 추천을 표시합니다.');
    } finally {
      setIsGeneratingAiRec(false);
    }
  };

  // --- Notion Auto-Sync ---
  const handleNotionSync = async (items: any[]) => {
    if (!notionSyncEnabled || !notionApiKey || !notionDatabaseId) return;
    setIsSyncingToNotion(true);
    setNotionSyncStatus(null);
    try {
      const response = await fetch('/api/notion-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, notionApiKey, notionDatabaseId })
      });
      const data = await response.json();
      if (data.success) {
        const failed = data.results.filter((r: any) => !r.success);
        if (failed.length === 0) {
          setNotionSyncStatus('Notion 동기화 완료');
        } else {
          setNotionSyncStatus(`${failed.length}건 동기화 실패`);
        }
      } else {
        setNotionSyncStatus('Notion 동기화 실패');
      }
    } catch {
      setNotionSyncStatus('Notion 동기화 중 오류 발생');
    } finally {
      setIsSyncingToNotion(false);
      setTimeout(() => setNotionSyncStatus(null), 3000);
    }
  };

  const handleSaveNotionConfig = () => {
    localStorage.setItem('notion_api_key', notionApiKey);
    localStorage.setItem('notion_database_id', notionDatabaseId);
    localStorage.setItem('notion_sync_enabled', String(notionSyncEnabled));
    setNotionSyncStatus('Notion 설정 저장 완료');
    setTimeout(() => setNotionSyncStatus(null), 3000);
  };

  // --- Actions ---
  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;

    const newEvent: CalendarEvent = {
      id: `event-${Date.now()}`,
      title: eventTitle.trim(),
      date: eventDate,
      time: eventTime,
      description: eventDesc.trim(),
      fileName: attachedFile?.name,
      fileSize: attachedFile?.size
    };

    const updated = [newEvent, ...events];
    saveEventsToStorage(updated);
    handleNotionSync([{
      id: newEvent.id,
      title: newEvent.title,
      date: newEvent.date,
      description: `[${newEvent.time}] ${newEvent.description || ''}`,
      type: 'event',
    }]);

    // Clear form
    setEventTitle('');
    setEventTime('12:00');
    setEventDesc('');
    setAttachedFile(null);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    const newTask: UserTask = {
      id: `task-${Date.now()}`,
      title: taskTitle.trim(),
      priority: taskPriority,
      dueDate: taskDate,
      completed: false,
      category: taskCategory.trim() || '기본 업무',
      attachments: taskAttachments
    };

    const updated = [newTask, ...tasks];
    saveTasksToStorage(updated);
    handleNotionSync([{
      id: newTask.id,
      title: newTask.title,
      date: newTask.dueDate,
      description: `[${newTask.category}] ${newTask.priority}`,
      type: 'task',
      priority: newTask.priority,
    }]);

    // Clear form
    setTaskTitle('');
    setTaskPriority('medium');
    setTaskCategory('기본 업무');
    setTaskAttachments([]);
  };

  const handleToggleTask = (taskId: string) => {
    const updated = tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t);
    saveTasksToStorage(updated);
  };

  const handleDeleteTask = (taskId: string) => {
    const updated = tasks.filter(t => t.id !== taskId);
    saveTasksToStorage(updated);
  };

  const handleDeleteEvent = (eventId: string) => {
    const updated = events.filter(e => e.id !== eventId);
    saveEventsToStorage(updated);
  };

  // Add a recommended task to the main task list
  const handleAddRecommendedTask = (rec: RecommendedTask) => {
    const newTask: UserTask = {
      id: `task-rec-${Date.now()}`,
      title: rec.title,
      priority: rec.priority,
      dueDate: selectedDateStr,
      completed: false,
      category: 'AI 추천'
    };
    const updated = [newTask, ...tasks];
    saveTasksToStorage(updated);

    // Remove from recommendations to avoid duplication
    setRecommendations(recommendations.filter(r => r.id !== rec.id));
  };

  const handleTaskAttachmentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []) as File[];
    if (files.length === 0) return;

    const nextAttachments = files.map((file) => ({
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      type: file.type || 'application/octet-stream',
    }));

    setTaskAttachments((current) => [...current, ...nextAttachments]);
    e.target.value = '';
  };

  const triggerTaskFileInput = () => {
    taskFileInputRef.current?.click();
  };

  // --- File Upload & Schedule Auto-Fill ---
  const processFile = async (file: File) => {
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(1);
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);

    setAttachedFile({
      name: file.name,
      size: `${sizeInMB} MB`,
      data: base64,
      mimeType: file.type,
    });

    setIsParsingFile(true);
    setParseResult(null);

    try {
      const response = await fetch('/api/parse-schedule-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileData: base64,
          fileName: file.name,
          mimeType: file.type,
          userRole: userAssignedRole,
        }),
      });
      const data = await response.json();

      const newEvents: CalendarEvent[] = (data.events || []).map((ev: any) => ({
        id: `event-file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: ev.title || '파일에서 추출된 일정',
        date: ev.date || selectedDateStr,
        time: ev.time || '12:00',
        description: ev.description || '',
      }));
      const newTasks: UserTask[] = (data.tasks || []).map((tk: any) => ({
        id: `task-file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: tk.title || '파일에서 추출된 업무',
        priority: (['high', 'medium', 'low'].includes(tk.priority) ? tk.priority : 'medium') as 'high' | 'medium' | 'low',
        dueDate: tk.date || selectedDateStr,
        completed: false,
        category: tk.category || '파일 추출',
      }));

      if (newEvents.length > 0) {
        saveEventsToStorage([...newEvents, ...events]);
      }
      if (newTasks.length > 0) {
        saveTasksToStorage([...newTasks, ...tasks]);
      }

      setParseResult({ events: newEvents.length, tasks: newTasks.length });
      setTimeout(() => setParseResult(null), 5000);
    } catch {
      setAttachedFile(null);
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // --- Calendar Generator Logic for June 2026 ---
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    '1월', '2월', '3월', '4월', '5월', '6월',
    '7월', '8월', '9월', '10월', '11월', '12월'
  ];

  // Korean Public Holidays 2026 (대한민국 공휴일)
  const koreanHolidays = new Map<string, string>([
    ['2026-01-01', '신정'],
    ['2026-02-17', '설날'],
    ['2026-02-18', '설날'],
    ['2026-02-19', '설날'],
    ['2026-03-02', '대체공휴일'],
    ['2026-05-05', '어린이날'],
    ['2026-05-24', '부처님오신날'],
    ['2026-05-25', '대체공휴일'],
    ['2026-06-06', '현충일'],
    ['2026-08-17', '대체공휴일'],
    ['2026-09-25', '추석'],
    ['2026-09-26', '추석'],
    ['2026-09-27', '추석'],
    ['2026-09-28', '대체공휴일'],
    ['2026-10-03', '개천절'],
    ['2026-10-09', '한글날'],
    ['2026-12-25', '크리스마스'],
  ]);

  const getDayColorClass = (fullDateStr: string, dayIndex: number, isSelected: boolean, isToday: boolean): string => {
    const holidayName = koreanHolidays.get(fullDateStr);
    const isSunday = dayIndex === 0;
    const isSaturday = dayIndex === 6;
    const isHoliday = !!holidayName;

    if (isSelected) return 'bg-indigo-600 text-white shadow-xs font-extrabold';
    if (isToday) return 'bg-indigo-50 text-indigo-600 border border-indigo-200 font-bold';

    if (isHoliday || isSunday) return 'bg-rose-50 text-rose-700 hover:bg-rose-100';
    if (isSaturday) return 'bg-sky-50 text-sky-700 hover:bg-sky-100';
    return 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-950';
  };

  // Get total days in month
  const totalDays = new Date(year, month + 1, 0).getDate();
  // Get start day of month (0: Sun, 1: Mon, etc.)
  const startDayIndex = new Date(year, month, 1).getDay();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Filter schedules and tasks for the currently highlighted day
  const filteredEventsForSelectedDate = events.filter(e => e.date === selectedDateStr);
  const filteredTasksForSelectedDate = tasks.filter(t => t.dueDate === selectedDateStr);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans select-none antialiased">
      
      {/* HEADER BAR */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/10">
            <Sparkles size={20} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              업무 & 일정 스마트 매니저
            </h1>
            <p className="text-[11px] text-indigo-600 font-bold tracking-wider uppercase">
              Smart Task & Schedule Dashboard
            </p>
          </div>
        </div>

        {/* SYNC STATUS + NOTION INTEGRATION HELP BUTTON */}
        {notionSyncStatus && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
            {isSyncingToNotion ? (
              <Loader2 size={10} className="animate-spin" />
            ) : (
              <Check size={10} />
            )}
            <span>{notionSyncStatus}</span>
          </div>
        )}
        {notionSyncEnabled && (
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-[10px] font-semibold text-indigo-600">
            <Sparkles size={10} />
            <span>Notion 자동 동기화 ON</span>
          </div>
        )}
        <button
          onClick={() => setShowNotionModal(true)}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-all duration-200 cursor-pointer shadow-sm"
          id="notion-guide-btn"
        >
          <BookOpen size={14} className="text-indigo-600" />
          <span>노션 연동 가이드</span>
        </button>
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6 overflow-x-hidden">
        
        {/* SECTION 1: USER PROFILE & DEVELOPMENT PLAN (나의 담당 업무 & 1개년 발전 계획) */}
        <section className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                <Layers size={18} />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">나의 업무 프로필 및 1개년 성장 목표</h3>
                <p className="text-[11px] text-slate-500">지정한 나의 전문 분야에 기반하여 AI가 업무 제안 및 발전방안을 도출합니다.</p>
              </div>
            </div>
            
            {isEditingProfile ? (
              <button
                onClick={handleSaveProfile}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-sm shadow-indigo-600/10 shrink-0 self-start sm:self-auto"
              >
                <Check size={13} />
                <span>정보 저장 및 AI 동기화</span>
              </button>
            ) : (
              <button
                onClick={() => setIsEditingProfile(true)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <span>프로필 정보 수정</span>
              </button>
            )}
          </div>

          {isEditingProfile ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">나의 담당 업무 (부서 내 고유 역할/소임)</label>
                  <span className="text-[10px] text-slate-400 font-medium">상시 노출</span>
                </div>
                <textarea
                  value={userAssignedRole}
                  onChange={(e) => setUserAssignedRole(e.target.value)}
                  placeholder="예: 마케팅 기획 및 SNS 브랜드 계정 운영, 신제품 런칭 캠페인 성과 분석"
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg px-3 py-2 text-sm text-slate-800 outline-none transition resize-none placeholder-slate-400"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">1년 발전 계획 (역량 향상 및 성장 이정표)</label>
                  <span className="text-[10px] text-slate-400 font-medium">스케줄러 연계</span>
                </div>
                <textarea
                  value={userYearlyPlan}
                  onChange={(e) => setUserYearlyPlan(e.target.value)}
                  placeholder="예: 퍼포먼스 광고 분석 정규 교육 이수 및 실무 마케팅 포트폴리오 3개 구축"
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg px-3 py-2 text-sm text-slate-800 outline-none transition resize-none placeholder-slate-400"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5">
                <span className="text-[10px] font-extrabold text-indigo-600 tracking-wider block uppercase">나의 담당 업무</span>
                <p className="text-xs text-slate-700 font-semibold leading-relaxed whitespace-pre-wrap">
                  {userAssignedRole || '등록된 고유 업무 역할 정보가 없습니다. 우측의 수정하기 버튼을 통해 등록해보세요.'}
                </p>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5">
                <span className="text-[10px] font-extrabold text-purple-600 tracking-wider block uppercase">1년 발전 계획</span>
                <p className="text-xs text-slate-700 font-semibold leading-relaxed whitespace-pre-wrap">
                  {userYearlyPlan || '등록된 1년 발전 및 성장 계획이 없습니다. 우측의 수정하기 버튼을 통해 등록해보세요.'}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 2: REGISTRATION INDUCEMENT AREA */}
        <section className="bg-gradient-to-r from-indigo-50/70 via-indigo-50/30 to-purple-50/40 border border-indigo-100 rounded-2xl p-6 shadow-sm relative overflow-hidden">
          {/* Subtle decorative background glow */}
          <div className="absolute -right-32 -top-32 w-96 h-96 bg-indigo-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-32 -bottom-32 w-96 h-96 bg-purple-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative z-10">
            
            {/* Guide & Welcome message */}
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100/60 border border-indigo-200/50 text-xs font-semibold text-indigo-700">
                <CheckCircle2 size={12} className="text-indigo-600" />
                지능형 개인 오피스 스케줄러
              </span>
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
                파일 업로드만 하면<br />일정이 자동 등록됩니다
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
                엑셀/PDF 파일을 드래그하거나 업로드하면 AI가 담당 업무에 맞는 일정과 업무를 추출해 플래너에 바로 등록합니다.
              </p>

              {/* Selection Summary Indicator */}
              <div className="bg-white/80 backdrop-blur-md border border-indigo-100 p-3.5 rounded-xl flex items-center gap-3 shadow-xs">
                <div className="w-10 h-10 rounded-lg bg-indigo-100 border border-indigo-200/40 flex items-center justify-center text-indigo-700 font-mono text-sm font-bold shrink-0">
                  {selectedDateStr.split('-')[2]}
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block">선택된 기준 등록일</span>
                  <span className="text-sm font-bold text-slate-800">{selectedDateStr} (지정일)</span>
                </div>
              </div>
            </div>

            {/* Unified Registration Card */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-md">
              <div className="p-5 space-y-4">
                
                {/* Drag & Drop Zone */}
                <div
                  ref={dropZoneRef}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={triggerFileInput}
                  className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${
                    isDragOver
                      ? 'border-indigo-500 bg-indigo-50 scale-[1.02]'
                      : isParsingFile
                      ? 'border-amber-300 bg-amber-50'
                      : parseResult
                      ? 'border-emerald-300 bg-emerald-50'
                      : 'border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/30'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {isParsingFile ? (
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 size={36} className="animate-spin text-amber-600" />
                      <span className="text-sm font-bold text-amber-700">파일 분석 중...</span>
                      <span className="text-xs text-amber-600">담당 업무 기준으로 일정을 추출하고 있습니다</span>
                    </div>
                  ) : parseResult ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-14 h-14 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center">
                        <FileText size={28} className="text-emerald-600" />
                      </div>
                      <span className="text-sm font-bold text-emerald-700">
                        {parseResult.events > 0 || parseResult.tasks > 0
                          ? `${parseResult.events}건 일정 · ${parseResult.tasks}건 업무가 플래너에 등록되었습니다`
                          : '일정을 찾을 수 없습니다'}
                      </span>
                      <span className="text-xs text-emerald-600">다른 파일을 추가로 업로드하려면 클릭하세요</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-16 h-16 rounded-full bg-indigo-50 border-2 border-indigo-100 flex items-center justify-center">
                        <FileUp size={32} className="text-indigo-500" />
                      </div>
                      <div>
                        <span className="text-base font-extrabold text-slate-800">파일을 끌어놓거나 클릭하여 업로드</span>
                      </div>
                      <span className="text-xs text-slate-400">지원 형식: 엑셀(.xlsx, .xls, .csv) · PDF</span>
                      <span className="text-[10px] text-slate-400">업로드 시 AI가 문서를 분석하여 일정과 업무를 자동으로 등록합니다</span>
                    </div>
                  )}
                </div>

                {/* Manual Input Section */}
                <details className="group">
                  <summary className="text-xs font-bold text-slate-500 cursor-pointer hover:text-indigo-600 transition select-none list-none flex items-center gap-1.5 py-2">
                    <span className="inline-block transition-transform group-open:rotate-90">▶</span>
                    수동 입력 (클릭하여 펼치기)
                  </summary>
                  <div className="mt-3 space-y-3 pt-3 border-t border-slate-100">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-5 space-y-1">
                        <label className="text-[10px] font-bold text-slate-600">제목</label>
                        <input
                          type="text"
                          value={eventTitle}
                          onChange={(e) => setEventTitle(e.target.value)}
                          placeholder="일정 또는 업무명"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 transition"
                        />
                      </div>
                      <div className="md:col-span-4 space-y-1">
                        <label className="text-[10px] font-bold text-slate-600">날짜</label>
                        <input
                          type="date"
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 transition"
                        />
                      </div>
                      <div className="md:col-span-3 space-y-1">
                        <label className="text-[10px] font-bold text-slate-600">시간</label>
                        <input
                          type="time"
                          value={eventTime}
                          onChange={(e) => setEventTime(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 transition"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-600">설명</label>
                      <textarea
                        value={eventDesc}
                        onChange={(e) => setEventDesc(e.target.value)}
                        placeholder="일정 메모 또는 상세 정보"
                        rows={2}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 transition resize-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddEvent}
                      className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>{eventDate} 수동 등록</span>
                    </button>
                  </div>
                </details>

              </div>
            </div>
          </div>
        </section>

        {/* THREE COLUMN GRID - SIMPLE, BALANCED, HIGH-CONTRAST */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
          
          {/* COLUMN 1: INTERACTIVE MONTHLY CALENDAR (4 COLS) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between" id="calendar-section">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <CalendarIcon size={16} className="text-indigo-600" />
                  <h3 className="text-sm font-extrabold text-slate-950">이번 달 캘린더</h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handlePrevMonth}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="text-xs font-mono font-extrabold text-slate-800">
                    {year}년 {monthNames[month]}
                  </span>
                  <button
                    onClick={handleNextMonth}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              {/* Day of the Week Headers */}
              <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider pb-1">
                <span className="text-rose-500">일</span>
                <span>월</span>
                <span>화</span>
                <span>수</span>
                <span>목</span>
                <span>금</span>
                <span className="text-indigo-600">토</span>
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-1">
                {/* Empty placeholders for offset */}
                {Array.from({ length: startDayIndex }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-10" />
                ))}

                {/* Day Elements */}
                {Array.from({ length: totalDays }).map((_, i) => {
                  const dayNum = i + 1;
                  const dayOfWeek = (startDayIndex + i) % 7;
                  const formattedDay = dayNum < 10 ? `0${dayNum}` : `${dayNum}`;
                  const formattedMonth = (month + 1) < 10 ? `0${month + 1}` : `${month + 1}`;
                  const fullDateStr = `${year}-${formattedMonth}-${formattedDay}`;
                  
                  const isToday = fullDateStr === '2026-06-28';
                  const isSelected = selectedDateStr === fullDateStr;
                  const holidayName = koreanHolidays.get(fullDateStr);

                  // Find if there are any events or tasks on this day
                  const dayEvents = events.filter(e => e.date === fullDateStr);
                  const dayTasks = tasks.filter(t => t.dueDate === fullDateStr);
                  const hasSchedules = dayEvents.length > 0 || dayTasks.length > 0;

                  return (
                    <button
                      key={dayNum}
                      onClick={() => { setSelectedDateStr(fullDateStr); setEventDate(fullDateStr); setTaskDate(fullDateStr); }}
                      className={`h-10 rounded-lg flex flex-col items-center justify-between py-1 transition-all duration-150 cursor-pointer relative group ${
                        getDayColorClass(fullDateStr, dayOfWeek, isSelected, isToday)
                      }`}
                      title={holidayName || ''}
                    >
                      <span className={`text-xs leading-none mt-0.5 ${holidayName ? 'underline decoration-1 underline-offset-1' : ''}`}>
                        {dayNum}
                      </span>
                      
                      {/* Holiday name or event indicator */}
                      {holidayName ? (
                        <span className="text-[6px] leading-none truncate max-w-[28px]">{holidayName}</span>
                      ) : hasSchedules ? (
                        <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-indigo-500 animate-pulse'}`} />
                      ) : (
                        <span className="w-1 h-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Helper below Calendar */}
            <div className="pt-4 border-t border-slate-100 mt-4 text-[11px] text-slate-500 leading-relaxed bg-indigo-50/50 p-3 rounded-xl border border-indigo-100/50">
              💡 <strong className="text-indigo-700">캘린더 클릭 안내:</strong> 임의의 날짜를 누르면 즉시 상단 등록일이 변경되며 해당일의 마케팅 일정 및 할 일이 즉각 정렬됩니다.
            </div>
          </div>

          {/* COLUMN 2: UPCOMING TASKS & SCHEDULES (4 COLS) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col" id="upcoming-tasks-section">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CheckSquare size={16} className="text-indigo-600" />
                <h3 className="text-sm font-extrabold text-slate-950">곧 해야할 일 ({selectedDateStr})</h3>
              </div>
              <span className="text-[10px] bg-slate-100 px-2.5 py-1 rounded-md text-slate-600 font-mono font-bold">
                {filteredEventsForSelectedDate.length + filteredTasksForSelectedDate.length}건
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 max-h-[380px] pr-1 scrollbar-thin">
              
              {/* Event Section for selected date */}
              {filteredEventsForSelectedDate.length > 0 && (
                <div className="space-y-2.5">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">📅 해당일 핵심 스케줄</span>
                  {filteredEventsForSelectedDate.map(event => (
                    <div
                      key={event.id}
                      className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl relative group hover:border-indigo-100 hover:bg-indigo-50/10 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full shrink-0" />
                            {event.title}
                          </h4>
                          {event.description && (
                            <p className="text-[11px] text-slate-500 leading-relaxed">{event.description}</p>
                          )}
                          
                          {/* File badge if exists */}
                          {event.fileName && (
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 border border-indigo-100 text-[10px] text-indigo-700 font-semibold">
                              <FileText size={10} className="text-indigo-600" />
                              <span className="truncate max-w-[120px]">{event.fileName}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[10px] text-indigo-700 font-mono font-bold bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100/60">
                            {event.time}
                          </span>
                          <button
                            onClick={() => handleDeleteEvent(event.id)}
                            className="p-1 hover:text-rose-600 text-slate-400 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                            title="일정 삭제"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Task list for selected date */}
              {filteredTasksForSelectedDate.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">📋 해당일 세부 태스크</span>
                  {filteredTasksForSelectedDate.map(task => (
                    <div
                      key={task.id}
                      className={`p-3.5 border rounded-xl flex items-center justify-between gap-3 group transition ${
                        task.completed
                          ? 'bg-slate-50/50 border-slate-200 text-slate-400'
                          : 'bg-slate-50 border-slate-150 hover:border-indigo-100 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          onClick={() => handleToggleTask(task.id)}
                          className={`w-4.5 h-4.5 rounded flex items-center justify-center border shrink-0 transition cursor-pointer ${
                            task.completed
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-slate-300 hover:border-indigo-500 bg-white'
                          }`}
                        >
                          {task.completed && <Check size={12} className="stroke-[3]" />}
                        </button>
                        
                        <div className="min-w-0">
                          <span className={`text-xs font-semibold block truncate ${task.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                            {task.title}
                          </span>
                          <span className="text-[9px] text-slate-500 font-bold px-1.5 py-0.2 bg-white rounded border border-slate-200">
                            {task.category}
                          </span>
                          {task.attachments && task.attachments.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {task.attachments.map((attachment, index) => (
                                <span
                                  key={`${task.id}-attachment-${index}`}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-100 text-[9px] text-indigo-700 font-semibold"
                                >
                                  <FileText size={9} className="text-indigo-600" />
                                  <span className="max-w-[96px] truncate">{attachment.name}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                          task.priority === 'high'
                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                            : task.priority === 'medium'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        }`}>
                          {task.priority === 'high' ? '높음' : task.priority === 'medium' ? '보통' : '낮음'}
                        </span>
                        <button
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-1 hover:text-rose-600 text-slate-400 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                          title="업무 삭제"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Empty State when no events or tasks */}
              {filteredEventsForSelectedDate.length === 0 && filteredTasksForSelectedDate.length === 0 && (
                <div className="py-16 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 mx-auto">
                    <CheckCircle2 size={18} />
                  </div>
                  <p className="text-xs font-bold text-slate-500">{selectedDateStr}</p>
                  <p className="text-[11px] text-slate-400">예정된 주요 스케줄이나 할 일이 없습니다.<br />스마트 등록칸에서 업무를 채워 활성화해 보세요.</p>
                </div>
              )}

            </div>
          </div>

          {/* COLUMN 3: AI RECOMMENDED TASKS (4 COLS) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between" id="recommendations-section">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-indigo-600 animate-pulse" />
                  <h3 className="text-sm font-extrabold text-slate-950">AI 업무 기획 추천</h3>
                </div>
                
                {/* Regenerate Trigger Button */}
                <button
                  onClick={handleRegenerateAiRecommendations}
                  disabled={isGeneratingAiRec}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/50 text-[10px] font-bold text-indigo-700 transition cursor-pointer disabled:opacity-50 shadow-xs"
                  id="regenerate-ai-btn"
                >
                  {isGeneratingAiRec ? (
                    <>
                      <Loader2 size={10} className="animate-spin text-indigo-600" />
                      <span>분석 예측 중...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={10} />
                      <span>AI 새 업무 추천</span>
                    </>
                  )}
                </button>
              </div>

              {/* Error Notice if API fails */}
              {aiError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-[10px] text-rose-700 flex items-start gap-1.5">
                  <AlertCircle size={12} className="shrink-0 text-rose-500 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {/* Recommendations List */}
              <div className="space-y-3">
                {recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3.5 bg-slate-50 border border-slate-200 hover:border-indigo-200 rounded-xl space-y-2 hover:bg-indigo-50/5 transition group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded border ${
                          rec.priority === 'high'
                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                            : rec.priority === 'medium'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        }`}>
                          {rec.priority === 'high' ? '높은 시너지' : rec.priority === 'medium' ? '성장 방향' : '일반 아이디어'}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-700 transition leading-snug">
                          {rec.title}
                        </h4>
                      </div>

                      {/* Add Recommended task button */}
                      <button
                        onClick={() => handleAddRecommendedTask(rec)}
                        className="p-1 rounded bg-white hover:bg-indigo-600 border border-slate-200 hover:border-indigo-600 text-slate-500 hover:text-white transition cursor-pointer shrink-0"
                        title="내 업무 리스트에 바로 추가하기"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      💡 {rec.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Tips Footer */}
            <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-[10px] text-slate-400">
              <span>* AI가 나의 담당 업무와 1년 목표를 융합 연계합니다.</span>
              <span className="text-indigo-600 font-extrabold font-mono">Powered by Gemini</span>
            </div>
          </div>

        </section>
      </main>

      {/* FOOTER ACCENTS */}
      <footer className="mt-auto py-8 border-t border-slate-200 bg-white px-6 text-center text-xs text-slate-500 space-y-1">
        <p>© 2026 스마트 업무 및 성장 계획 스케줄러. All rights reserved.</p>
        <p>나의 전담 역할 영역과 발전 목표를 유기적으로 조합하여 최고의 일상을 디자인합니다.</p>
      </footer>

      {/* === NOTION INTEGRATION GUIDE MODAL === */}
      {showNotionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl relative">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                  <BookOpen size={16} />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">노션(Notion) 연동 및 자동화 가이드</h3>
                  <p className="text-[10px] text-slate-500">Smart Scheduler Notion Synchronization</p>
                </div>
              </div>
              <button
                onClick={() => setShowNotionModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-800 transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 text-xs text-slate-600 leading-relaxed max-h-[500px] overflow-y-auto">
              
              {/* Notion Configuration Section */}
              <div className="space-y-3 p-4 bg-indigo-50/60 border border-indigo-200 rounded-xl">
                <span className="text-indigo-700 font-bold block text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={12} />
                  Notion 자동 동기화 설정
                </span>
                
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600">Notion API 통합 토큰</label>
                    <input
                      type="password"
                      value={notionApiKey}
                      onChange={(e) => setNotionApiKey(e.target.value)}
                      placeholder="ntn_xxxxx..."
                      className="w-full bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg px-3 py-2 text-xs text-slate-800 outline-none transition"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600">Notion Database ID</label>
                    <input
                      type="text"
                      value={notionDatabaseId}
                      onChange={(e) => setNotionDatabaseId(e.target.value)}
                      placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                      className="w-full bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg px-3 py-2 text-xs text-slate-800 outline-none transition"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-600">일정/업무 등록 시 Notion 자동 동기화</label>
                    <button
                      onClick={() => setNotionSyncEnabled(!notionSyncEnabled)}
                      className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${
                        notionSyncEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                      }`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${
                        notionSyncEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                  <button
                    onClick={handleSaveNotionConfig}
                    className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition cursor-pointer"
                  >
                    Notion 설정 저장
                  </button>
                  {notionSyncStatus && (
                    <div className="text-[10px] text-emerald-600 font-semibold text-center">
                      {notionSyncStatus}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-indigo-600 font-bold block text-[11px] uppercase tracking-wider">노션 연동 개요 (Overview)</span>
                <p>
                  이 스마트 매니저의 일정 및 할 일(업무) 데이터는 로컬 스토리지 데이터베이스 구조로 구성되어 있어, 노션 공식 API 또는 <strong>Make.com / Zapier</strong>와 같은 자동화 중개 툴을 이용해 동기화할 수 있습니다.
                </p>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-4">
                <span className="text-indigo-600 font-bold block text-[11px] uppercase tracking-wider">동기화 이관 단계별 가이드</span>
                
                <div className="space-y-3">
                  {/* Step 1 */}
                  <div className="flex gap-3">
                    <div className="w-5 h-5 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center font-mono font-bold text-indigo-600 text-[10px] shrink-0">
                      1
                    </div>
                    <div>
                      <strong className="text-slate-900 block text-xs">노션 통합 토큰 생성</strong>
                      <p className="text-slate-500 mt-0.5">
                        <a href="https://developers.notion.com/" target="_blank" rel="noopener noreferrer" className="text-indigo-600 font-bold hover:underline inline-flex items-center gap-0.5">
                          Notion Developers <ExternalLink size={10} />
                        </a> 포털에 접속한 후, <strong>[새 통합(Integration)]</strong>을 만들고 내부 프라이빗 API 토큰 값을 안전하게 복사해둡니다.
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="flex gap-3">
                    <div className="w-5 h-5 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center font-mono font-bold text-indigo-600 text-[10px] shrink-0">
                      2
                    </div>
                    <div>
                      <strong className="text-slate-900 block text-xs">노션 데이터베이스 연결 및 권한 공유</strong>
                      <p className="text-slate-500 mt-0.5">
                        노션 페이지에 일정/태스크용 데이터베이스를 생성하고, 우측 상단 메뉴의 [연결 추가]를 통해 생성해둔 API 통합 토큰에 데이터 쓰기/읽기 권한을 허용합니다.
                      </p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="flex gap-3">
                    <div className="w-5 h-5 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center font-mono font-bold text-indigo-600 text-[10px] shrink-0">
                      3
                    </div>
                    <div>
                      <strong className="text-slate-900 block text-xs">데이터베이스 속성 설정</strong>
                      <p className="text-slate-500 mt-0.5">
                        Notion 데이터베이스에 <strong>제목(title)</strong>, <strong>날짜(date)</strong>, <strong>유형(select)</strong>, <strong>우선순위(select)</strong>, <strong>설명(rich_text)</strong> 속성을 생성하세요.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-1.5">
                <span className="text-indigo-700 font-bold block text-[11px] flex items-center gap-1">
                  <Layers size={12} />
                  데이터 규격 샘플 (JSON Structure)
                </span>
                <p className="text-[10px] text-slate-500 leading-normal">
                  등록 시 Notion API로 자동 전송되는 데이터 규격입니다.
                </p>
                <pre className="p-2.5 bg-slate-900 rounded-lg text-[9px] font-mono text-indigo-300 overflow-x-auto">
{`{
  "title": "마케팅 전략 수립 부서 브리핑",
  "date": "2026-06-28",
  "type": "일정",
  "priority": "높음",
  "description": "캠페인 기획서 검토"
}`}
                </pre>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50/50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setShowNotionModal(false)}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold text-xs transition cursor-pointer"
              >
                확인 완료
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
