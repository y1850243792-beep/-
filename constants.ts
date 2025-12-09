
import { Exercise, ExerciseCategory } from './types';

export const EXERCISES: Exercise[] = [
  {
    id: 'lip-trills-basic',
    title: '唇颤音热身 (Lip Trills)',
    description: '通过放松嘴唇和均匀的气流，激活声带并建立气息支撑。系统性包含一个八度以上的音阶上行与下行。',
    category: ExerciseCategory.WARMUP,
    difficulty: '初级',
    durationMinutes: 5,
    patternName: 'glissando-5th',
    tips: [
      '保持面部肌肉完全放松，像婴儿玩耍一样。',
      '用手指轻轻托住嘴角可以帮助震动。',
      '气息要均匀，不要忽快忽慢。'
    ],
    techniqueGuide: '【嘴型】嘴唇轻闭但保持极度松弛，嘴角微微上扬。【意念】想象气息像流动的水一样持续推动嘴唇，而不是靠嘴唇用力去震动。',
    instructionVideoUrl: 'https://search.bilibili.com/all?keyword=唇颤音'
  },
  {
    id: 'humming-resonance',
    title: '哼鸣共鸣 (Humming)',
    description: '寻找鼻腔和头腔共鸣，提升声音的集中度和穿透力。完整的音阶下行练习。',
    category: ExerciseCategory.WARMUP,
    difficulty: '初级',
    durationMinutes: 3,
    patternName: 'scale-5-tone-desc',
    tips: [
      '感觉嘴唇发麻，声音位置要在前面。',
      '牙关松开，口腔内保持含半口水的状态。'
    ],
    techniqueGuide: '【嘴型】双唇轻闭，上下牙齿分开约一指宽，舌头自然平放。【意念】想象声音汇聚在鼻梁和眉心之间的三角区（面罩区），感觉明显的酥麻震动感。'
  },
  {
    id: 'long-tone-s',
    title: '丝音长气息 (Sss...)',
    description: '练习气息的控制力和稳定性，为歌唱提供源源不断的动力。',
    category: ExerciseCategory.BREATH,
    difficulty: '初级',
    durationMinutes: 4,
    patternName: 'single-note-long',
    tips: [
      '发出"丝"的声音，像漏气的轮胎。',
      '保持声音平稳，不要抖动。',
      '尽量坚持更长的时间。'
    ],
    techniqueGuide: '【嘴型】舌尖轻抵下齿背，牙齿自然咬合，嘴角放松。【意念】想象气息像一条极细且稳定的激光束，均匀、缓慢地向远处发射，腰腹部保持持续的对抗感。'
  },
  {
    id: 'major-scale-5',
    title: '五度音阶 (5-Tone Scale)',
    description: '经典的音准练习，帮助你熟悉调性并拓展音域。建议使用"Mum"或"Gu"发音。全音域上行与下行。',
    category: ExerciseCategory.SCALES,
    difficulty: '初级',
    durationMinutes: 5,
    patternName: 'scale-5-tone-asc-desc',
    tips: [
      '保持喉头稳定，不要随着音高上提。',
      '高音时腹部给更多的支撑力。'
    ],
    techniqueGuide: '【嘴型】保持“竖向”的口腔形状，下巴自然放松下沉，避免横着咧嘴。【意念】发"Mum"音时，想象嘴里含着半口水，制造拱形的口腔空间，让声音在头顶回响。'
  },
  {
    id: 'chromatic-scale',
    title: '半音阶 (Chromatic Scale)',
    description: '练习半音之间的无缝连接，提升音准精细度和声音的颗粒感。全音域上行与下行。',
    category: ExerciseCategory.SCALES,
    difficulty: '中级',
    durationMinutes: 5,
    patternName: 'chromatic-scale',
    tips: [
      '保持气息支撑稳定，不要随着音高变化而改变气息压力。',
      '注意半音之间的距离，不要偏低。',
      '保持声音位置统一，避免断层。'
    ],
    techniqueGuide: '【嘴型】保持元音口型极度稳定，避免随着音阶快速移动而咀嚼下巴。【意念】想象声音像一颗颗珍珠穿在一条直线上，颗粒分明但紧密相连，不要让声音掉下来。'
  },
  {
    id: 'octave-jumps',
    title: '八度跳跃 (Octave Jumps)',
    description: '训练真假声转换和声音的灵活性。大跨度音程练习。',
    category: ExerciseCategory.AGILITY,
    difficulty: '中级',
    durationMinutes: 5,
    patternName: 'octave-arpeggio',
    tips: [
      '低音用胸声，高音自然过渡到头声。',
      '不要为了够高音而挤卡喉咙。'
    ],
    techniqueGuide: '【嘴型】低音时像说话一样自然，高音时需抬起软腭（像打哈欠初期的感觉）。【意念】运用“高音低想”的技巧，越往高唱，意识越要往下沉，像踩在地上一样稳固。'
  },
  {
    id: 'power-sustain',
    title: '强力长音 (Power Sustain)',
    description: '练习保持高强度的声音，增强声带闭合与气息对抗能力。',
    category: ExerciseCategory.POWER,
    difficulty: '中级',
    durationMinutes: 4,
    patternName: 'long-tone-crescendo',
    tips: [
      '保持核心收紧，气息向下沉。',
      '声音要有穿透力，不要喊叫。',
      '尝试从小声渐强到大声，再渐弱。'
    ],
    techniqueGuide: '【嘴型】口腔充分打开，提起笑肌露出上排牙齿，舌头平放。【意念】想象声音像扩音喇叭一样向前辐射，同时核心肌肉向内收紧，形成强大的气息支点来支撑音量。'
  },
  {
    id: 'power-triad',
    title: '强力三和弦 (Power Triad)',
    description: '大跨度长音练习，专注于高音区的穿透力与稳定性。',
    category: ExerciseCategory.POWER,
    difficulty: '高级',
    durationMinutes: 5,
    patternName: 'triad-sustained',
    tips: [
      '高音位置要挂住，不要掉下来。',
      '推荐使用"Hey"或"Ya"发音，打开口腔。',
      '注意喉咙不要紧张，依靠气息支持。'
    ],
    techniqueGuide: '【嘴型】下巴彻底放松下垂，舌根不要后缩，保持咽壁挺立。【意念】发声点要小而聚，像针尖一样穿透，同时保持胸口的宽阔感，不要让声音散开。'
  }
];

export const BASE_FREQUENCY = 130.81; // C3 (Male/Baritone Base)
