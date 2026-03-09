const tenantProfiles = {
  "demo-tenant": {
    tone: "温柔、玄学陪伴、具体可执行",
    signature: "—— LoveBot 云占建议"
  }
};

const tarotDeck = [
  { name: "恋人", meaning: "关系需要坦诚选择，真话比迎合更重要。" },
  { name: "圣杯二", meaning: "你们有和解与重新连接的机会，适合主动示好。" },
  { name: "力量", meaning: "温柔的坚持会胜过情绪化对抗，先稳住自己。" },
  { name: "星星", meaning: "关系存在修复希望，关键是保持耐心和长期投入。" },
  { name: "太阳", meaning: "沟通会逐步转暖，适合安排一次轻松的约会。" }
];

const zodiacTips = {
  "鼠": "你们配对重点在“安全感表达”，建议固定一周一次深聊。",
  "牛": "你们配对偏稳健，避免冷处理，直接给出需求更有效。",
  "虎": "你们配对火花强，争执时先暂停再讨论边界。",
  "兔": "你们配对温和，关键是及时回应，避免猜测。",
  "龙": "你们配对目标感强，适合共同制定 30 天关系计划。",
  "蛇": "你们配对细腻，建议减少试探，增加明确赞美。",
  "马": "你们配对节奏快，注意给彼此留一点独处空间。",
  "羊": "你们配对共情高，但需要把感受落地成行动。",
  "猴": "你们配对有趣，别只聊天，安排线下共同体验。",
  "鸡": "你们配对务实，冲突时先说事实再说感受。",
  "狗": "你们配对忠诚度高，避免翻旧账，聚焦当下问题。",
  "猪": "你们配对包容强，需注意承诺兑现与节奏一致。"
};

const sessions = new Map();

function pickBySeed(list, seedText) {
  const seed = Array.from(seedText).reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return list[seed % list.length];
}

function zodiacFromMessage(message) {
  const match = message.match(/[鼠牛虎兔龙蛇马羊猴鸡狗猪]/g);
  if (!match || match.length < 2) return null;
  return `${match[0]} + ${match[1]}`;
}

function tarotReading(message, profile) {
  const card = pickBySeed(tarotDeck, message);
  return `【塔罗测算】抽到「${card.name}」：${card.meaning} 建议你在 24 小时内发出一条“低压力但真诚”的关心消息，先恢复连接感。${profile.signature}`;
}

function zodiacReading(message, profile) {
  const pair = zodiacFromMessage(message);
  if (!pair) {
    return `【生肖配对】请按“生肖A+生肖B”告诉我，例如“龙+猴”。我会给你们的相处优势与避坑建议。${profile.signature}`;
  }

  const [z1, z2] = pair.split(" + ");
  const tip1 = zodiacTips[z1];
  const tip2 = zodiacTips[z2];
  return `【生肖配对】${pair}：${tip1} 同时 ${tip2} 两个人的关键课题是“明确需求 + 稳定反馈”。${profile.signature}`;
}

function almanacReading(profile) {
  const day = new Date().getDay();
  const phases = ["新月", "上弦", "满月", "下弦", "盈月", "亏月", "平衡日"];
  const todayPhase = phases[day];
  const luckyTime = ["09:00-11:00", "11:00-13:00", "13:00-15:00", "15:00-17:00", "19:00-21:00", "21:00-23:00", "07:00-09:00"][day];
  return `【老黄历运势】今日感情气场：${todayPhase}。宜：主动表达感谢、安排短时约会；忌：情绪上头时追问结论。桃花沟通吉时：${luckyTime}。${profile.signature}`;
}

function relationshipAdvice(message, historyCount, profile) {
  const lowMessage = message.toLowerCase();

  if (lowMessage.includes("沟通") || lowMessage.includes("聊天")) {
    return `先别急着追问“为什么不回我”，今晚试试 20 分钟无手机散步，先分享你今天的一件小事，再邀请 TA 也说一件。把压力改成连接，会更容易恢复沟通。${profile.signature}`;
  }

  if (lowMessage.includes("异地") || lowMessage.includes("distance")) {
    return `异地关系最怕“随机联系”。建议你们固定每周 2 次深度通话（30 分钟），并约定“下次见面日期”，可显著降低不确定焦虑。${profile.signature}`;
  }

  if (lowMessage.includes("吵架") || lowMessage.includes("冷战")) {
    return `先做“情绪降温”再谈对错：暂停 30 分钟，之后用“我感受到……我需要……”句式表达，不贴标签、不翻旧账。争执会更快回到问题本身。${profile.signature}`;
  }

  return `我听见你在认真对待这段关系。你可以先确认彼此目标（继续磨合 / 需要空间 / 重新规划），再提出一个可执行的小行动。第 ${historyCount + 1} 次交流时，优先复盘进展而非重复情绪。${profile.signature}`;
}

function generateAdvice(message, historyCount, profile) {
  if (message.includes("塔罗")) return tarotReading(message, profile);
  if (message.includes("生肖") || /[鼠牛虎兔龙蛇马羊猴鸡狗猪].*[鼠牛虎兔龙蛇马羊猴鸡狗猪]/.test(message)) {
    return zodiacReading(message, profile);
  }
  if (message.includes("黄历") || message.includes("运势")) return almanacReading(profile);
  return relationshipAdvice(message, historyCount, profile);
}

export default function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { tenantId, userId, message } = req.body || {};

  if (!tenantId || !userId || !message) {
    return res.status(400).json({ error: "tenantId, userId and message are required" });
  }

  const profile = tenantProfiles[tenantId] || tenantProfiles["demo-tenant"];
  const sessionKey = `${tenantId}:${userId}`;
  const history = sessions.get(sessionKey) || [];

  const reply = generateAdvice(String(message), history.length, profile);
  history.push({ role: "user", message: String(message), ts: Date.now() });
  history.push({ role: "assistant", message: reply, ts: Date.now() });

  sessions.set(sessionKey, history.slice(-12));

  return res.status(200).json({
    tenantId,
    userId,
    tone: profile.tone,
    reply
  });
}
