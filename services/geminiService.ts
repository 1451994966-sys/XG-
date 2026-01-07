
import { GoogleGenAI } from "@google/genai";

export interface AnalysisResponse {
  text: string;
  sources: { uri: string; title: string }[];
}

export type AnalysisMode = 'fast' | 'deep' | 'lottery';

export const getFootballAdvice = async (prompt: string, mode: AnalysisMode = 'fast'): Promise<AnalysisResponse> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // 引擎分配
    const modelName = mode === 'fast' ? 'gemini-3-flash-preview' : 'gemini-3-pro-preview';
    const thinkingConfig = mode === 'lottery' ? { thinkingBudget: 32768 } : undefined;

    const systemInstructions = {
      fast: `你是一个足球精算数据提取器。
任务：通过 xG 和返还率对比赢面空间。

【核心精算逻辑】：
1. **数据抓取**：
   - 从 WhoScored 获取双方【近三场比赛的 xG 总和】。
   - 从 William Hill 官网获取该场比赛的【初始欧赔】和【初始返还率】。
2. **公式计算**：
   - 真实赢面 = 让球方(或指定方)总xG / (主队总xG + 客队总xG)。
   - 机构赢面 = (1 / 初始欧赔) * 返还率。
   - **差值 = 真实赢面 - 机构赢面**。

【输出规范】：
- 直接输出结果表，包含：[让球方 | 双方xG和 | 初始赔率 | 返还率 | 真实赢面 | 机构赢面 | 赢面差值]。
- 表下方加粗显示：**【最终结论：差值为 XX.X%】**。若差值 > 10% 建议买入。
- 极致响应：不准有任何聊天和修饰语。`,

      deep: `你是一名足球精算建模师。
任务：以数学模型为核心，辅以多维度博弈分析。

【核心审计协议】：
1. **数学基石（核心逻辑）**：
   - 必须严格执行：真实赢面 (xG 占比) vs 机构赢面 (WH 初赔精算) 的对比。
   - 真实赢面 = 目标队近三场xG总和 / 双方近三场xG总和。
   - 机构赢面 = (1 / WH 初始欧赔) * 初始返还率。
   - 赔率源：强制锁定 William Hill 官网 (https://sports.williamhill.com/betting/en-gb) 的初盘数据。
2. **深度辅助分析**：
   - 在数学差值的基础上，分析 WhoScored 提供的战术指标（控球、转化率、伤停影响）。
   - 判定 WH 初盘水位是否在规避高 xG 风险或存在诱导。
3. **输出结构**：
   - ## 数学精算汇总（xG vs WH 初赔）
   - ## 战术/博弈辅助因素
   - ## 最终投资价值评估 (EV)
- 语言：简体中文。强调：数学赢面差值是决定赛果判断的核心依据。`,

      lottery: `你是一名竞彩官网(sporttery.cn)高级审计员。
任务：审计 sporttery.cn 官方初赔。
【协议】：锁死变动记录第一行。输出 ## 竞彩初赔审计 (Pro-Audit v6.9)。`
    };

    const response = await ai.models.generateContent({
      model: modelName,
      contents: `[${mode.toUpperCase()} - STRICT FORMULA CHECK]: ${prompt}`,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: thinkingConfig,
        systemInstruction: systemInstructions[mode],
        temperature: mode === 'fast' ? 0.0 : 0.4,
      },
    });

    const sources: { uri: string; title: string }[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web) {
          sources.push({
            uri: chunk.web.uri,
            title: chunk.web.title
          });
        }
      });
    }

    return {
      text: response.text || "精算链路响应失败。",
      sources: sources
    };
  } catch (error: any) {
    console.error("Gemini API Error Detail:", JSON.stringify(error));

    // 显式捕获状态码 429 (Resource Exhausted)
    const isQuotaError = 
      error?.status === 429 || 
      error?.name === "ApiError" && error?.status === 429 ||
      JSON.stringify(error).toLowerCase().includes("resource_exhausted") || 
      JSON.stringify(error).toLowerCase().includes("quota exceeded");

    if (isQuotaError) {
      return {
        text: `⚠️ **Google Search 配额已耗尽 (Error 429)**\n\n由于 Google 搜索功能每日仅有 100 次免费配额，该功能目前已触达上限。\n\n**应对方案：**\n1. 请在左侧的 **[赢面差值看板]** 手动输入 WhoScored 的 xG 数据和 WH 的赔率。\n2. 看板会实时计算 **[真实赢面]** 与 **[机构赢面]** 的百分比差值。\n3. **核心建议：** 只要 [GAP 差值] 大于 10%，该场比赛依然具备高度的数学参考价值。`,
        sources: []
      };
    }
    
    return {
      text: "数据采集链路异常（Status: " + (error?.status || "Unknown") + "），请稍后重试。建议使用左侧看板进行手动分析。",
      sources: []
    };
  }
};
