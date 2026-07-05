// 全局 TypeScript 类型定义

export interface Holding {
  code: string;
  name?: string;
  amount: number;
}

// 市场行情
export interface MarketIndex {
  name: string;
  value: number;
  changePct: number; // 百分比，如 +0.62
}

// 热门基金/基金详情（聚合视图）
export interface FundSummary {
  code: string;
  name: string;
  nav: number; // 最新净值
  navDate?: string;
  oneYearReturn?: number; // 近1年收益（百分比）
  risk5Level?: number; // 1-5
  type?: string; // 股票型/混合型/...
  typeName?: string;
  sevenDayReturn?: number;
  ytdReturn?: number;
  sharpe?: number;
  maxDrawdown?: number;
}

// 单基金业绩指标
export interface FundPerformance {
  code: string;
  name?: string;
  type?: string; // 基金类型：混合型/债券型/...
  weight?: number; // 在组合中的权重 0-1
  oneYearReturn?: number;
  volatility?: number;
  maxDrawdown?: number;
  sharpe?: number;
  percentile?: number; // 同类分位（数字越小越靠前）
}

// 资讯
export interface NewsItem {
  id: string;
  title: string;
  summary?: string;
  source: string;
  url?: string;
  publishTime: string;
  sentiment?: 'up' | 'down' | 'flat';
  category?: string;
  reads?: number;
}

// 热点话题
export interface HotTopic {
  rank: number;
  topic: string;
  reads?: string;
  heat?: number;
}

// 雷达评分
export interface RadarScore {
  dimensions: string[]; // 如 ['资产配置', '相关性', '回测']
  values: number[]; // 1-5
  caption?: string;
}

// 回测指标
export interface BacktestKpi {
  annualReturn?: number; // 年化收益 %
  maxDrawdown?: number; // 最大回撤 %（负值）
  volatility?: number; // 波动率 %
  sharpe?: number;
  benchmark?: string;
  outperformPct?: number; // 跑赢基准 %
  hint?: string;
}

// 资产大类分布
export interface AssetClassItem {
  name: string;
  value: number; // 占比 0-1 或金额
  color?: string;
}
export interface AssetDistribution {
  total: number;
  items: AssetClassItem[];
}

// 相关性矩阵
export interface CorrelationMatrix {
  labels: string[]; // 基金代码或简称
  matrix: number[][]; // nxn
  caption?: string;
}

// 诊断建议
export interface AdviceItem {
  type: 'good' | 'warn' | 'bad';
  title: string;
  detail: string;
}

// 组合诊断完整结果
export interface PortfolioDiagnosis {
  radar: RadarScore;
  backtest: BacktestKpi;
  asset?: AssetDistribution;
  correlation?: CorrelationMatrix;
  performances?: FundPerformance[];
  advices?: AdviceItem[];
  summary?: string; // 组合总评（200 字左右）
}

// 分页结果
export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}
