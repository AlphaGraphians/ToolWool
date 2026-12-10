'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  QrCode,
  Download,
  Copy,
  Check,
  Type,
  Link,
  Mail,
  Wifi,
  Phone,
  Palette,
  RotateCcw,
  Smartphone,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import QRCode from 'qrcode';
type QrTab = 'text' | 'url' | 'email' | 'wifi' | 'phone';
interface QrSettings {
  fgColor: string;
  bgColor: string;
  size: number;
  errorCorrection: 'L' | 'M' | 'Q' | 'H';
  margin: number;
}
const TAB_CONFIG: { id: QrTab; label: string; icon: React.ElementType; placeholder: string }[] = [
  { id: 'text', label: 'Text', icon: Type, placeholder: 'Enter any text...' },
  { id: 'url', label: 'URL', icon: Link, placeholder: 'https://example.com' },
  { id: 'email', label: 'Email', icon: Mail, placeholder: 'hello@example.com' },
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi, placeholder: '' },
  { id: 'phone', label: 'Phone', icon: Phone, placeholder: '+1 234 567 8900' },
];
const PRESET_COLORS = [
  '#000000', '#2d5a27', '#1e40af', '#7c3aed', '#dc2626',
  '#ea580c', '#ca8a04', '#0d9488', '#db2777', '#4b5563',
];
const ERROR_LEVELS: { value: 'L' | 'M' | 'Q' | 'H'; label: string; desc: string }[] = [
  { value: 'L', label: 'L', desc: '7% recovery' },
  { value: 'M', label: 'M', desc: '15% recovery' },
  { value: 'Q', label: 'Q', desc: '25% recovery' },
  { value: 'H', label: 'H', desc: '30% recovery' },
];
export default function QrGenerator({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<QrTab>('text');
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiEncryption, setWifiEncryption] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [settings, setSettings] = useState<QrSettings>({
    fgColor: '#000000',
    bgColor: '#ffffff',
    size: 300,
    errorCorrection: 'M',
    margin: 2,
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const getQrContent = useCallback((): string => {
    switch (activeTab) {
      case 'text':
        return textInput;
      case 'url':
        return urlInput.startsWith('http') ? urlInput : urlInput ? `https://${urlInput}` : '';
      case 'email': {
        if (!emailInput) return '';
        let mailto = `mailto:${emailInput}`;
        const params: string[] = [];
        if (emailSubject) params.push(`subject=${encodeURIComponent(emailSubject)}`);
        if (emailBody) params.push(`body=${encodeURIComponent(emailBody)}`);
        if (params.length) mailto += `?${params.join('&')}`;
        return mailto;
      }
      case 'wifi': {
        if (!wifiSsid) return '';
        return `WIFI:T:${wifiEncryption};S:${wifiSsid};P:${wifiPassword};H:${wifiHidden ? 'true' : 'false'};;`;
      }
      case 'phone':
        return phoneInput ? `tel:${phoneInput}` : '';
      default:
        return '';
    }
  }, [activeTab, textInput, urlInput, emailInput, emailSubject, emailBody, wifiSsid, wifiPassword, wifiEncryption, wifiHidden, phoneInput]);
  // Generate QR code whenever content or settings change
  useEffect(() => {
    const content = getQrContent();
    if (!content) {
      setQrDataUrl(null);
      return;
    }
    const generateQR = async () => {
      try {
        const dataUrl = await QRCode.toDataURL(content, {
          width: settings.size,
          margin: settings.margin,
          color: {
            dark: settings.fgColor,
            light: settings.bgColor,
          },
          errorCorrectionLevel: settings.errorCorrection,
        });
        setQrDataUrl(dataUrl);
      } catch {
        setQrDataUrl(null);
      }
    };
    const debounce = setTimeout(generateQR, 200);
    return () => clearTimeout(debounce);
  }, [getQrContent, settings]);
  const handleDownloadPNG = async () => {
    const content = getQrContent();
    if (!content) return;
    try {
      const dataUrl = await QRCode.toDataURL(content, {
        width: Math.max(settings.size, 1024),
        margin: settings.margin,
        color: {
          dark: settings.fgColor,
          light: settings.bgColor,
        },
        errorCorrectionLevel: settings.errorCorrection,
      });
      const link = document.createElement('a');
      link.download = `qrcode-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch { /* ignore */ }
  };
  const handleDownloadSVG = async () => {
    const content = getQrContent();
    if (!content) return;
    try {
      const svgString = await QRCode.toString(content, {
        type: 'svg',
        width: settings.size,
        margin: settings.margin,
        color: {
          dark: settings.fgColor,
          light: settings.bgColor,
        },
        errorCorrectionLevel: settings.errorCorrection,
      });
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `qrcode-${Date.now()}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } catch { /* ignore */ }
  };
  const handleCopyToClipboard = async () => {
    if (!qrDataUrl) return;
    try {
      const res = await fetch(qrDataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: copy the data URL as text
      try {
        await navigator.clipboard.writeText(qrDataUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch { /* ignore */ }
    }
  };
  const resetSettings = () => {
    setSettings({
      fgColor: '#000000',
      bgColor: '#ffffff',
      size: 300,
      errorCorrection: 'M',
      margin: 2,
    });
  };
  const content = getQrContent();
  const hasContent = content.length > 0;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-3xl glass rounded-[2rem] overflow-hidden modal-in flex flex-col max-h-[90vh]">
        {/* Header */}
        <div
          className="px-8 py-5 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-4">
            <div
              className="p-3 rounded-2xl"
              style={{ background: 'rgba(122,138,118,0.12)', color: '#7a8a76' }}
            >
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-xl" style={{ color: 'var(--text-primary)' }}>
                QR Code Generator
              </h2>
              <p
                className="text-[10px] uppercase tracking-widest opacity-60 font-bold"
                style={{ color: 'var(--gold)' }}
              >
                Encode anything into scannable codes
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-black/5 rounded-full transition-all"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        {/* Body — scrollable */}
        <div className="p-8 flex flex-col gap-6 overflow-y-auto">
          {/* Tab Bar */}
          <div
            className="flex gap-1 p-1 rounded-2xl"
            style={{ background: 'var(--bg-secondary)' }}
          >
            {TAB_CONFIG.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive ? 'qr-tab-active' : 'qr-tab-inactive'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
          {/* Input Area + Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Input */}
            <div className="flex flex-col gap-4">
              {activeTab === 'text' && (
                <textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Enter any text to encode..."
                  rows={5}
                  className="w-full px-5 py-4 rounded-2xl text-sm resize-none outline-none transition-all"
                  style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)',
                  }}
                />
              )}
              {activeTab === 'url' && (
                <div className="relative">
                  <Link
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full pl-11 pr-5 py-4 rounded-2xl text-sm outline-none transition-all"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}
              {activeTab === 'email' && (
                <div className="flex flex-col gap-3">
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="Email address"
                    className="w-full px-5 py-3.5 rounded-2xl text-sm outline-none"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Subject (optional)"
                    className="w-full px-5 py-3.5 rounded-2xl text-sm outline-none"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <textarea
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Body (optional)"
                    rows={3}
                    className="w-full px-5 py-3.5 rounded-2xl text-sm resize-none outline-none"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}
              {activeTab === 'wifi' && (
                <div className="flex flex-col gap-3">
                  <input
                    type="text"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    placeholder="Network Name (SSID)"
                    className="w-full px-5 py-3.5 rounded-2xl text-sm outline-none"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <input
                    type="password"
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full px-5 py-3.5 rounded-2xl text-sm outline-none"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <div className="flex gap-2">
                    {(['WPA', 'WEP', 'nopass'] as const).map((enc) => (
                      <button
                        key={enc}
                        onClick={() => setWifiEncryption(enc)}
                        className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
                        style={{
                          background:
                            wifiEncryption === enc ? 'var(--accent)' : 'var(--bg-secondary)',
                          color: wifiEncryption === enc ? '#fff' : 'var(--text-secondary)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        {enc === 'nopass' ? 'None' : enc}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-3 px-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wifiHidden}
                      onChange={(e) => setWifiHidden(e.target.checked)}
                      className="w-4 h-4 accent-[#2d5a27] rounded"
                    />
                    <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Hidden network
                    </span>
                  </label>
                </div>
              )}
              {activeTab === 'phone' && (
                <div className="relative">
                  <Phone
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+1 234 567 8900"
                    className="w-full pl-11 pr-5 py-4 rounded-2xl text-sm outline-none transition-all"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}
              {/* Customization Toggle */}
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all self-start"
                style={{
                  background: showSettings ? 'rgba(45,90,39,0.08)' : 'transparent',
                  color: 'var(--accent)',
                }}
              >
                <Palette className="w-4 h-4" />
                Customize Appearance
              </button>
              {/* Settings Panel */}
              {showSettings && (
                <div
                  className="flex flex-col gap-4 p-5 rounded-2xl"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
                >
                  {/* Foreground Color */}
                  <div>
                    <label
                      className="text-xs font-bold uppercase tracking-wider mb-2 block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Foreground Color
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                      {PRESET_COLORS.map((color) => (
                        <button
                          key={`fg-${color}`}
                          onClick={() => setSettings((s) => ({ ...s, fgColor: color }))}
                          className="w-7 h-7 rounded-lg transition-all"
                          style={{
                            background: color,
                            outline:
                              settings.fgColor === color
                                ? '2px solid var(--accent)'
                                : '1px solid var(--border)',
                            outlineOffset: '2px',
                          }}
                        />
                      ))}
                      <input
                        type="color"
                        value={settings.fgColor}
                        onChange={(e) => setSettings((s) => ({ ...s, fgColor: e.target.value }))}
                        className="w-7 h-7 rounded-lg cursor-pointer border-0 p-0"
                      />
                    </div>
                  </div>
                  {/* Background Color */}
                  <div>
                    <label
                      className="text-xs font-bold uppercase tracking-wider mb-2 block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Background Color
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSettings((s) => ({ ...s, bgColor: '#ffffff' }))}
                        className="w-7 h-7 rounded-lg transition-all"
                        style={{
                          background: '#ffffff',
                          outline:
                            settings.bgColor === '#ffffff'
                              ? '2px solid var(--accent)'
                              : '1px solid var(--border)',
                          outlineOffset: '2px',
                        }}
                      />
                      <button
                        onClick={() => setSettings((s) => ({ ...s, bgColor: '#f5f0e8' }))}
                        className="w-7 h-7 rounded-lg transition-all"
                        style={{
                          background: '#f5f0e8',
                          outline:
                            settings.bgColor === '#f5f0e8'
                              ? '2px solid var(--accent)'
                              : '1px solid var(--border)',
                          outlineOffset: '2px',
                        }}
                      />
                      <button
                        onClick={() => setSettings((s) => ({ ...s, bgColor: 'transparent' }))}
                        className="w-7 h-7 rounded-lg transition-all flex items-center justify-center text-[8px] font-bold"
                        style={{
                          background:
                            'repeating-conic-gradient(#ccc 0% 25%, transparent 0% 50%) 50%/8px 8px',
                          outline:
                            settings.bgColor === 'transparent'
                              ? '2px solid var(--accent)'
                              : '1px solid var(--border)',
                          outlineOffset: '2px',
                          color: 'var(--text-muted)',
                        }}
                      />
                      <input
                        type="color"
                        value={settings.bgColor === 'transparent' ? '#ffffff' : settings.bgColor}
                        onChange={(e) => setSettings((s) => ({ ...s, bgColor: e.target.value }))}
                        className="w-7 h-7 rounded-lg cursor-pointer border-0 p-0"
                      />
                    </div>
                  </div>
                  {/* Error Correction Level */}
                  <div>
                    <label
                      className="text-xs font-bold uppercase tracking-wider mb-2 block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Error Correction
                    </label>
                    <div className="flex gap-2">
                      {ERROR_LEVELS.map((level) => (
                        <button
                          key={level.value}
                          onClick={() =>
                            setSettings((s) => ({ ...s, errorCorrection: level.value }))
                          }
                          className="flex-1 flex flex-col items-center py-2 rounded-xl text-xs transition-all"
                          style={{
                            background:
                              settings.errorCorrection === level.value
                                ? 'var(--accent)'
                                : 'transparent',
                            color:
                              settings.errorCorrection === level.value
                                ? '#fff'
                                : 'var(--text-secondary)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          <span className="font-bold">{level.label}</span>
                          <span className="opacity-60 text-[10px]">{level.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* Size Slider */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label
                        className="text-xs font-bold uppercase tracking-wider"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Size
                      </label>
                      <span
                        className="text-xs font-mono font-bold"
                        style={{ color: 'var(--accent)' }}
                      >
                        {settings.size}px
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <ZoomOut className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                      <input
                        type="range"
                        min={128}
                        max={1024}
                        step={32}
                        value={settings.size}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, size: Number(e.target.value) }))
                        }
                        className="flex-1 accent-[#2d5a27]"
                      />
                      <ZoomIn className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                    </div>
                  </div>
                  {/* Margin Slider */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label
                        className="text-xs font-bold uppercase tracking-wider"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Margin
                      </label>
                      <span
                        className="text-xs font-mono font-bold"
                        style={{ color: 'var(--accent)' }}
                      >
                        {settings.margin}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      step={1}
                      value={settings.margin}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, margin: Number(e.target.value) }))
                      }
                      className="w-full accent-[#2d5a27]"
                    />
                  </div>
                  {/* Reset */}
                  <button
                    onClick={resetSettings}
                    className="flex items-center gap-2 text-xs font-bold self-end px-3 py-1.5 rounded-lg transition-all hover:bg-black/5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset defaults
                  </button>
                </div>
              )}
            </div>
            {/* Right: QR Preview */}
            <div className="flex flex-col items-center gap-4">
              <div
                className="w-full aspect-square max-w-[280px] rounded-2xl flex items-center justify-center overflow-hidden"
                style={{
                  background: hasContent
                    ? settings.bgColor === 'transparent'
                      ? 'repeating-conic-gradient(#e5e5e5 0% 25%, #fff 0% 50%) 50%/16px 16px'
                      : settings.bgColor
                    : 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                }}
              >
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Generated QR Code"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 text-center p-6">
                    <Smartphone className="w-10 h-10 opacity-20" style={{ color: 'var(--text-muted)' }} />
                    <p className="text-sm font-medium opacity-40" style={{ color: 'var(--text-muted)' }}>
                      Enter content to generate QR code
                    </p>
                  </div>
                )}
              </div>
              {/* Content character count */}
              {hasContent && (
                <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  {content.length} characters encoded
                </p>
              )}
              {/* Quick copy button */}
              {qrDataUrl && (
                <button
                  onClick={handleCopyToClipboard}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all hover:bg-black/5"
                  style={{ color: copied ? 'var(--accent)' : 'var(--text-secondary)' }}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied!' : 'Copy to clipboard'}
                </button>
              )}
            </div>
          </div>
          {/* Hidden canvas for export */}
          <canvas ref={canvasRef} className="hidden" />
        </div>
        {/* Footer */}
        <div
          className="px-8 py-5 border-t flex items-center justify-between shrink-0"
          style={{ borderColor: 'var(--border)' }}
        >
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {hasContent ? 'QR code ready for download' : 'Enter content to get started'}
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadSVG}
              disabled={!hasContent}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                background: 'transparent',
                color: 'var(--accent)',
                border: '1px solid var(--accent)',
              }}
            >
              <Download className="w-4 h-4" />
              SVG
            </button>
            <button
              onClick={handleDownloadPNG}
              disabled={!hasContent}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              style={{ background: 'var(--accent)' }}
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
