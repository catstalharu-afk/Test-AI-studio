import { ReactNode, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { GearIcon, GearSlot } from '../assets/GearIcons';
import { ItemIcon, ItemIconId, SealIconId, SealLevel } from '../assets/ItemIcons';
import { WeaponIcon } from '../assets/WeaponIcons';
import { WorldIcon, WorldIconId } from '../assets/WorldIcons';
import {
  getEnhanceTierLabel,
  getEnhanceVisualTier,
  getRarityConfig,
  RARITY_TIERS,
  RarityTier,
} from '../config/rarities';
import { WEAPON_ORDER, WEAPONS } from '../config/weapons';

type GalleryTab = 'weapons' | 'gear' | 'items' | 'world';

interface IconGalleryModalProps {
  open: boolean;
  currentRarity: RarityTier;
  currentEnhance: number;
  onClose: () => void;
  onApplyToPlayer: (rarity: RarityTier, enhance: number) => void;
}

const GEAR_SLOTS: Array<[GearSlot, string]> = [
  ['helmet', 'Mũ / Mão'], ['armor', 'Áo / Pháp Bào'], ['gloves', 'Găng Tay'], ['boots', 'Ủng Chiến'], ['ring', 'Nhẫn Cổ Ấn'],
];
const CONSUMABLES: Array<[ItemIconId, string]> = [
  ['blood_pill', 'Huyết Đan'], ['incense', 'Hương Định Hồn'], ['talisman', 'Phù Chú Nghi Thức'],
];
const SEALS: Array<[SealIconId, string]> = [
  ['seal_crimson', 'Ấn Phá Sát'], ['seal_azure', 'Ấn Linh Khí'], ['seal_emerald', 'Ấn Trường Sinh'],
  ['seal_amber', 'Ấn Trấn Giáp'], ['seal_void', 'Ấn Sương Xám'],
];
const FORGE_MATS: Array<[ItemIconId, string]> = [
  ['enhance_stone', 'Đá Tinh Luyện'], ['refine_dust', 'Bụi Tro Linh'], ['protect_charm', 'Bùa Hộ Khí'],
  ['boss_essence', 'Tinh Hoa Dị Vật'], ['blueprint', 'Bản Thiết Kế Cổ'], ['elixir_bottle', 'Huyền Dược'],
];
const HABITAT_MATS: Array<[ItemIconId, string]> = [
  ['mat_harbor', 'Sương Cảng Hồn'], ['mat_paper', 'Giấy Tiền Cổ'], ['mat_boiler', 'Dầu Hơi Độc'],
  ['mat_clock', 'Bánh Răng'], ['mat_cinnabar', 'Quặng Chu Sa'], ['mat_tomb', 'Ấn Hoàng Triều'], ['mat_void', 'Mảnh Gương Sương'],
];
const STAT_ICONS: Array<[WorldIconId, string]> = [
  ['stat_str', 'Lực Chiến (STR)'], ['stat_agi', 'Thân Pháp (AGI)'], ['stat_vit', 'Thể Phách (VIT)'], ['stat_luk', 'Cơ Duyên (LUK)'],
];
const HAB_ICONS: Array<[WorldIconId, string]> = [
  ['hab_hub', 'Thành Sương Bạc'], ['hab_harbor', 'Bến Cảng Sương'], ['hab_paper', 'Phố Giấy Tiền'], ['hab_boiler', 'Lò Hơi Độc'],
  ['hab_clock', 'Tháp Đồng Hồ'], ['hab_cinnabar', 'Mỏ Quặng Chu Sa'], ['hab_tomb', 'Huyết Nguyệt Mộ'], ['hab_void', 'Gương Vỡ Hư Không'],
];
const WORLD_OBJS: Array<[WorldIconId, string]> = [
  ['portal', 'Cổng'], ['chest', 'Rương Báu'], ['clue', 'Manh Mối'], ['altar', 'Tế Đàn Cổ'], ['cracked_wall', 'Tường Nứt'],
  ['lantern', 'Đèn Lồng'], ['title_crest', 'Danh Hiệu'], ['stagger_shield', 'Khiên Phá Thế'], ['corruption_eye', 'Mắt Ô Nhiễm'],
];
const TABS: Array<[GalleryTab, string]> = [
  ['weapons', 'Vũ Khí 9 Bậc'], ['gear', 'Giáp & Nhẫn'], ['items', 'Vật Phẩm & Ấn Ký'], ['world', 'Thế Giới & Chỉ Số'],
];

function IconCard({ icon, label, sub }: { icon: ReactNode; label: string; sub?: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 border border-[#8b6b3d]/40 bg-[#121622] p-2.5 text-center">
      {icon}
      <span className="text-[11px] font-medium leading-tight text-[#e7e2d5]">{label}</span>
      {sub && <span className="text-[10px] text-[#9b9588]">{sub}</span>}
    </div>
  );
}

export function IconGalleryModal({ open, currentRarity, currentEnhance, onClose, onApplyToPlayer }: IconGalleryModalProps) {
  const [tab, setTab] = useState<GalleryTab>('weapons');
  const [rarity, setRarity] = useState<RarityTier>(currentRarity);
  const [enhance, setEnhance] = useState<number>(currentEnhance);
  const [sealLevel, setSealLevel] = useState<SealLevel>(3);

  useEffect(() => {
    if (!open) return;
    setRarity(currentRarity);
    setEnhance(currentEnhance);
    // Sync only on modal open transition so in-modal slider edits are never overwritten
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const rcfg = getRarityConfig(rarity);
  const eTier = getEnhanceVisualTier(enhance);

  return (
    <div role="dialog" aria-modal="true" aria-label="Phòng Trưng Bày Icon SVG" className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[88vh] w-full max-w-[1060px] flex-col border border-[#8b6b3d] bg-[#0b0e15] text-[#e7e2d5] shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#8b6b3d]/45 px-5 py-3">
          <div>
            <h2 className="font-display text-base font-semibold tracking-wide text-[#f3e7d0]">Phòng Trưng Bày Icon SVG — Hệ 9 Bậc Phẩm Chất</h2>
            <p className="mt-0.5 text-xs text-[#9b9588]">
              Bậc {rarity} ({rcfg.name}) · Hình dáng Cấp {rcfg.silhouetteTier} · Cường hóa +{enhance} ({getEnhanceTierLabel(enhance)})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => onApplyToPlayer(rarity, enhance)} className="border border-[#c49b5f] bg-[#2a2115] px-3 py-1.5 text-xs font-semibold text-[#fef3c7] hover:bg-[#3d2f1d]">
              Áp lên nhân vật
            </button>
            <button type="button" aria-label="Đóng phòng trưng bày" onClick={onClose} className="flex h-8 w-8 items-center justify-center border border-[#8b6b3d]/55 bg-[#151a24] text-[#c4b79f] hover:border-[#c49b5f] hover:text-white">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Tabs & Shared Rarity/Enhance Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8b6b3d]/30 bg-[#10141f] px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-1" role="tablist">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                className={`border px-3 py-1.5 text-xs font-medium transition-colors ${tab === id ? 'border-[#c49b5f] bg-[#272014] text-[#fef3c7]' : 'border-transparent text-[#9b9588] hover:border-[#8b6b3d]/40 hover:text-[#e7e2d5]'}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1" aria-label="Chọn bậc phẩm chất">
              {RARITY_TIERS.map((t) => {
                const c = getRarityConfig(t);
                return (
                  <button key={t} type="button" title={`Bậc ${t}: ${c.name}`} onClick={() => setRarity(t)}
                    style={{ borderColor: rarity === t ? c.color : 'rgba(139,107,61,0.35)', backgroundColor: rarity === t ? c.bgColor : '#131722', color: c.color }}
                    className="h-6 w-6 border text-[11px] font-bold tabular-nums hover:scale-105">{t}</button>
                );
              })}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#9b9588]">Cường hóa:</span>
              {[0, 5, 8, 11, 15].map((v) => (
                <button key={v} type="button" onClick={() => setEnhance(v)}
                  className={`border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${enhance === v ? 'border-[#fde68a] bg-[#2e2413] text-[#fef3c7]' : 'border-[#8b6b3d]/40 bg-[#151a24] text-[#a69f92] hover:text-white'}`}>+{v}</button>
              ))}
              <input type="range" min={0} max={15} value={enhance} aria-label="Thanh cấp cường hóa" onChange={(e) => setEnhance(parseInt(e.target.value, 10))} className="ash-slider w-20" />
            </div>
          </div>
        </div>

        {/* Tab Bodies */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {tab === 'weapons' && WEAPON_ORDER.map((wId) => (
            <section key={wId}>
              <h3 className="mb-2 text-xs font-semibold text-[#d6c9b4]">{WEAPONS[wId].name} · {WEAPONS[wId].subtitle}</h3>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
                {RARITY_TIERS.map((t) => {
                  const c = getRarityConfig(t);
                  return (
                    <button key={t} type="button" onClick={() => { setRarity(t); onApplyToPlayer(t, enhance); }}
                      style={{ backgroundColor: c.bgColor, borderColor: c.borderColor }}
                      className={`flex flex-col items-center gap-1 border p-2 text-center transition-transform hover:scale-[1.03] ${c.animatedBorder ? 'ash-shimmer-tier9' : eTier === 3 ? 'ash-awakened-shimmer' : ''}`}>
                      <WeaponIcon type={wId} rarity={t} enhance={enhance} size={50} />
                      <span style={{ color: c.color }} className="text-[11px] font-semibold leading-tight">{c.name}</span>
                      <span className="text-[10px] tabular-nums text-[#9b9588]">Cấp {c.silhouetteTier} · +{enhance}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          {tab === 'gear' && (
            <>
              <section>
                <h3 className="mb-2 text-xs font-semibold text-[#d6c9b4]">Bậc {rarity} ({rcfg.name}) · Cường hóa +{enhance}</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {GEAR_SLOTS.map(([slot, label]) => (
                    <div key={slot} style={{ backgroundColor: rcfg.bgColor, borderColor: rcfg.borderColor }} className={`flex flex-col items-center gap-2 border p-3 ${rcfg.animatedBorder ? 'ash-shimmer-tier9' : eTier === 3 ? 'ash-awakened-shimmer' : ''}`}>
                      <GearIcon slot={slot} rarity={rarity} enhance={enhance} size={56} />
                      <span style={{ color: rcfg.color }} className="text-xs font-semibold">{label}</span>
                    </div>
                  ))}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-xs font-semibold text-[#d6c9b4]">So sánh 3 Cấp Hình Dáng (Thường B2 · Sử Thi B6 · Thái Cổ B9)</h3>
                <div className="space-y-2">
                  {GEAR_SLOTS.map(([slot, label]) => (
                    <div key={slot} className="grid grid-cols-3 gap-2.5">
                      {([2, 6, 9] as RarityTier[]).map((t) => {
                        const c = getRarityConfig(t);
                        return (
                          <div key={t} style={{ backgroundColor: c.bgColor, borderColor: c.borderColor }} className={`flex items-center gap-3 border px-3 py-2 ${c.animatedBorder ? 'ash-shimmer-tier9' : ''}`}>
                            <GearIcon slot={slot} rarity={t} enhance={enhance} size={46} />
                            <div className="min-w-0">
                              <div style={{ color: c.color }} className="truncate text-xs font-semibold">{label}</div>
                              <div className="text-[10px] text-[#9b9588]">Cấp {c.silhouetteTier} · {c.name}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {tab === 'items' && (
            <>
              <section>
                <h3 className="mb-2 text-xs font-semibold text-[#d6c9b4]">3 Vật Phẩm Chiến Thuật</h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {CONSUMABLES.map(([id, label]) => <IconCard key={id} icon={<ItemIcon id={id} size={48} />} label={label} />)}
                </div>
              </section>
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#d6c9b4]">5 Loại Ấn Ký Khảm (Đổi Cấp Ấn 1–5)</h3>
                  <div className="flex items-center gap-1">
                    {([1, 2, 3, 4, 5] as SealLevel[]).map((lv) => (
                      <button key={lv} type="button" onClick={() => setSealLevel(lv)} className={`border px-2 py-0.5 text-[11px] font-semibold ${sealLevel === lv ? 'border-[#c49b5f] bg-[#2a2115] text-[#fef3c7]' : 'border-[#8b6b3d]/40 bg-[#151a24] text-[#9b9588]'}`}>
                        Cấp {lv}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {SEALS.map(([id, label]) => <IconCard key={id} icon={<ItemIcon id={id} level={sealLevel} size={50} />} label={label} sub={`Khung Cấp ${sealLevel}`} />)}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-xs font-semibold text-[#d6c9b4]">6 Nguyên Liệu Lò Rèn &amp; Thăng Phẩm</h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
                  {FORGE_MATS.map(([id, label]) => <IconCard key={id} icon={<ItemIcon id={id} size={46} />} label={label} />)}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-xs font-semibold text-[#d6c9b4]">7 Nguyên Liệu Sinh Cảnh (7 Habitat Chiến Đấu)</h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-7">
                  {HABITAT_MATS.map(([id, label]) => <IconCard key={id} icon={<ItemIcon id={id} size={46} />} label={label} />)}
                </div>
              </section>
            </>
          )}

          {tab === 'world' && (
            <>
              <section>
                <h3 className="mb-2 text-xs font-semibold text-[#d6c9b4]">4 Chỉ Số Cốt Lõi</h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {STAT_ICONS.map(([id, label]) => <IconCard key={id} icon={<WorldIcon id={id} size={46} />} label={label} />)}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-xs font-semibold text-[#d6c9b4]">8 Huy Hiệu Habitat</h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {HAB_ICONS.map(([id, label]) => <IconCard key={id} icon={<WorldIcon id={id} size={46} />} label={label} />)}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-xs font-semibold text-[#d6c9b4]">9 Vật Thể Bản Đồ &amp; Hệ Thống</h3>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-9">
                  {WORLD_OBJS.map(([id, label]) => <IconCard key={id} icon={<WorldIcon id={id} size={44} />} label={label} />)}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
