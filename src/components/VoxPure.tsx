"use client";

import React from 'react';
import { X, Volume2, ExternalLink } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface VoxPureProps {
  onClose: () => void;
}

const VoxPure: React.FC<VoxPureProps> = ({ onClose }) => {
  const { t } = useLanguage();

  const toolTitle =
    t.catUnit === 'Unit'     ? 'VoxPure Audio Studio'              :
    t.catUnit === 'اکائی'    ? 'وُکس پیور آڈیو اسٹوڈیو'            :
    t.catUnit === 'وحدة'     ? 'استوديو فوكس بيور الصوتي'          :
    t.catUnit === '单位'     ? 'VoxPure 音频清理工作室'             :
    t.catUnit === 'Unité'    ? 'Studio Audio VoxPure'              :
    t.catUnit === 'Einheit'  ? 'VoxPure Audio-Studio'              :
    t.catUnit === 'Unidad'   ? 'Estudio de Audio VoxPure'          :
    t.catUnit === 'इकाई'     ? 'VoxPure ऑडियो स्टूडियो'             :
    t.catUnit === 'Unidade'  ? 'Estúdio de Áudio VoxPure'          :
    t.catUnit === 'Единица'  ? 'Аудиостудия VoxPure'               :
    t.catUnit === '単位'     ? 'VoxPure オーディオスタジオ'        :
    t.catUnit === '단위'     ? 'VoxPure 오디오 스튜디오'           :
    'VoxPure Audio Studio';

  const subtitleLabel =
    t.catUnit === 'Unit'     ? '100% Local Browser DSP • Noise, Clicks, EQ & Loudness' :
    t.catUnit === 'اکائی'    ? '100% مقامی براؤزر ڈی ایس پی • شور، کلکس، ای کیو اور لاؤڈنس' :
    '100% Local Browser DSP • Noise, Clicks, EQ & Loudness';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: 'var(--bg-primary, #0b0f17)' }}
    >
      <div
        className="flex items-center justify-between px-4 py-2.5 border-b shrink-0"
        style={{
          background: 'var(--bg-card, #111827)',
          borderColor: 'var(--border, rgba(255,255,255,0.1))',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 shrink-0">
            <Volume2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2
              className="text-sm font-bold truncate"
              style={{ color: 'var(--text-primary, #f9fafb)' }}
            >
              {toolTitle}
            </h2>
            <p
              className="text-[11px] truncate"
              style={{ color: 'var(--text-muted, #9ca3af)' }}
            >
              {subtitleLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/voxpure/index.html"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all hover:opacity-85"
            style={{
              background: 'var(--bg-secondary, #1f2937)',
              borderColor: 'var(--border, rgba(255,255,255,0.1))',
              color: 'var(--text-secondary, #e5e7eb)',
            }}
          >
            <span>Open Full Tab</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            onClick={onClose}
            aria-label="Close VoxPure"
            className="p-2 rounded-xl border transition-all hover:opacity-85"
            style={{
              background: 'var(--bg-secondary, #1f2937)',
              borderColor: 'var(--border, rgba(255,255,255,0.1))',
              color: 'var(--text-secondary, #e5e7eb)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 w-full h-full min-h-0">
        <iframe
          src="/voxpure/index.html"
          title="VoxPure Audio Cleanup Studio"
          allow="microphone; clipboard-write"
          className="w-full h-full border-0 block"
        />
      </div>
    </div>
  );
};

export default VoxPure;
