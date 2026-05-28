## 1. 架构设计

```mermaid
graph TD
    A["index.html (页面结构)"] --> B["style.css (样式)"]
    A --> C["app.js (核心逻辑)"]
    C --> D["localStorage (数据持久化)"]
    C --> E["Canvas API (图表绘制)"]
    C --> F["DOM API (交互)"]
```

## 2. 技术选型

- **前端**：纯原生 HTML5 + CSS3 + JavaScript (ES6+)，不使用任何框架或库
- **数据存储**：浏览器 localStorage
- **图表**：原生 Canvas 2D API
- **字体**：Google Fonts (Poppins + Inter)
- **图标**：内联 SVG（避免外部依赖）

## 3. 文件结构

```
/
├── index.html          # 主页面结构
├── style.css           # 样式文件
├── app.js              # 核心业务逻辑
└── .trae/
    └── documents/      # 项目文档
```

## 4. 数据模型

### 4.1 数据结构定义

```javascript
// 马拉松训练数据
{
  raceDate: string,      // 比赛日期 ISO格式 'YYYY-MM-DD'
  targetTime: {          // 目标完赛时间
    hours: number,
    minutes: number
  },
  createdAt: number,     // 创建时间戳
  weeks: [               // 12周训练计划
    {
      weekNum: number,   // 周次 1-12
      startDate: string, // 周开始日期
      plannedMileage: number, // 计划里程（公里）
      actualMileage: number,  // 实际里程（公里）
      trainingType: {    // 训练类型安排
        longRun: number,      // 长跑里程
        speedRun: number,     // 速度跑里程
        recoveryRun: number   // 恢复跑里程
      },
      completed: boolean // 是否完成
    }
  ]
}
```

### 4.2 localStorage 键名

- `marathonTrainingPlan` - 存储完整训练计划数据

## 5. 核心算法

### 5.1 训练计划生成算法

**基于目标完赛时间计算基础周里程**：
- 全马完赛时间 T（小时）
- 预估平均配速 = T / 42.195 （小时/公里）
- 第1周基础里程 = max(30, 42.195 * 0.7) 公里
- 每周递增 8-10%，第3、6、9、12周为减量周（减50%）防止过度训练

**训练类型分配**：
- 长跑 (Long Run)：占比 40%，周末进行，每周递增
- 速度跑 (Speed Run)：占比 25%，间歇训练
- 恢复跑 (Recovery Run)：占比 35%，轻松配速

### 5.2 完成率计算

- 单周完成率 = 实际里程 / 计划里程 × 100%
- 总完成率 = Σ实际里程 / Σ计划里程 × 100%

### 5.3 周次计算

- 比赛日期倒推12周为训练开始日期
- 当前日期计算：距离比赛还有几周 = ceil((比赛日期 - 当前日期) / 7)

## 6. Canvas 图表绘制

**柱状图参数**：
- 画布宽度：自适应容器宽度，最小800px
- 画布高度：400px
- 每周两根柱子：蓝色（计划）、橙色（实际）
- 柱子宽度：(可用宽度 / 12) × 0.35
- 柱子间距：(可用宽度 / 12) × 0.3
- 坐标标注：左侧Y轴（里程km），底部X轴（周次）
- 图例：右上角标注计划/实际颜色对应

## 7. 核心函数清单

| 函数名 | 功能说明 |
|--------|----------|
| `initApp()` | 初始化应用，加载本地数据或显示表单 |
| `generatePlan(raceDate, targetHours, targetMinutes)` | 生成12周训练计划 |
| `saveData(data)` | 保存数据到 localStorage |
| `loadData()` | 从 localStorage 加载数据 |
| `renderStats(data)` | 渲染统计概览卡片 |
| `renderChart(data)` | 绘制 Canvas 柱状图 |
| `renderWeeksTable(data)` | 渲染12周训练周表 |
| `updateActualMileage(weekIndex, mileage)` | 更新某周实际里程 |
| `calculateWeeksUntilRace(raceDate)` | 计算距比赛还有几周 |
| `getTotalPlannedMileage(data)` | 计算总计划里程 |
| `getTotalActualMileage(data)` | 计算总实际里程 |
| `getCompletionRate(actual, planned)` | 计算完成率 |
| `resetAllData()` | 清除所有数据重置 |
