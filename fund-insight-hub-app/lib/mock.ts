// Mock 数据 —— 取自原型 home/report/news/funds.html，用于 Phase 2 静态还原。
// Phase 3 接入 yingmi-skill 后，这些会被真实接口数据替代。

import type {
  MarketIndex,
  FundSummary,
  NewsItem,
  HotTopic,
  FundPerformance,
  AssetDistribution,
  CorrelationMatrix,
  BacktestKpi,
  RadarScore,
  AdviceItem,
} from './types';

export const mockMarketIndices: MarketIndex[] = [
  { name: '上证指数', value: 3187.42, changePct: 0.62 },
  { name: '深证成指', value: 10254.18, changePct: 0.91 },
  { name: '创业板指', value: 2046.77, changePct: -0.34 },
  { name: '恒生指数', value: 17892.05, changePct: 1.12 },
  { name: '纳斯达克', value: 15628.95, changePct: -0.48 },
  { name: '标普500', value: 4983.21, changePct: 0.0 },
];

export const mockHotFunds: FundSummary[] = [
  { code: '001606', name: '农银汇理研究精选', nav: 1.842, oneYearReturn: 18.42, risk5Level: 2, type: 'mix' },
  { code: '014915', name: '易方达高质量混合', nav: 2.1074, oneYearReturn: 24.18, risk5Level: 3, type: 'mix' },
  { code: '010870', name: '兴全商业模式优选', nav: 3.5218, oneYearReturn: -6.74, risk5Level: 3, type: 'mix' },
  { code: '021893', name: '中欧时代先锋股票', nav: 1.6943, oneYearReturn: 31.05, risk5Level: 4, type: 'stock' },
  { code: '110011', name: '易方达优质精选', nav: 4.2876, oneYearReturn: 12.93, risk5Level: 2, type: 'mix' },
  { code: '005827', name: '易方达蓝筹精选混合', nav: 1.7832, oneYearReturn: -2.41, risk5Level: 3, type: 'mix' },
];

export const mockNews: NewsItem[] = [
  { id: 'n1', title: '央行降准0.5个百分点 释放长期资金', source: '财新社', publishTime: '12 分钟前', sentiment: 'up', category: '货币' },
  { id: 'n2', title: '新能源板块回调 产业链承压', source: '证券时报', publishTime: '38 分钟前', sentiment: 'down', category: '新能源' },
  { id: 'n3', title: '公募基金二季报披露 仓位提升', source: '中国基金报', publishTime: '1 小时前', sentiment: 'up', category: '基金' },
  { id: 'n4', title: '美联储利率决议维持不变 符合预期', source: '路透社', publishTime: '2 小时前', sentiment: 'flat', category: '海外' },
  { id: 'n5', title: '半导体板块走强 主力资金净流入', source: '第一财经', publishTime: '3 小时前', sentiment: 'up', category: '半导体' },
];

export const mockHotTopics: HotTopic[] = [
  { rank: 1, topic: 'AI算力主线再获资金关注', reads: '12.4w', heat: 98 },
  { rank: 2, topic: '新能源汽车销量超预期', reads: '9.8w', heat: 92 },
  { rank: 3, topic: '半导体国产替代加速', reads: '8.1w', heat: 87 },
  { rank: 4, topic: '医药板块估值修复', reads: '6.5w', heat: 78 },
  { rank: 5, topic: '消费复苏预期升温', reads: '5.2w', heat: 71 },
  { rank: 6, topic: '稀土战略价值重估', reads: '4.7w', heat: 65 },
  { rank: 7, topic: '储能产业链景气向上', reads: '3.9w', heat: 58 },
  { rank: 8, topic: '机器人产业迎政策催化', reads: '3.2w', heat: 52 },
];

export const mockFundPerformance: FundPerformance[] = [
  { code: '001606', name: '农银工业4.0混合', oneYearReturn: 104.09, volatility: 31.27, maxDrawdown: -14.47, sharpe: 3.44, percentile: 21 },
  { code: '014915', name: '财通匠心优选一年持有A', oneYearReturn: 32.18, volatility: 18.42, maxDrawdown: -8.16, sharpe: 1.62, percentile: 35 },
  { code: '010870', name: '汇添富稳健鑫添益六个月A', oneYearReturn: 8.74, volatility: 4.21, maxDrawdown: -1.84, sharpe: 1.92, percentile: 28 },
  { code: '021893', name: '易方达中证半导体材料设备ETF联接A', oneYearReturn: 48.92, volatility: 28.41, maxDrawdown: -22.41, sharpe: 1.68, percentile: 42 },
];

export const mockRadar: RadarScore = {
  dimensions: ['资产配置', '风险分散', '历史回测'],
  values: [2.4, 4.1, 2.8],
  caption: '资产配置与历史回测偏弱，相关性分散良好。',
};

export const mockBacktest: BacktestKpi = {
  annualReturn: 16.26,
  maxDrawdown: -43.45,
  volatility: 22.69,
  sharpe: 0.62,
  benchmark: '沪深300',
  outperformPct: 18.4,
};

export const mockAssetDist: AssetDistribution = {
  total: 24000,
  items: [
    { name: '股票权益', value: 0.7917, color: '#0B2545' },
    { name: '债券固收', value: 0.2083, color: '#C8A24B' },
  ],
};

