export type StatusText = '等待中' | '处理中' | '已完成' | '失败';

export const Status: Record<'WAITING' | 'PROCESSING' | 'DONE' | 'ERROR', StatusText> = {
  WAITING: '等待中',
  PROCESSING: '处理中',
  DONE: '已完成',
  ERROR: '失败',
};

export const STAGE_NAMES: Record<number, string> = {
  1: '分析师',
  2: '建模师',
  3: '设计师',
  4: '评估师',
  5: '程序员',
  6: '测试员',
};

export interface StageState {
  status: StatusText;
  input: string;
  output: string;
  files?: {
    ASR?: string;
    FR?: string;
    NFR?: string;
  };
  // 阶段1流式生成的文档结束标记：当某一文档结束后再开始输出下一个
  docDone?: {
    ASR?: boolean;
    FR?: boolean;
    NFR?: boolean;
  };
}

export interface ConversationState {
  id?: number;
  title: string;
  status: StatusText;
  content?: string;
  stages: Record<number, Partial<StageState>>;
}

export interface AppState {
  currentConversation: number;
  isProcessing: boolean;
  stages: Record<number, StageState>;
  conversations: ConversationState[];
}

export function createInitialState(): AppState {
  const emptyStage = (): StageState => ({ status: Status.WAITING, input: '', output: '' });
  const stages: Record<number, StageState> = {
    1: emptyStage(),
    2: emptyStage(),
    3: emptyStage(),
    4: emptyStage(),
    5: emptyStage(),
    6: emptyStage(),
  };
  return {
    currentConversation: 0,
    isProcessing: false,
    stages,
    conversations: [
      { title: '移动端购物应用设计', status: Status.PROCESSING, stages: {} },
      { title: '社交媒体平台功能规划', status: Status.DONE, stages: {} },
      { title: '在线教育系统方案', status: Status.DONE, stages: {} },
    ],
  };
}

export function updateConversationStatus(state: AppState, index: number, status: StatusText): AppState {
  if (!state.conversations[index]) return state;
  const conversations = state.conversations.map((c, i) => (i === index ? { ...c, status } : c));
  return { ...state, conversations };
}

export function resetProcess(state: AppState): AppState {
  const stages = { ...state.stages };
  for (let i = 1; i <= 6; i++) {
    stages[i] = { status: Status.WAITING, input: '', output: '' };
  }
  return { ...state, isProcessing: false, stages };
}

