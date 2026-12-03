import { PassiveBranch, PassiveDef } from '../types/skills';

export const PASSIVE_BRANCH_META: Record<PassiveBranch, { label: string; subtitle: string; accent: string }> = {
  offense: {
    label: 'Tấn Công',
    subtitle: 'Khuếch đại sát thương chí mạng & Cận Cuồng',
    accent: '#ef4444',
  },
  technique: {
    label: 'Kỹ Thuật',
    subtitle: 'Tối ưu Dash Cancel, Né Hoàn Hảo & Linh Khí',
    accent: '#38bdf8',
  },
  survival: {
    label: 'Sinh Tồn',
    subtitle: 'Kiểm soát Ô Nhiễm, hồi phục & Thể lực',
    accent: '#f59e0b',
  },
};

export const PASSIVES: PassiveDef[] = [
  // Nhánh Tấn Công
  {
    id: 'p_backstab',
    branch: 'offense',
    name: 'Sát Kích Phía Sau',
    maxLevel: 3,
    description: 'Tăng +10% sát thương mỗi cấp khi tấn công từ phía sau lưng mục tiêu.',
    perLevelValue: 0.1,
    unitLabel: '+10% / cấp',
  },
  {
    id: 'p_frenzy_rhythm',
    branch: 'offense',
    name: 'Nhịp Cận Cuồng',
    maxLevel: 3,
    description: 'Tăng thêm +6% sát thương mỗi cấp khi Ô Nhiễm từ 50% trở lên.',
    perLevelValue: 0.06,
    unitLabel: '+6% / cấp',
  },
  {
    id: 'p_shatter',
    branch: 'offense',
    name: 'Phá Giới',
    maxLevel: 3,
    description: 'Tăng thêm +8% sát thương mỗi cấp lên mục tiêu đang bị Choáng (Vỡ Giáp).',
    perLevelValue: 0.08,
    unitLabel: '+8% / cấp',
  },

  // Nhánh Kỹ Thuật
  {
    id: 'p_dash_cancel',
    branch: 'technique',
    name: 'Lướt Cắt Nhịp',
    maxLevel: 3,
    description: 'Dash Cancel cắt đòn đánh hoặc kỹ năng sẽ giảm 0.4s hồi chiêu mỗi cấp cho các kỹ năng.',
    perLevelValue: 0.4,
    unitLabel: '-0.4s CD / cấp',
  },
  {
    id: 'p_perfect_focus',
    branch: 'technique',
    name: 'Tụ Khí Hoàn Hảo',
    maxLevel: 3,
    description: 'Né Hoàn Hảo hồi thêm +6 MP và +5 Chiến Ý mỗi cấp.',
    perLevelValue: 1,
    unitLabel: '+6 MP · +5 Ý / cấp',
  },
  {
    id: 'p_mp_flow',
    branch: 'technique',
    name: 'Hồi Chuyển Linh Khí',
    maxLevel: 3,
    description: 'Giảm 6% lượng Linh Khí (MP) tiêu hao của mọi kỹ năng mỗi cấp.',
    perLevelValue: 0.06,
    unitLabel: '-6% MP / cấp',
  },

  // Nhánh Sinh Tồn
  {
    id: 'p_calm_mind',
    branch: 'survival',
    name: 'Tâm Cảnh Kiên Định',
    maxLevel: 3,
    description: 'Giảm 10% tốc độ tích tụ Ô Nhiễm Sương mỗi cấp.',
    perLevelValue: 0.1,
    unitLabel: '-10% Ô Nhiễm / cấp',
  },
  {
    id: 'p_break_siphon',
    branch: 'survival',
    name: 'Hấp Thu Phá Giáp',
    maxLevel: 3,
    description: 'Làm Phá Giáp (Stagger Break) mục tiêu sẽ hồi ngay 6% HP tối đa mỗi cấp.',
    perLevelValue: 0.06,
    unitLabel: '+6% HP / cấp',
  },
  {
    id: 'p_silver_step',
    branch: 'survival',
    name: 'Bước Chân Sương Bạc',
    maxLevel: 3,
    description: 'Giảm 8% lượng Thể lực tiêu hao khi thực hiện Dash mỗi cấp.',
    perLevelValue: 0.08,
    unitLabel: '-8% Thể lực / cấp',
  },
];

export const PASSIVE_BY_ID: Record<string, PassiveDef> = Object.fromEntries(PASSIVES.map((p) => [p.id, p]));
export const PASSIVE_BRANCH_ORDER: PassiveBranch[] = ['offense', 'technique', 'survival'];