export const mockCorrelation: CorrelationMatrix = {
  labels: ['001606', '014915', '010870', '021893'],
  matrix: [
    [1.0, 0.78, 0.32, 0.81],
    [0.78, 1.0, 0.41, 0.69],
    [0.32, 0.41, 1.0, 0.28],
    [0.81, 0.69, 0.28, 1.0],
  ],
  caption: '相关性 ≤0.5 为良好分散，>0.8 为强相关。',
};

export const mockAdvices: AdviceItem[] = [
  { type: 'warn', title: '权益占比偏高', detail: '股票权益占比 79.17%，高于稳健配置建议的 60%，建议适度增加固收类资产平衡风险。' },
  { type: 'bad', title: '最大回撤偏大', detail: '近1年最大回撤 -43.45%，显著高于沪深300（-18.4%），组合抗跌能力需加强。' },
  { type: 'good', title: '相关性分散良好', detail: '汇添富稳健与其他基金相关性 < 0.5，起到了较好的分散作用，建议保留。' },
  { type: 'warn', title: '行业集中半导体', detail: '021893 与 001606 相关性达 0.81，且均暴露于科技/半导体产业链，存在行业集中风险。' },
];

// 基金库 mock 数据
export const mockFundLib: FundSummary[] = [
  { code: '001606', name: '农银工业4.0混合', nav: 2.8941, sevenDayReturn: 1.82, oneYearReturn: 24.36, ytdReturn: 18.74, sharpe: 1.42, maxDrawdown: -14.82, risk5Level: 4, type: 'mix', typeName: '混合-偏股' },
  { code: '014915', name: '财通匠心优选一年持有A', nav: 1.0523, sevenDayReturn: -0.64, oneYearReturn: 8.92, ytdReturn: 6.31, sharpe: 0.87, maxDrawdown: -9.16, risk5Level: 3, type: 'mix', typeName: '混合-平衡' },
  { code: '010870', name: '汇添富稳健鑫添益六个月A', nav: 1.0417, sevenDayReturn: 0.12, oneYearReturn: 4.28, ytdReturn: 3.15, sharpe: 2.16, maxDrawdown: -1.84, risk5Level: 1, type: 'bond', typeName: '债券-中长债' },
  { code: '021893', name: '易方达中证半导体材料设备ETF联接A', nav: 1.1284, sevenDayReturn: 3.45, oneYearReturn: 38.92, ytdReturn: 31.07, sharpe: 1.68, maxDrawdown: -22.41, risk5Level: 5, type: 'index', typeName: '指数-行业' },
  { code: '110011', name: '易方达中小盘混合', nav: 4.2176, sevenDayReturn: -1.28, oneYearReturn: -6.74, ytdReturn: -4.92, sharpe: -0.42, maxDrawdown: -26.83, risk5Level: 4, type: 'mix', typeName: '混合-偏股' },
  { code: '005827', name: '易方达消费行业股票', nav: 3.0418, sevenDayReturn: 0.94, oneYearReturn: 12.83, ytdReturn: 9.46, sharpe: 0.96, maxDrawdown: -19.27, risk5Level: 4, type: 'stock', typeName: '股票-行业' },
  { code: '161725', name: '招商中证白酒指数', nav: 1.0847, sevenDayReturn: 2.16, oneYearReturn: 19.48, ytdReturn: 15.32, sharpe: 1.21, maxDrawdown: -17.64, risk5Level: 5, type: 'index', typeName: '指数-行业' },
  { code: '320007', name: '诺安成长混合', nav: 1.9823, sevenDayReturn: 4.21, oneYearReturn: 42.16, ytdReturn: 35.84, sharpe: 1.54, maxDrawdown: -28.91, risk5Level: 5, type: 'mix', typeName: '混合-偏股' },
  { code: '163406', name: '兴全合润分级混合', nav: 2.7481, sevenDayReturn: 0.58, oneYearReturn: 9.74, ytdReturn: 7.21, sharpe: 1.08, maxDrawdown: -12.43, risk5Level: 3, type: 'mix', typeName: '混合-偏股' },
  { code: '005918', name: '嘉实医药健康A', nav: 1.8472, sevenDayReturn: -0.84, oneYearReturn: 6.32, ytdReturn: 4.18, sharpe: 0.72, maxDrawdown: -15.62, risk5Level: 4, type: 'stock', typeName: '股票-行业' },
];

// 确定性伪随机（避免 SSR/CSR hydration mismatch —— Math.random 在两端产生不同值）
function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// 近30日市场温度（沪深300日收益率，mock，确定性）
export function mockMarketTemp(): { dates: string[]; returns: number[] } {
  const rand = seededRand(20240701);
  const dates: string[] = [];
  const returns: number[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(`${d.getMonth() + 1}/${d.getDate()}`);
    returns.push(parseFloat(((rand() - 0.45) * 2.2).toFixed(2)));
  }
  return { dates, returns };
}

// Hero sparkline mock（近60日净值，确定性）
export function mockSparkline(): { dates: string[]; data: number[] } {
  const rand = seededRand(601606);
  const dates: string[] = [];
  const data: number[] = [];
  let base = 1.558;
  for (let i = 59; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(`${d.getMonth() + 1}/${d.getDate()}`);
    base = base + (rand() - 0.42) * 0.018;
    if (base < 1.4) base = 1.4;
    data.push(parseFloat(base.toFixed(4)));
  }
  return { dates, data };
}
