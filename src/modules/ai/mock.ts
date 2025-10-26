/**
 * Mock AI服务用于开发和测试
 */

export interface MockBrainstormResult {
  topics: Array<{
    title: string;
    description: string;
    coreValue: string;
    valueScore: number;
    depthScore: number;
    materialCompleteness: number;
  }>;
}

export interface MockDraftResult {
  content: string;
  wordCount: number;
}

export interface MockEvaluationResult {
  overallScore: number;
  dimensions: {
    clarity: number;
    depth: number;
    engagement: number;
    structure: number;
  };
  suggestions: string[];
  strengths: string[];
}

/**
 * Mock头脑风暴
 */
export async function mockBrainstorm(sourceContents: string[]): Promise<MockBrainstormResult> {
  // 模拟AI处理延迟
  await new Promise((resolve) => setTimeout(resolve, 1500));

  return {
    topics: [
      {
        title: '基于信源的深度分析：核心观点提炼',
        description: '从收集的信源中提炼关键观点，进行深度分析和延伸思考',
        coreValue: '为读者提供独特视角和深度洞察',
        valueScore: 8,
        depthScore: 7,
        materialCompleteness: 9,
      },
      {
        title: '信源对比：多角度观点碰撞',
        description: '对比不同信源的观点差异，探讨背后的原因和影响',
        coreValue: '帮助读者理解复杂议题的多元性',
        valueScore: 7,
        depthScore: 8,
        materialCompleteness: 8,
      },
      {
        title: '趋势洞察：从信源看未来发展',
        description: '基于信源内容，预测和分析未来发展趋势',
        coreValue: '提供前瞻性思考和actionable insights',
        valueScore: 9,
        depthScore: 6,
        materialCompleteness: 7,
      },
    ],
  };
}

/**
 * Mock生成初稿
 */
export async function mockGenerateDraft(
  topic: string,
  sources: string[],
  textType: string
): Promise<MockDraftResult> {
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const content = `# ${topic}

## 引言

在当今快速变化的时代，深入理解和分析关键议题变得尤为重要。本文将基于多个信源，对相关主题进行深入探讨。

## 核心观点

### 观点一：深度分析

通过对收集的信源进行仔细研读，我们发现了几个关键的洞察点。首先，各方观点虽然角度不同，但都指向了一个共同的核心问题。

### 观点二：多元视角

不同信源提供了多元的视角，这种多样性正是我们理解复杂问题的关键。通过对比和分析，我们能够更全面地把握事物的本质。

### 观点三：未来趋势

基于当前的发展态势，我们可以预见未来可能的几个重要方向。这些趋势不仅影响着行业发展，也关系到每个人的切身利益。

## 深入探讨

让我们进一步深入探讨这些观点背后的含义。首先，核心问题的提出本身就反映了...

（内容继续展开，约1500-2000字）

## 结论

综合以上分析，我们可以得出几个重要结论。这些结论不仅帮助我们更好地理解当前状况，也为未来的发展提供了有价值的参考。

---

*本文基于${sources.length}个信源生成，文本类型：${textType}*
`;

  return {
    content,
    wordCount: content.length,
  };
}

/**
 * Mock评估初稿
 */
export async function mockEvaluateDraft(content: string): Promise<MockEvaluationResult> {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  return {
    overallScore: 85,
    dimensions: {
      clarity: 88,
      depth: 82,
      engagement: 87,
      structure: 84,
    },
    suggestions: [
      '可以在引言部分加入更具体的案例来吸引读者',
      '第二部分的论述可以更深入，增加数据支撑',
      '结论部分建议增加对实际应用的指导',
    ],
    strengths: [
      '文章结构清晰，逻辑连贯',
      '观点新颖，提供了独特视角',
      '语言流畅，可读性强',
    ],
  };
}

/**
 * Mock优化建议
 */
export async function mockGetOptimizationSuggestions(
  content: string,
  targetAudience: string
): Promise<string[]> {
  await new Promise((resolve) => setTimeout(resolve, 800));

  return [
    `针对${targetAudience}受众，建议在开头增加与其相关的具体场景描述`,
    '可以考虑增加1-2个数据图表来增强说服力',
    '建议在每个小节后增加简短总结，方便读者快速把握要点',
    '文章整体偏学术化，可适当增加一些生动的案例或比喻',
  ];
}
