import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../i18n/LanguageContext';
import {
  fetchLatestAppRelease,
  isManagedGitHubReleaseUrl,
} from '../services/appReleaseService';
import {
  AppWindow,
  Camera,
  Check,
  Clipboard,
  ClipboardPaste,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileUp,
  History,
  ImagePlus,
  KeyRound,
  Keyboard,
  Loader2,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  MousePointer,
  MousePointer2,
  Paperclip,
  PenLine,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  PictureInPicture2,
  RefreshCw,
  Send,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Sparkles,
  SwitchCamera,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import {
  acquireAndroidMediaProjectionStream,
  appendDeskSessionLog,
  canShareCamera,
  canShareDisplayScreen,
  clearDeskSessionLogs,
  detectDeskDeviceType,
  endDeskSession,
  fetchWaitingDeskSession,
  FILE_CHUNK_BYTES,
  formatDeskId,
  formatFileSize,
  generateDeskPin,
  generateSessionToken,
  getAndroidScreenCaptureBridge,
  getDeskSessionLogs,
  getRecentDesks,
  hostAcceptIncomingCall,
  hostSubmitAnswerSdp,
  loadOrCreateHostToken,
  loadOrCreateMyDeskId,
  MAX_CLIPBOARD_CHARS,
  MAX_FILE_TRANSFER_BYTES,
  MAX_SDP_LENGTH,
  openHostDeskSession,
  regenerateMyDeskId,
  removeRecentDesk,
  resetHostSessionToStandby,
  RTC_ICE_SERVERS,
  sanitizeDeskId,
  sanitizeTransferFileName,
  stopAndroidMediaProjection,
  saveRecentDesk,
  subscribeDeskSession,
  viewerCancelRinging,
  viewerRingStandbyHost,
  viewerSubmitOfferSdp,
  waitForIceGathering,
  type DeskChatMessage,
  type DeskDataMessage,
  type DeskDeviceType,
  type DeskMouseButton,
  type DeskSessionLogEntry,
  type DeskShareMode,
  type RecentDeskEntry,
} from '../services/remoteDeskService';
import { QuickShareLinkButton } from './QuickShareLinkButton';

declare global {
  interface Window {
    alAminDesktop?: {
      isDesktopExe?: boolean;
      platform?: string;
      supportsRemoteControl?: boolean;
      supportsMiniWindow?: boolean;
      setRemoteControlEnabled?: (enabled: boolean) => Promise<{ ok: boolean; enabled?: boolean }>;
      setMiniWindowMode?: (enabled: boolean) => Promise<{ ok: boolean; enabled?: boolean }>;
      sendRemoteInput?: (payload: DeskDataMessage) => Promise<boolean>;
      focusWindow?: () => Promise<boolean>;
      readClipboard?: () => Promise<{ ok: boolean; text: string }>;
      writeClipboard?: (text: string) => Promise<boolean>;
    };
  }
}

type DeskMode = 'idle' | 'hosting' | 'viewing';
type DeskTool = 'control' | 'pointer' | 'click' | 'draw';
type ConnectionPhase =
  | 'idle'
  | 'starting'
  | 'ringing'
  | 'waiting'
  | 'connecting'
  | 'connected';
type DrawerTab = 'chat' | 'files';

interface IncomingCallRequest {
  sessionKey: string;
  viewerToken: string;
  viewerDeviceType: DeskDeviceType;
  receivedAt: number;
}

interface FileTransferItem {
  id: string;
  name: string;
  size: number;
  mime: string;
  direction: 'sent' | 'received';
  progress: number;
  status: 'transferring' | 'done' | 'error';
  blobUrl?: string;
  ts: number;
}

interface ClipboardSyncItem {
  id: string;
  text: string;
  sender: 'host' | 'viewer';
  ts: number;
}

interface IncomingFileBuffer {
  id: string;
  name: string;
  size: number;
  mime: string;
  totalChunks: number;
  chunks: string[];
  received: number;
}

interface ClickRipple {
  id: string;
  x: number;
  y: number;
  from: 'self' | 'remote';
  createdAt: number;
}

interface DrawStroke {
  id: string;
  color: string;
  points: Array<{ x: number; y: number }>;
}

function arrayBufferToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function playIncomingRingTone(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones = [
      { start: 0, dur: 0.16, freq: 784 },
      { start: 0.2, dur: 0.22, freq: 988 },
    ];
    tones.forEach((t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(t.freq, now + t.start);
      gain.gain.setValueAtTime(0.0001, now + t.start);
      gain.gain.exponentialRampToValueAtTime(0.12, now + t.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t.start + t.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t.start);
      osc.stop(now + t.start + t.dur + 0.03);
    });
    window.setTimeout(() => void ctx.close().catch(() => undefined), 900);
  } catch {
    // Ignore autoplay restriction errors
  }
}

interface RemoteDeskViewProps {
  initialPartnerDeskId?: string;
  exeDownloadUrl?: string;
  apkDownloadUrl?: string;
  referrerUid?: string;
  onBackToRemoteServices?: () => void;
}

const DRAW_COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6'];

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function compactSdpIfNeeded(sdp: string): string {
  if (sdp.length <= MAX_SDP_LENGTH) return sdp;
  const lines = sdp
    .split(/\r?\n/)
    .filter((line) => !line.startsWith('a=extmap-allow-mixed') && !line.startsWith('a=msid-semantic'));
  const compact = lines.join('\r\n');
  if (compact.length <= MAX_SDP_LENGTH) return compact;
  return sdp;
}

function mouseButtonFromNumber(num: number): DeskMouseButton {
  if (num === 2) return 'right';
  if (num === 1) return 'middle';
  return 'left';
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const RemoteDeskView: React.FC<RemoteDeskViewProps> = ({
  initialPartnerDeskId = '',
  exeDownloadUrl = '',
  apkDownloadUrl = '',
  referrerUid,
  onBackToRemoteServices,
}) => {
  const { t } = useLanguage();
  const desktopBridge =
    typeof window !== 'undefined' ? window.alAminDesktop : undefined;
  const supportsHostOsControl = Boolean(desktopBridge?.supportsRemoteControl);
  const isInsideDesktopExe = Boolean(desktopBridge?.isDesktopExe);

  const [myDeskId, setMyDeskId] = useState<string>(() => loadOrCreateMyDeskId());
  const [myPin, setMyPin] = useState<string>(() => generateDeskPin());
  const [showMyPin, setShowMyPin] = useState(true);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [allowRemoteControl, setAllowRemoteControl] = useState<boolean>(
    supportsHostOsControl
  );

  const [partnerIdInput, setPartnerIdInput] = useState<string>(() =>
    sanitizeDeskId(initialPartnerDeskId)
  );
  const [partnerPinInput, setPartnerPinInput] = useState('');
  const [showPartnerPin, setShowPartnerPin] = useState(false);
  const [recentDesks, setRecentDesks] = useState<RecentDeskEntry[]>(() =>
    getRecentDesks()
  );

  const [shareMic, setShareMic] = useState(true);
  const [micMuted, setMicMuted] = useState(false);
  const [remoteAudioMuted, setRemoteAudioMuted] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');

  const [mode, setMode] = useState<DeskMode>('idle');
  const [shareMode, setShareMode] = useState<DeskShareMode>('screen');
  const [phase, setPhase] = useState<ConnectionPhase>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Remote OS mouse & keyboard control states
  const [hostCanBeControlled, setHostCanBeControlled] = useState(false);
  const [touchRightClickMode, setTouchRightClickMode] = useState(false);

  // Live overlay collaboration state
  const [activeTool, setActiveTool] = useState<DeskTool>('pointer');
  const [drawColor, setDrawColor] = useState<string>(DRAW_COLORS[0]);
  const [remotePointer, setRemotePointer] = useState<{ x: number; y: number } | null>(null);
  const [selfPointer, setSelfPointer] = useState<{ x: number; y: number } | null>(null);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<DrawStroke | null>(null);

  const [videoFit, setVideoFit] = useState<'contain' | 'cover'>('contain');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPipActive, setIsPipActive] = useState(false);
  const [isMiniWindow, setIsMiniWindow] = useState(false);
  const [mobileShareModalOpen, setMobileShareModalOpen] = useState(false);
  const [isScreenshotMode, setIsScreenshotMode] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('chat');
  const [unreadChat, setUnreadChat] = useState(0);
  const [unreadFiles, setUnreadFiles] = useState(0);
  const [chatMessages, setChatMessages] = useState<DeskChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [transferItems, setTransferItems] = useState<FileTransferItem[]>([]);
  const [clipboardItems, setClipboardItems] = useState<ClipboardSyncItem[]>([]);
  const [clipboardDraft, setClipboardDraft] = useState('');
  const [showClipboardBox, setShowClipboardBox] = useState(false);
  const [copiedClipId, setCopiedClipId] = useState('');
  const [dataChannelOpen, setDataChannelOpen] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [showHostScreenPreview, setShowHostScreenPreview] = useState(false);

  // Incoming call standby & local session history state
  const [standbyStatus, setStandbyStatus] = useState<'connecting' | 'online' | 'error'>(
    'connecting'
  );
  const [incomingCall, setIncomingCall] = useState<IncomingCallRequest | null>(null);
  const [acceptShareMode, setAcceptShareMode] = useState<'screen' | 'camera' | 'screenshot'>(
    () => (canShareDisplayScreen() ? 'screen' : 'camera')
  );
  const [acceptingCall, setAcceptingCall] = useState(false);
  const [sessionLogs, setSessionLogs] = useState<DeskSessionLogEntry[]>(() =>
    getDeskSessionLogs()
  );

  const screenSupported = useMemo(() => canShareDisplayScreen(), []);
  const cameraSupported = useMemo(() => canShareCamera(), []);
  const deviceType = useMemo(() => detectDeskDeviceType(), []);

  // Refs for WebRTC & cleanup
  const hostTokenRef = useRef<string>(loadOrCreateHostToken());
  const viewerTokenRef = useRef<string>('');
  const sessionKeyRef = useRef<string>('');
  const standbySessionKeyRef = useRef<string>('');
  const standbyUnsubRef = useRef<(() => void) | null>(null);
  const lastRungTokenRef = useRef<string>('');
  const acceptingIncomingCallRef = useRef<IncomingCallRequest | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const screenshotCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenshotImageRef = useRef<HTMLImageElement | null>(null);
  const screenshotTimerRef = useRef<number | null>(null);
  const answeredOfferRef = useRef<string>('');
  const appliedAnswerRef = useRef<string>('');
  const lastPointerSentRef = useRef<number>(0);
  const remotePointerTimerRef = useRef<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const chatOpenRef = useRef(false);
  const drawerTabRef = useRef<DrawerTab>('chat');
  const modeRef = useRef<DeskMode>('idle');
  const phaseRef = useRef<ConnectionPhase>('idle');
  const allowRemoteControlRef = useRef<boolean>(allowRemoteControl);
  const isMouseDraggingRef = useRef(false);
  const incomingFilesRef = useRef<Map<string, IncomingFileBuffer>>(new Map());
  const transferItemsRef = useRef<FileTransferItem[]>([]);
  const activeLogMetaRef = useRef<{
    partnerDeskId: string;
    direction: 'incoming' | 'outgoing';
    deviceType: DeskDeviceType;
    shareMode: DeskShareMode | 'screenshot';
    connectedAt: number | null;
    logged: boolean;
  } | null>(null);

  useEffect(() => {
    chatOpenRef.current = chatOpen;
    if (chatOpen) {
      if (drawerTabRef.current === 'chat') setUnreadChat(0);
      if (drawerTabRef.current === 'files') setUnreadFiles(0);
    }
  }, [chatOpen]);

  useEffect(() => {
    drawerTabRef.current = drawerTab;
    if (chatOpenRef.current) {
      if (drawerTab === 'chat') setUnreadChat(0);
      if (drawerTab === 'files') setUnreadFiles(0);
    }
  }, [drawerTab]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    transferItemsRef.current = transferItems;
  }, [transferItems]);

  // Auto-open standby signaling session so partners can dial this ID & PIN and send an Accept request
  useEffect(() => {
    if (mode !== 'idle') {
      if (standbyUnsubRef.current) {
        standbyUnsubRef.current();
        standbyUnsubRef.current = null;
      }
      return;
    }

    let cancelled = false;
    setStandbyStatus('connecting');
    setIncomingCall(null);

    const startStandby = async () => {
      try {
        let activePin = myPin;
        let res: { sessionKey: string; hostToken: string } | null = null;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          if (cancelled) return;
          try {
            res = await openHostDeskSession({
              deskId: myDeskId,
              pin: activePin,
              hostToken: hostTokenRef.current,
              shareMode: screenSupported ? 'screen' : 'camera',
              hostDeviceType: deviceType,
              initialStatus: 'standby',
            });
            break;
          } catch (err) {
            if (err instanceof Error && err.message === 'PIN_COLLISION') {
              activePin = generateDeskPin();
              if (!cancelled) setMyPin(activePin);
              continue;
            }
            throw err;
          }
        }
        if (cancelled || !res) return;

        standbySessionKeyRef.current = res.sessionKey;
        setStandbyStatus('online');

        standbyUnsubRef.current = subscribeDeskSession(
          res.sessionKey,
          (session) => {
            if (cancelled || !session) return;
            if (session.status === 'ringing' && session.viewerToken) {
              const req: IncomingCallRequest = {
                sessionKey: res.sessionKey,
                viewerToken: session.viewerToken,
                viewerDeviceType:
                  session.viewerDeviceType === 'mobile' ? 'mobile' : 'desktop',
                receivedAt: Date.now(),
              };
              setIncomingCall(req);
              if (lastRungTokenRef.current !== session.viewerToken) {
                lastRungTokenRef.current = session.viewerToken;
                playIncomingRingTone();
                if (desktopBridge?.focusWindow) {
                  void desktopBridge.focusWindow();
                }
              }
            } else if (session.status === 'standby' || session.status === 'ended') {
              lastRungTokenRef.current = '';
              setIncomingCall(null);
            }
          },
          () => {
            if (!cancelled) setStandbyStatus('error');
          }
        );
      } catch {
        if (!cancelled) setStandbyStatus('error');
      }
    };

    void startStandby();

    return () => {
      cancelled = true;
      if (standbyUnsubRef.current) {
        standbyUnsubRef.current();
        standbyUnsubRef.current = null;
      }
    };
  }, [mode, myDeskId, myPin, deviceType, screenSupported, desktopBridge]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    allowRemoteControlRef.current = allowRemoteControl;
  }, [allowRemoteControl]);

  useEffect(() => {
    if (initialPartnerDeskId) {
      setPartnerIdInput(sanitizeDeskId(initialPartnerDeskId));
    }
  }, [initialPartnerDeskId]);

  useEffect(() => {
    if (phase !== 'connected') {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (chatOpen && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, chatOpen]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const supportsPip =
    typeof document !== 'undefined' &&
    'pictureInPictureEnabled' in document &&
    Boolean(document.pictureInPictureEnabled);
  const supportsMiniWindow = Boolean(
    desktopBridge?.supportsMiniWindow && desktopBridge?.setMiniWindowMode
  );

  // Keep PiP button state synced with native browser/Electron PiP window events
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onEnterPip = () => setIsPipActive(true);
    const onLeavePip = () => setIsPipActive(false);
    video.addEventListener('enterpictureinpicture', onEnterPip);
    video.addEventListener('leavepictureinpicture', onLeavePip);
    return () => {
      video.removeEventListener('enterpictureinpicture', onEnterPip);
      video.removeEventListener('leavepictureinpicture', onLeavePip);
    };
  }, [mode]);

  const attachStreamToVideo = useCallback(
    (stream: MediaStream | null, muted: boolean) => {
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      video.muted = muted;
      if (stream) {
        video
          .play()
          .then(() => setAutoplayBlocked(false))
          .catch(() => setAutoplayBlocked(true));
      }
    },
    []
  );

  const suppressSelfMirror =
    mode === 'hosting' &&
    shareMode === 'screen' &&
    !isScreenshotMode &&
    !showHostScreenPreview;

  useEffect(() => {
    if (mode === 'hosting' && localStreamRef.current) {
      if (suppressSelfMirror) {
        attachStreamToVideo(null, true);
      } else {
        attachStreamToVideo(localStreamRef.current, true);
      }
    } else if (mode === 'viewing' && remoteStreamRef.current) {
      attachStreamToVideo(remoteStreamRef.current, remoteAudioMuted);
    }
  }, [mode, phase, remoteAudioMuted, suppressSelfMirror, attachStreamToVideo]);

  const sendDataMessage = useCallback((msg: DeskDataMessage) => {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== 'open') return;
    try {
      dc.send(JSON.stringify(msg));
    } catch {
      // Ignore send error on closing channel
    }
  }, []);

  const syncHostControlCapability = useCallback(
    async (enabled: boolean) => {
      if (!supportsHostOsControl || !desktopBridge?.setRemoteControlEnabled) return;
      try {
        await desktopBridge.setRemoteControlEnabled(enabled);
      } catch {
        // Ignore bridge error
      }
      if (modeRef.current === 'hosting') {
        sendDataMessage({ t: 'cap', remoteControl: enabled });
      }
    },
    [supportsHostOsControl, desktopBridge, sendDataMessage]
  );

  const addRipple = useCallback((x: number, y: number, from: 'self' | 'remote', id?: string) => {
    const rippleId = id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setRipples((prev) => [...prev.slice(-10), { id: rippleId, x, y, from, createdAt: Date.now() }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== rippleId));
    }, 1100);
  }, []);

  const flushSessionLog = useCallback((fallbackOutcome?: DeskSessionLogEntry['outcome']) => {
    const meta = activeLogMetaRef.current;
    if (!meta || meta.logged) return;
    meta.logged = true;
    const durationSec = meta.connectedAt
      ? Math.max(1, Math.round((Date.now() - meta.connectedAt) / 1000))
      : 0;
    const outcome = meta.connectedAt
      ? 'connected'
      : fallbackOutcome || 'cancelled';
    setSessionLogs(
      appendDeskSessionLog({
        partnerDeskId: meta.partnerDeskId,
        direction: meta.direction,
        deviceType: meta.deviceType,
        shareMode: meta.shareMode,
        startedAt: meta.connectedAt || Date.now(),
        durationSec,
        outcome,
      })
    );
    activeLogMetaRef.current = null;
  }, []);

  const cleanupConnection = useCallback(
    async (notifyFirestore: boolean, noticeText = '') => {
      const prevMode = modeRef.current;
      const prevPhase = phaseRef.current;
      const keyToEnd = sessionKeyRef.current;

      flushSessionLog(prevPhase === 'ringing' ? 'cancelled' : undefined);

      if (notifyFirestore && prevPhase !== 'ringing') {
        sendDataMessage({ t: 'bye' });
      }
      if (supportsHostOsControl && desktopBridge?.setRemoteControlEnabled) {
        void desktopBridge.setRemoteControlEnabled(false);
      }
      if (desktopBridge?.setMiniWindowMode) {
        void desktopBridge.setMiniWindowMode(false);
      }
      if (typeof document !== 'undefined' && document.pictureInPictureElement) {
        void document.exitPictureInPicture().catch(() => undefined);
      }
      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }
      if (dcRef.current) {
        try {
          dcRef.current.close();
        } catch {
          // Ignore close error
        }
        dcRef.current = null;
      }
      if (pcRef.current) {
        try {
          pcRef.current.close();
        } catch {
          // Ignore close error
        }
        pcRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      stopAndroidMediaProjection();
      remoteStreamRef.current = null;
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      if (remotePointerTimerRef.current !== null) {
        window.clearTimeout(remotePointerTimerRef.current);
        remotePointerTimerRef.current = null;
      }
      if (screenshotTimerRef.current !== null) {
        window.clearInterval(screenshotTimerRef.current);
        screenshotTimerRef.current = null;
      }
      screenshotImageRef.current = null;
      screenshotCanvasRef.current = null;
      transferItemsRef.current.forEach((item) => {
        if (item.blobUrl) URL.revokeObjectURL(item.blobUrl);
      });
      incomingFilesRef.current.clear();

      sessionKeyRef.current = '';
      viewerTokenRef.current = '';
      acceptingIncomingCallRef.current = null;
      answeredOfferRef.current = '';
      appliedAnswerRef.current = '';
      isMouseDraggingRef.current = false;

      setMode('idle');
      setPhase('idle');
      setAcceptingCall(false);
      setIncomingCall(null);
      setDataChannelOpen(false);
      setHostCanBeControlled(false);
      setActiveTool('pointer');
      setTouchRightClickMode(false);
      setIsScreenshotMode(false);
      setRemotePointer(null);
      setSelfPointer(null);
      setRipples([]);
      setStrokes([]);
      setActiveStroke(null);
      setMicMuted(false);
      setAutoplayBlocked(false);
      setShowHostScreenPreview(false);
      setIsPipActive(false);
      setIsMiniWindow(false);
      setChatOpen(false);
      setDrawerTab('chat');
      setUnreadChat(0);
      setUnreadFiles(0);
      setTransferItems([]);
      setClipboardItems([]);
      setShowClipboardBox(false);
      if (noticeText) setStatusNotice(noticeText);

      if (notifyFirestore && keyToEnd) {
        if (prevMode === 'viewing' && prevPhase === 'ringing') {
          await viewerCancelRinging(keyToEnd);
        } else if (prevMode === 'hosting') {
          await resetHostSessionToStandby(keyToEnd, screenSupported ? 'screen' : 'camera');
        } else {
          await endDeskSession(keyToEnd);
        }
      }
    },
    [sendDataMessage, supportsHostOsControl, desktopBridge, flushSessionLog, screenSupported]
  );

  // Best-effort cleanup on unmount
  useEffect(() => {
    return () => {
      const keyToEnd = sessionKeyRef.current;
      const meta = activeLogMetaRef.current;
      if (meta && !meta.logged && meta.connectedAt) {
        meta.logged = true;
        appendDeskSessionLog({
          partnerDeskId: meta.partnerDeskId,
          direction: meta.direction,
          deviceType: meta.deviceType,
          shareMode: meta.shareMode,
          startedAt: meta.connectedAt,
          durationSec: Math.max(1, Math.round((Date.now() - meta.connectedAt) / 1000)),
          outcome: 'connected',
        });
      }
      transferItemsRef.current.forEach((item) => {
        if (item.blobUrl) URL.revokeObjectURL(item.blobUrl);
      });
      if (screenshotTimerRef.current !== null) {
        window.clearInterval(screenshotTimerRef.current);
      }
      if (window.alAminDesktop?.setRemoteControlEnabled) {
        void window.alAminDesktop.setRemoteControlEnabled(false);
      }
      if (window.alAminDesktop?.setMiniWindowMode) {
        void window.alAminDesktop.setMiniWindowMode(false);
      }
      if (typeof document !== 'undefined' && document.pictureInPictureElement) {
        void document.exitPictureInPicture().catch(() => undefined);
      }
      if (standbyUnsubRef.current) standbyUnsubRef.current();
      if (unsubRef.current) unsubRef.current();
      if (dcRef.current) dcRef.current.close();
      if (pcRef.current) pcRef.current.close();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (keyToEnd) {
        if (modeRef.current === 'viewing' && phaseRef.current === 'ringing') {
          void viewerCancelRinging(keyToEnd);
        } else {
          void endDeskSession(keyToEnd);
        }
      }
    };
  }, []);

  const handleIncomingData = useCallback(
    (raw: string) => {
      try {
        const msg = JSON.parse(raw) as DeskDataMessage;
        if (!msg || typeof msg !== 'object') return;
        switch (msg.t) {
          case 'cap':
            if (modeRef.current === 'viewing') {
              const enabled = Boolean(msg.remoteControl);
              setHostCanBeControlled(enabled);
              setActiveTool(enabled ? 'control' : 'pointer');
              if (enabled) {
                setStatusNotice(
                  'পার্টনারের উইন্ডোজ মাউস ও কিবোর্ড কন্ট্রোল চালু হয়েছে।'
                );
              }
            }
            break;
          case 'mouse':
          case 'key':
            if (
              modeRef.current === 'hosting' &&
              allowRemoteControlRef.current &&
              supportsHostOsControl &&
              desktopBridge?.sendRemoteInput
            ) {
              void desktopBridge.sendRemoteInput(msg);
            }
            break;
          case 'ptr':
            if (typeof msg.x === 'number' && typeof msg.y === 'number') {
              setRemotePointer({
                x: Math.max(0, Math.min(1, msg.x)),
                y: Math.max(0, Math.min(1, msg.y)),
              });
              if (remotePointerTimerRef.current !== null) {
                window.clearTimeout(remotePointerTimerRef.current);
              }
              remotePointerTimerRef.current = window.setTimeout(() => {
                setRemotePointer(null);
              }, 3500);
            }
            break;
          case 'clk':
            if (typeof msg.x === 'number' && typeof msg.y === 'number') {
              addRipple(msg.x, msg.y, 'remote', msg.id);
            }
            break;
          case 'drw':
            if (Array.isArray(msg.points) && msg.points.length > 1) {
              setStrokes((prev) => [
                ...prev.slice(-39),
                {
                  id: msg.strokeId || `${Date.now()}`,
                  color: typeof msg.color === 'string' ? msg.color : '#ef4444',
                  points: msg.points.slice(0, 180),
                },
              ]);
            }
            break;
          case 'clr':
            setStrokes([]);
            setActiveStroke(null);
            break;
          case 'msg':
            if (typeof msg.text === 'string' && msg.text.trim()) {
              setChatMessages((prev) => [
                ...prev.slice(-99),
                {
                  id: msg.id || `${Date.now()}`,
                  sender: msg.sender === 'host' ? 'host' : 'viewer',
                  text: msg.text.slice(0, 600),
                  ts: typeof msg.ts === 'number' ? msg.ts : Date.now(),
                },
              ]);
              if (!chatOpenRef.current || drawerTabRef.current !== 'chat') {
                setUnreadChat((n) => n + 1);
              }
            }
            break;
          case 'clip':
            if (typeof msg.text === 'string' && msg.text.length > 0) {
              const clipped = msg.text.slice(0, MAX_CLIPBOARD_CHARS);
              setClipboardItems((prev) => [
                {
                  id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  text: clipped,
                  sender: msg.sender === 'host' ? 'host' : 'viewer',
                  ts: typeof msg.ts === 'number' ? msg.ts : Date.now(),
                },
                ...prev.slice(0, 14),
              ]);
              setStatusNotice('পার্টনার নতুন ক্লিপবোর্ড টেক্সট পাঠিয়েছেন (ফাইল ও ক্লিপ ট্যাবে দেখুন)।');
              if (!chatOpenRef.current || drawerTabRef.current !== 'files') {
                setUnreadFiles((n) => n + 1);
              }
            }
            break;
          case 'f_meta':
            if (
              typeof msg.id === 'string' &&
              typeof msg.name === 'string' &&
              typeof msg.size === 'number' &&
              msg.size >= 0 &&
              msg.size <= MAX_FILE_TRANSFER_BYTES &&
              typeof msg.totalChunks === 'number' &&
              msg.totalChunks >= 1 &&
              msg.totalChunks <= Math.ceil(MAX_FILE_TRANSFER_BYTES / FILE_CHUNK_BYTES) + 2
            ) {
              const safeName = sanitizeTransferFileName(msg.name);
              incomingFilesRef.current.set(msg.id, {
                id: msg.id,
                name: safeName,
                size: msg.size,
                mime: typeof msg.mime === 'string' ? msg.mime.slice(0, 100) : 'application/octet-stream',
                totalChunks: msg.totalChunks,
                chunks: new Array(msg.totalChunks).fill(''),
                received: 0,
              });
              setTransferItems((prev) => [
                {
                  id: msg.id,
                  name: safeName,
                  size: msg.size,
                  mime: typeof msg.mime === 'string' ? msg.mime.slice(0, 100) : 'application/octet-stream',
                  direction: 'received',
                  progress: 0,
                  status: 'transferring',
                  ts: Date.now(),
                },
                ...prev.slice(0, 19),
              ]);
              if (!chatOpenRef.current || drawerTabRef.current !== 'files') {
                setUnreadFiles((n) => n + 1);
              }
            }
            break;
          case 'f_chunk': {
            const buf = incomingFilesRef.current.get(msg.id);
            if (!buf || typeof msg.idx !== 'number' || typeof msg.data !== 'string') break;
            if (msg.idx >= 0 && msg.idx < buf.totalChunks && !buf.chunks[msg.idx]) {
              buf.chunks[msg.idx] = msg.data;
              buf.received += 1;
              const pct = Math.min(99, Math.round((buf.received / buf.totalChunks) * 100));
              setTransferItems((prev) =>
                prev.map((it) => (it.id === msg.id ? { ...it, progress: pct } : it))
              );
            }
            break;
          }
          case 'f_done': {
            const buf = incomingFilesRef.current.get(msg.id);
            if (!buf) break;
            incomingFilesRef.current.delete(msg.id);
            try {
              const byteParts = buf.chunks
                .filter(Boolean)
                .map((b64) => base64ToUint8Array(b64));
              const totalLen = byteParts.reduce((sum, part) => sum + part.byteLength, 0);
              const merged = new Uint8Array(totalLen);
              let offset = 0;
              byteParts.forEach((part) => {
                merged.set(part, offset);
                offset += part.byteLength;
              });
              const blob = new Blob([merged], {
                type: buf.mime || 'application/octet-stream',
              });
              const blobUrl = URL.createObjectURL(blob);
              setTransferItems((prev) =>
                prev.map((it) =>
                  it.id === msg.id
                    ? { ...it, progress: 100, status: 'done', blobUrl }
                    : it
                )
              );
              setStatusNotice(`নতুন ফাইল পাওয়া গেছে: ${buf.name} (ফাইল ও ক্লিপ ট্যাব খুলুন)`);
            } catch {
              setTransferItems((prev) =>
                prev.map((it) =>
                  it.id === msg.id ? { ...it, status: 'error' } : it
                )
              );
            }
            break;
          }
          case 'f_cancel':
            incomingFilesRef.current.delete(msg.id);
            setTransferItems((prev) =>
              prev.map((it) => (it.id === msg.id ? { ...it, status: 'error' } : it))
            );
            break;
          case 'bye':
            void cleanupConnection(
              false,
              'পার্টনার সেশনটি বন্ধ করেছেন। আপনি চাইলে নতুন সেশন শুরু করতে পারেন।'
            );
            break;
          default:
            break;
        }
      } catch {
        // Ignore malformed payloads
      }
    },
    [addRipple, cleanupConnection, supportsHostOsControl, desktopBridge]
  );

  const wireDataChannel = useCallback(
    (dc: RTCDataChannel) => {
      dcRef.current = dc;
      dc.onopen = () => {
        setDataChannelOpen(true);
        if (modeRef.current === 'hosting') {
          const canControl = Boolean(supportsHostOsControl && allowRemoteControlRef.current);
          sendDataMessage({ t: 'cap', remoteControl: canControl });
          if (canControl) {
            void syncHostControlCapability(true);
          }
        }
      };
      dc.onclose = () => setDataChannelOpen(false);
      dc.onmessage = (event) => {
        if (typeof event.data === 'string') {
          handleIncomingData(event.data);
        }
      };
    },
    [handleIncomingData, supportsHostOsControl, sendDataMessage, syncHostControlCapability]
  );

  const drawImageToCanvas = (canvas: HTMLCanvasElement, img: HTMLImageElement) => {
    const maxEdge = 1280;
    const w = img.naturalWidth || 1280;
    const h = img.naturalHeight || 720;
    const scale = Math.min(1, maxEdge / Math.max(w, h));
    canvas.width = Math.max(320, Math.round(w * scale));
    canvas.height = Math.max(240, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  const handleScreenshotFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('অনুগ্রহ করে একটি সঠিক স্ক্রিনশট বা ছবি (JPG/PNG) নির্বাচন করুন।');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('ছবিটি লোড করা যায়নি।'));
        img.src = objectUrl;
      });
      URL.revokeObjectURL(objectUrl);

      // If already hosting in screenshot mode, redraw live without reconnecting!
      if (modeRef.current === 'hosting' && isScreenshotMode && screenshotCanvasRef.current) {
        screenshotImageRef.current = img;
        drawImageToCanvas(screenshotCanvasRef.current, img);
        setStatusNotice('নতুন স্ক্রিনশট লাইভ আপডেট হয়েছে।');
        return;
      }

      const canvas = document.createElement('canvas');
      if (typeof canvas.captureStream !== 'function') {
        setErrorMsg('এই ব্রাউজারে স্ক্রিনশট লাইভ স্ট্রিম সাপোর্ট নেই।');
        return;
      }
      drawImageToCanvas(canvas, img);
      screenshotCanvasRef.current = canvas;
      screenshotImageRef.current = img;
      const stream = canvas.captureStream(10);

      // Subtle periodic repaint so WebRTC keeps sending crisp frames across mobile networks
      if (screenshotTimerRef.current !== null) {
        window.clearInterval(screenshotTimerRef.current);
      }
      screenshotTimerRef.current = window.setInterval(() => {
        if (screenshotCanvasRef.current && screenshotImageRef.current) {
          const ctx = screenshotCanvasRef.current.getContext('2d');
          if (ctx) {
            ctx.drawImage(
              screenshotImageRef.current,
              0,
              0,
              screenshotCanvasRef.current.width,
              screenshotCanvasRef.current.height
            );
          }
        }
      }, 1000);

      const acceptedCall = acceptingIncomingCallRef.current || undefined;
      acceptingIncomingCallRef.current = null;
      setMobileShareModalOpen(false);
      setIsScreenshotMode(true);
      await startHosting('camera', stream, acceptedCall);
    } catch {
      URL.revokeObjectURL(objectUrl);
      setErrorMsg('স্ক্রিনশট লোড করা যায়নি। অন্য ছবি দিয়ে চেষ্টা করুন।');
    }
  };

  const handleSendFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dc = dcRef.current;
    if (!dc || dc.readyState !== 'open') {
      setStatusNotice('কানেক্ট হওয়ার পর ফাইল পাঠাতে পারবেন।');
      return;
    }
    if (file.size > MAX_FILE_TRANSFER_BYTES) {
      setStatusNotice('একবারে সর্বোচ্চ ১০ MB পর্যন্ত ফাইল পাঠানো যাবে।');
      return;
    }
    if (file.size === 0) {
      setStatusNotice('খালি ফাইল পাঠানো যাবে না।');
      return;
    }

    const transferId = `file_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const safeName = sanitizeTransferFileName(file.name);
    const totalChunks = Math.max(1, Math.ceil(file.size / FILE_CHUNK_BYTES));
    const mime = file.type || 'application/octet-stream';

    setTransferItems((prev) => [
      {
        id: transferId,
        name: safeName,
        size: file.size,
        mime,
        direction: 'sent',
        progress: 0,
        status: 'transferring',
        ts: Date.now(),
      },
      ...prev.slice(0, 19),
    ]);

    try {
      sendDataMessage({
        t: 'f_meta',
        id: transferId,
        name: safeName,
        size: file.size,
        mime,
        totalChunks,
        sender: modeRef.current === 'hosting' ? 'host' : 'viewer',
      });

      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);

      for (let idx = 0; idx < totalChunks; idx += 1) {
        if (!dcRef.current || dcRef.current.readyState !== 'open') {
          throw new Error('disconnected');
        }
        // Backpressure guard so large files never crash mobile DataChannel buffers
        while (dcRef.current && dcRef.current.bufferedAmount > 256 * 1024) {
          await new Promise((r) => window.setTimeout(r, 25));
        }
        const start = idx * FILE_CHUNK_BYTES;
        const chunk = bytes.subarray(start, Math.min(bytes.length, start + FILE_CHUNK_BYTES));
        sendDataMessage({
          t: 'f_chunk',
          id: transferId,
          idx,
          data: arrayBufferToBase64(chunk),
        });
        const pct = Math.min(99, Math.round(((idx + 1) / totalChunks) * 100));
        if (idx % 4 === 0 || idx === totalChunks - 1) {
          setTransferItems((prev) =>
            prev.map((it) => (it.id === transferId ? { ...it, progress: pct } : it))
          );
        }
      }

      sendDataMessage({ t: 'f_done', id: transferId });
      setTransferItems((prev) =>
        prev.map((it) =>
          it.id === transferId ? { ...it, progress: 100, status: 'done' } : it
        )
      );
      setStatusNotice(`ফাইল পাঠানো হয়েছে: ${safeName}`);
    } catch {
      sendDataMessage({ t: 'f_cancel', id: transferId });
      setTransferItems((prev) =>
        prev.map((it) =>
          it.id === transferId ? { ...it, status: 'error' } : it
        )
      );
      setStatusNotice('ফাইল পাঠানো যায়নি। সংযোগ চালু রেখে আবার চেষ্টা করুন।');
    }
  };

  const pushClipboardText = (rawText: string) => {
    const text = rawText.slice(0, MAX_CLIPBOARD_CHARS);
    if (!text) return;
    if (!dcRef.current || dcRef.current.readyState !== 'open') {
      setStatusNotice('কানেক্ট হওয়ার পর ক্লিপবোর্ড পাঠাতে পারবেন।');
      return;
    }
    const sender = modeRef.current === 'hosting' ? 'host' : 'viewer';
    sendDataMessage({ t: 'clip', text, sender, ts: Date.now() });
    setClipboardItems((prev) => [
      {
        id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text,
        sender,
        ts: Date.now(),
      },
      ...prev.slice(0, 14),
    ]);
    setClipboardDraft('');
    setShowClipboardBox(false);
    setStatusNotice('ক্লিপবোর্ড টেক্সট পার্টনারকে পাঠানো হয়েছে।');
  };

  const handleSendLocalClipboard = async () => {
    try {
      if (desktopBridge?.readClipboard) {
        const res = await desktopBridge.readClipboard();
        if (res?.ok && res.text) {
          pushClipboardText(res.text);
          return;
        }
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          pushClipboardText(text);
          return;
        }
      }
    } catch {
      // Permission blocked or unsupported — open manual paste box below
    }
    setShowClipboardBox(true);
    setStatusNotice('ব্রাউজার সরাসরি ক্লিপবোর্ড পড়তে দেয়নি—নিচের ঘরে পেস্ট করে পাঠান।');
  };

  const handleCopySyncedClip = async (item: ClipboardSyncItem) => {
    let ok = false;
    if (desktopBridge?.writeClipboard) {
      ok = await desktopBridge.writeClipboard(item.text);
    }
    if (!ok) {
      ok = await copyText(item.text);
    }
    if (ok) {
      setCopiedClipId(item.id);
      window.setTimeout(() => setCopiedClipId(''), 1800);
    }
  };

  const startHosting = async (
    targetShareMode: DeskShareMode,
    prebuiltStream?: MediaStream,
    acceptedCall?: IncomingCallRequest
  ) => {
    setErrorMsg('');
    setStatusNotice('');
    setChatMessages([]);
    setStrokes([]);
    setShareMode(targetShareMode);
    if (!prebuiltStream) {
      setIsScreenshotMode(false);
    }

    if (!prebuiltStream && targetShareMode === 'screen' && !screenSupported) {
      setMobileShareModalOpen(true);
      return;
    }
    if (!prebuiltStream && targetShareMode === 'camera' && !cameraSupported) {
      setErrorMsg('এই ডিভাইসে ক্যামেরা অ্যাক্সেস সাপোর্ট করে না।');
      return;
    }

    setPhase('starting');
    let stream: MediaStream | null = prebuiltStream || null;
    try {
      if (!stream) {
        if (targetShareMode === 'screen') {
          const androidCaptureBridge = getAndroidScreenCaptureBridge();
          if (androidCaptureBridge) {
            stream = await acquireAndroidMediaProjectionStream(androidCaptureBridge);
          } else {
            try {
              stream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                  width: { ideal: 1920, max: 1920 },
                  height: { ideal: 1080, max: 1080 },
                  frameRate: { ideal: 30, max: 30 },
                },
                audio: false,
              });
            } catch (screenErr) {
              const name = screenErr instanceof Error ? screenErr.name : '';
              if (name === 'OverconstrainedError' || name === 'TypeError' || name === 'NotReadableError') {
                // Retry with minimal universal constraint for broader browser compatibility
                stream = await navigator.mediaDevices.getDisplayMedia({
                  video: true,
                  audio: false,
                });
              } else {
                throw screenErr;
              }
            }
          }
        } else {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: cameraFacing },
              width: { ideal: 1280, max: 1920 },
              height: { ideal: 720, max: 1080 },
            },
            audio: false,
          });
        }
      }

      if (shareMic && cameraSupported) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
            },
            video: false,
          });
          micStream.getAudioTracks().forEach((track) => stream?.addTrack(track));
        } catch {
          setStatusNotice(
            'মাইক্রোফোন অনুমতি পাওয়া যায়নি—শুধু স্ক্রিন/ক্যামেরা শেয়ার চালু হয়েছে।'
          );
        }
      }

      localStreamRef.current = stream;

      const primaryVideoTrack = stream.getVideoTracks()[0];
      if (primaryVideoTrack) {
        primaryVideoTrack.onended = () => {
          void cleanupConnection(true, 'স্ক্রিন শেয়ার বন্ধ করা হয়েছে।');
        };
      }

      let sessionKeyToUse = '';
      if (acceptedCall) {
        // Stop standby listener cleanly before claiming session as active host
        if (standbyUnsubRef.current) {
          standbyUnsubRef.current();
          standbyUnsubRef.current = null;
        }
        await hostAcceptIncomingCall(acceptedCall.sessionKey, targetShareMode);
        sessionKeyToUse = acceptedCall.sessionKey;
        activeLogMetaRef.current = {
          partnerDeskId: myDeskId,
          direction: 'incoming',
          deviceType: acceptedCall.viewerDeviceType,
          shareMode: prebuiltStream ? 'screenshot' : targetShareMode,
          connectedAt: null,
          logged: false,
        };
      } else {
        let activePin = myPin;
        let sessionResult: { sessionKey: string; hostToken: string } | null = null;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            sessionResult = await openHostDeskSession({
              deskId: myDeskId,
              pin: activePin,
              hostToken: hostTokenRef.current,
              shareMode: targetShareMode,
              hostDeviceType: deviceType,
              initialStatus: 'waiting',
            });
            break;
          } catch (err) {
            if (err instanceof Error && err.message === 'PIN_COLLISION') {
              activePin = generateDeskPin();
              setMyPin(activePin);
              continue;
            }
            throw err;
          }
        }

        if (!sessionResult) {
          throw new Error('নতুন সেশন তৈরি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
        }
        sessionKeyToUse = sessionResult.sessionKey;
        activeLogMetaRef.current = {
          partnerDeskId: myDeskId,
          direction: 'incoming',
          deviceType: 'desktop',
          shareMode: prebuiltStream ? 'screenshot' : targetShareMode,
          connectedAt: null,
          logged: false,
        };
      }

      sessionKeyRef.current = sessionKeyToUse;
      setIncomingCall(null);
      setAcceptingCall(false);
      setMode('hosting');
      setPhase(acceptedCall ? 'connecting' : 'waiting');
      attachStreamToVideo(stream, true);

      if (supportsHostOsControl && allowRemoteControlRef.current) {
        void syncHostControlCapability(true);
      }

      unsubRef.current = subscribeDeskSession(
        sessionKeyToUse,
        async (session) => {
          if (!session) return;
          if (session.status === 'ended' && modeRef.current === 'hosting') {
            void cleanupConnection(false, 'পার্টনার সেশনটি শেষ করেছেন।');
            return;
          }
          if (
            session.status === 'connecting' &&
            session.offerSdp &&
            session.offerSdp !== answeredOfferRef.current &&
            localStreamRef.current
          ) {
            answeredOfferRef.current = session.offerSdp;
            if (activeLogMetaRef.current && session.viewerDeviceType) {
              activeLogMetaRef.current.deviceType =
                session.viewerDeviceType === 'mobile' ? 'mobile' : 'desktop';
            }
            setPhase('connecting');
            try {
              const pc = new RTCPeerConnection({ iceServers: RTC_ICE_SERVERS });
              pcRef.current = pc;

              localStreamRef.current.getTracks().forEach((track) => {
                if (localStreamRef.current) {
                  pc.addTrack(track, localStreamRef.current);
                }
              });

              pc.ondatachannel = (event) => {
                wireDataChannel(event.channel);
              };

              pc.ontrack = (event) => {
                const remoteTrack = event.track;
                if (remoteTrack.kind === 'audio') {
                  const audioEl = new Audio();
                  audioEl.srcObject = new MediaStream([remoteTrack]);
                  audioEl.autoplay = true;
                  audioEl.play().catch(() => undefined);
                }
              };

              pc.onconnectionstatechange = () => {
                if (pc.connectionState === 'connected') {
                  setPhase('connected');
                  if (activeLogMetaRef.current && !activeLogMetaRef.current.connectedAt) {
                    activeLogMetaRef.current.connectedAt = Date.now();
                  }
                } else if (
                  pc.connectionState === 'disconnected' ||
                  pc.connectionState === 'failed' ||
                  pc.connectionState === 'closed'
                ) {
                  if (modeRef.current === 'hosting') {
                    setErrorMsg('পার্টনারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে।');
                    void cleanupConnection(true);
                  }
                }
              };

              await pc.setRemoteDescription({ type: 'offer', sdp: session.offerSdp });
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              await waitForIceGathering(pc, 2800);

              const finalAnswerSdp = compactSdpIfNeeded(
                pc.localDescription?.sdp || answer.sdp || ''
              );
              await hostSubmitAnswerSdp(sessionKeyToUse, finalAnswerSdp);
              setPhase('connected');
              if (activeLogMetaRef.current && !activeLogMetaRef.current.connectedAt) {
                activeLogMetaRef.current.connectedAt = Date.now();
              }
            } catch (err) {
              setErrorMsg(
                err instanceof Error
                  ? `কানেক্ট করা যায়নি: ${err.message}`
                  : 'পার্টনারের সাথে সংযোগ তৈরি করা যায়নি।'
              );
              await cleanupConnection(true);
            }
          }
        },
        () => {
          setErrorMsg('রিয়েল-টাইম সিগন্যালিং সংযোগে সমস্যা হয়েছে।');
        }
      );
    } catch (err) {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (screenshotTimerRef.current !== null) {
        window.clearInterval(screenshotTimerRef.current);
        screenshotTimerRef.current = null;
      }
      screenshotCanvasRef.current = null;
      screenshotImageRef.current = null;
      setIsScreenshotMode(false);
      localStreamRef.current = null;
      setPhase('idle');
      setMode('idle');
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'AbortError') {
        if (targetShareMode === 'screen' && deviceType === 'mobile') {
          setMobileShareModalOpen(true);
        } else {
          setErrorMsg('আপনি স্ক্রিন বা ক্যামেরা শেয়ারের অনুমতি দেননি।');
        }
      } else if (errName === 'NotSupportedError' && targetShareMode === 'screen') {
        setMobileShareModalOpen(true);
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'স্ক্রিন শেয়ার চালু করা যায়নি। আবার চেষ্টা করুন।'
        );
      }
    }
  };

  const handleAcceptIncomingCall = async () => {
    if (!incomingCall || acceptingCall) return;
    setAcceptingCall(true);
    setErrorMsg('');

    if (acceptShareMode === 'screenshot') {
      acceptingIncomingCallRef.current = incomingCall;
      setAcceptingCall(false);
      screenshotInputRef.current?.click();
      return;
    }

    const chosenMode: DeskShareMode =
      acceptShareMode === 'screen' && !screenSupported ? 'camera' : acceptShareMode;
    try {
      await startHosting(chosenMode, undefined, incomingCall);
    } finally {
      setAcceptingCall(false);
    }
  };

  const handleDeclineIncomingCall = async () => {
    if (!incomingCall) return;
    const req = incomingCall;
    setIncomingCall(null);
    lastRungTokenRef.current = '';
    setSessionLogs(
      appendDeskSessionLog({
        partnerDeskId: myDeskId,
        direction: 'incoming',
        deviceType: req.viewerDeviceType,
        shareMode: 'screen',
        startedAt: Date.now(),
        durationSec: 0,
        outcome: 'declined',
      })
    );
    await resetHostSessionToStandby(req.sessionKey, screenSupported ? 'screen' : 'camera');
    setStatusNotice('ইনকামিং রিকোয়েস্টটি প্রত্যাখ্যান করা হয়েছে।');
  };

  const startViewerWebRtcOffer = async (
    sessionKey: string,
    viewerToken: string,
    cleanId: string,
    hostDeviceType: DeskDeviceType = 'desktop',
    hostShareMode: DeskShareMode = 'screen'
  ) => {
    if (unsubRef.current) {
      unsubRef.current();
      unsubRef.current = null;
    }
    setPhase('connecting');
    activeLogMetaRef.current = {
      partnerDeskId: cleanId,
      direction: 'outgoing',
      deviceType: hostDeviceType,
      shareMode: hostShareMode,
      connectedAt: null,
      logged: false,
    };

    const pc = new RTCPeerConnection({ iceServers: RTC_ICE_SERVERS });
    pcRef.current = pc;

    const dc = pc.createDataChannel('desk-control', { ordered: true });
    wireDataChannel(dc);

    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        event.streams[0].getTracks().forEach((t) => {
          if (!remoteStream.getTracks().some((ex) => ex.id === t.id)) {
            remoteStream.addTrack(t);
          }
        });
      } else {
        remoteStream.addTrack(event.track);
      }
      attachStreamToVideo(remoteStream, remoteAudioMuted);
    };

    pc.addTransceiver('video', { direction: 'recvonly' });

    if (shareMic && cameraSupported) {
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
          },
          video: false,
        });
        localStreamRef.current = micStream;
        micStream.getAudioTracks().forEach((track) => pc.addTrack(track, micStream));
      } catch {
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setPhase('connected');
        setRecentDesks(saveRecentDesk(cleanId));
        if (activeLogMetaRef.current && !activeLogMetaRef.current.connectedAt) {
          activeLogMetaRef.current.connectedAt = Date.now();
        }
      } else if (
        pc.connectionState === 'disconnected' ||
        pc.connectionState === 'failed' ||
        pc.connectionState === 'closed'
      ) {
        if (modeRef.current === 'viewing') {
          setErrorMsg('পার্টনারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে।');
          void cleanupConnection(false);
        }
      }
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitForIceGathering(pc, 2800);

    const finalOfferSdp = compactSdpIfNeeded(
      pc.localDescription?.sdp || offer.sdp || ''
    );

    await viewerSubmitOfferSdp({
      sessionKey,
      viewerToken,
      viewerDeviceType: deviceType,
      offerSdp: finalOfferSdp,
    });

    unsubRef.current = subscribeDeskSession(
      sessionKey,
      async (session) => {
        if (!session) return;
        if (
          (session.status === 'ended' || session.status === 'standby') &&
          modeRef.current === 'viewing' &&
          appliedAnswerRef.current
        ) {
          void cleanupConnection(false, 'পার্টনার সেশনটি শেষ করেছেন।');
          return;
        }
        if (
          session.answerSdp &&
          session.answerSdp !== appliedAnswerRef.current &&
          pcRef.current
        ) {
          appliedAnswerRef.current = session.answerSdp;
          try {
            await pcRef.current.setRemoteDescription({
              type: 'answer',
              sdp: session.answerSdp,
            });
            setRecentDesks(saveRecentDesk(cleanId));
            setPhase('connected');
            if (activeLogMetaRef.current && !activeLogMetaRef.current.connectedAt) {
              activeLogMetaRef.current.connectedAt = Date.now();
            }
          } catch (err) {
            setErrorMsg(
              err instanceof Error
                ? `সিগন্যাল গ্রহণ করা যায়নি: ${err.message}`
                : 'পার্টনারের সিগন্যাল গ্রহণ করা যায়নি।'
            );
            await cleanupConnection(false);
          }
        }
      },
      () => {
        setErrorMsg('সিগন্যালিং সংযোগে সমস্যা হয়েছে।');
      }
    );
  };

  const handleConnectToPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusNotice('');
    setChatMessages([]);
    setTransferItems([]);
    setClipboardItems([]);
    setStrokes([]);

    const cleanId = sanitizeDeskId(partnerIdInput);
    const cleanPin = partnerPinInput.trim().replace(/\s+/g, '');
    if (cleanId.length !== 9) {
      setErrorMsg('পার্টনারের সঠিক ৯ সংখ্যার আইডি লিখুন।');
      return;
    }
    if (cleanPin.length < 4) {
      setErrorMsg('পার্টনারের পিন / পাসওয়ার্ড দিন (কমপক্ষে ৪ অক্ষর)।');
      return;
    }

    setMode('viewing');
    setPhase('connecting');

    try {
      const { sessionKey, session } = await fetchWaitingDeskSession(cleanId, cleanPin);
      sessionKeyRef.current = sessionKey;
      const myViewerToken = generateSessionToken();
      viewerTokenRef.current = myViewerToken;

      if (session.status === 'standby') {
        // Ring the host PC first — host clicks Accept & screen shares automatically!
        await viewerRingStandbyHost({
          sessionKey,
          viewerToken: myViewerToken,
          viewerDeviceType: deviceType,
        });
        setPhase('ringing');
        activeLogMetaRef.current = {
          partnerDeskId: cleanId,
          direction: 'outgoing',
          deviceType: session.hostDeviceType === 'mobile' ? 'mobile' : 'desktop',
          shareMode: session.shareMode || 'screen',
          connectedAt: null,
          logged: false,
        };

        let offerStarted = false;
        unsubRef.current = subscribeDeskSession(
          sessionKey,
          async (nextSession) => {
            if (!nextSession || modeRef.current !== 'viewing') return;
            if (
              !offerStarted &&
              nextSession.status === 'waiting' &&
              nextSession.viewerToken === myViewerToken
            ) {
              offerStarted = true;
              try {
                await startViewerWebRtcOffer(
                  sessionKey,
                  myViewerToken,
                  cleanId,
                  nextSession.hostDeviceType,
                  nextSession.shareMode
                );
              } catch (offerErr) {
                await cleanupConnection(false);
                setErrorMsg(
                  offerErr instanceof Error
                    ? offerErr.message
                    : 'কানেক্ট করা যায়নি। আবার চেষ্টা করুন।'
                );
              }
            } else if (
              !offerStarted &&
              nextSession.status === 'standby' &&
              nextSession.viewerToken === ''
            ) {
              flushSessionLog('declined');
              await cleanupConnection(
                false,
                'পার্টনার আপনার রিকোয়েস্টটি প্রত্যাখ্যান করেছেন।'
              );
            } else if (!offerStarted && nextSession.status === 'ended') {
              flushSessionLog('missed');
              await cleanupConnection(false, 'পার্টনার অফলাইনে চলে গেছেন।');
            }
          },
          () => {
            setErrorMsg('সিগন্যালিং সংযোগে সমস্যা হয়েছে।');
          }
        );
        return;
      }

      // Direct connect when host manually pre-started screen/camera share
      await startViewerWebRtcOffer(
        sessionKey,
        myViewerToken,
        cleanId,
        session.hostDeviceType,
        session.shareMode
      );
    } catch (err) {
      await cleanupConnection(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'কানেক্ট করা যায়নি। আইডি ও পিন আবার যাচাই করুন।'
      );
    }
  };

  const handleToggleHostRemoteControl = async () => {
    const next = !allowRemoteControl;
    setAllowRemoteControl(next);
    await syncHostControlCapability(next);
  };

  const handleToggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const nextMuted = !micMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setMicMuted(nextMuted);
  };

  const handleToggleRemoteAudio = () => {
    const next = !remoteAudioMuted;
    setRemoteAudioMuted(next);
    if (videoRef.current && mode === 'viewing') {
      videoRef.current.muted = next;
      if (!next) {
        videoRef.current.play().catch(() => setAutoplayBlocked(true));
      }
    }
  };

  const handleSwitchCamera = async () => {
    if (mode !== 'hosting' || shareMode !== 'camera' || !pcRef.current || !localStreamRef.current) {
      return;
    }
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: nextFacing },
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
        },
        audio: false,
      });
      const newVideoTrack = nextStream.getVideoTracks()[0];
      const sender = pcRef.current
        .getSenders()
        .find((s) => s.track && s.track.kind === 'video');
      if (sender && newVideoTrack) {
        await sender.replaceTrack(newVideoTrack);
      }
      localStreamRef.current.getVideoTracks().forEach((t) => {
        localStreamRef.current?.removeTrack(t);
        t.stop();
      });
      localStreamRef.current.addTrack(newVideoTrack);
      setCameraFacing(nextFacing);
      attachStreamToVideo(localStreamRef.current, true);
    } catch {
      setStatusNotice('ক্যামেরা পরিবর্তন করা যায়নি।');
    }
  };

  const handleToggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen();
    }
  };

  const handleTogglePip = async () => {
    const video = videoRef.current;
    if (!video || !supportsPip) {
      setStatusNotice('এই ব্রাউজারে Picture-in-Picture (PiP) সাপোর্ট নেই।');
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        return;
      }
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }
      if (video.readyState < 1) {
        setStatusNotice('ভিডিও লোড হওয়ার পর PiP চালু করুন।');
        return;
      }
      await video.requestPictureInPicture();
    } catch {
      setStatusNotice(
        'PiP চালু করা যায়নি। পার্টনারের স্ক্রিন/ভিডিও চালু থাকা অবস্থায় আবার চেষ্টা করুন।'
      );
    }
  };

  const handleToggleMiniWindow = async () => {
    if (!supportsMiniWindow || !desktopBridge?.setMiniWindowMode) return;
    const next = !isMiniWindow;
    try {
      const res = await desktopBridge.setMiniWindowMode(next);
      if (res?.ok) {
        setIsMiniWindow(Boolean(res.enabled));
      }
    } catch {
      setStatusNotice('ছোট উইন্ডো মোড পরিবর্তন করা যায়নি।');
    }
  };

  // Accurate coordinate mapper accounting for object-contain black letterbox bars
  const getNormalizedPoint = (clientX: number, clientY: number) => {
    const el = overlayRef.current;
    const video = videoRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    if (video && videoFit === 'contain' && video.videoWidth > 0 && video.videoHeight > 0) {
      const videoAspect = video.videoWidth / video.videoHeight;
      const boxAspect = rect.width / rect.height;
      let renderW = rect.width;
      let renderH = rect.height;
      let offsetX = 0;
      let offsetY = 0;
      if (videoAspect > boxAspect) {
        renderH = rect.width / videoAspect;
        offsetY = (rect.height - renderH) / 2;
      } else {
        renderW = rect.height * videoAspect;
        offsetX = (rect.width - renderW) / 2;
      }
      const x = (clientX - rect.left - offsetX) / renderW;
      const y = (clientY - rect.top - offsetY) / renderH;
      if (x < 0 || x > 1 || y < 0 || y > 1) return null;
      return { x, y };
    }

    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    return { x, y };
  };

  const isRealControlActive =
    mode === 'viewing' && hostCanBeControlled && activeTool === 'control' && dataChannelOpen;

  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dataChannelOpen) return;
    overlayRef.current?.focus();
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (isRealControlActive) {
      e.preventDefault();
      const btn: DeskMouseButton =
        e.pointerType === 'touch' && touchRightClickMode
          ? 'right'
          : mouseButtonFromNumber(e.button);

      if (e.pointerType === 'touch') {
        sendDataMessage({ t: 'mouse', action: 'click', button: btn, x: pt.x, y: pt.y });
        addRipple(pt.x, pt.y, 'self');
        if (touchRightClickMode) setTouchRightClickMode(false);
        return;
      }

      isMouseDraggingRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      sendDataMessage({ t: 'mouse', action: 'down', button: btn, x: pt.x, y: pt.y });
      return;
    }

    if (activeTool === 'click') {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      addRipple(pt.x, pt.y, 'self', id);
      sendDataMessage({ t: 'clk', x: pt.x, y: pt.y, id });
      return;
    }

    if (activeTool === 'draw') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setActiveStroke({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        color: drawColor,
        points: [pt],
      });
      return;
    }

    setSelfPointer(pt);
    sendDataMessage({ t: 'ptr', x: pt.x, y: pt.y });
    if (e.pointerType === 'touch') {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      addRipple(pt.x, pt.y, 'self', id);
      sendDataMessage({ t: 'clk', x: pt.x, y: pt.y, id });
    }
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dataChannelOpen) return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (isRealControlActive) {
      const now = performance.now();
      if (now - lastPointerSentRef.current > 22) {
        lastPointerSentRef.current = now;
        sendDataMessage({ t: 'mouse', action: 'move', x: pt.x, y: pt.y });
      }
      return;
    }

    if (activeTool === 'draw' && activeStroke) {
      setActiveStroke((prev) =>
        prev
          ? {
              ...prev,
              points:
                prev.points.length < 180 ? [...prev.points, pt] : prev.points,
            }
          : null
      );
      return;
    }

    setSelfPointer(pt);
    const now = performance.now();
    if (now - lastPointerSentRef.current > 36) {
      lastPointerSentRef.current = now;
      sendDataMessage({ t: 'ptr', x: pt.x, y: pt.y });
    }
  };

  const handleOverlayPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isRealControlActive && isMouseDraggingRef.current) {
      isMouseDraggingRef.current = false;
      const pt = getNormalizedPoint(e.clientX, e.clientY);
      if (pt) {
        const btn = mouseButtonFromNumber(e.button);
        sendDataMessage({ t: 'mouse', action: 'up', button: btn, x: pt.x, y: pt.y });
      }
      return;
    }

    if (activeTool === 'draw' && activeStroke && activeStroke.points.length > 1) {
      setStrokes((prev) => [...prev.slice(-39), activeStroke]);
      sendDataMessage({
        t: 'drw',
        strokeId: activeStroke.id,
        color: activeStroke.color,
        points: activeStroke.points,
      });
    }
    setActiveStroke(null);
  };

  const handleOverlayDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isRealControlActive) return;
    e.preventDefault();
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;
    sendDataMessage({ t: 'mouse', action: 'dblclick', x: pt.x, y: pt.y });
  };

  const handleOverlayContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isRealControlActive) {
      e.preventDefault();
    }
  };

  const handleOverlayWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isRealControlActive) return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;
    sendDataMessage({
      t: 'mouse',
      action: 'wheel',
      x: pt.x,
      y: pt.y,
      dy: e.deltaY,
    });
  };

  const handleOverlayKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isRealControlActive) return;
    if (e.key === 'Control' || e.key === 'Alt' || e.key === 'Shift' || e.key === 'Meta') {
      return;
    }
    e.preventDefault();
    sendDataMessage({
      t: 'key',
      key: e.key,
      ctrl: e.ctrlKey || e.metaKey,
      alt: e.altKey,
      shift: e.shiftKey,
    });
  };

  const handleClearDrawings = () => {
    setStrokes([]);
    setActiveStroke(null);
    sendDataMessage({ t: 'clr' });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean || !dataChannelOpen) return;
    const msg: DeskChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: mode === 'hosting' ? 'host' : 'viewer',
      text: clean.slice(0, 600),
      ts: Date.now(),
    };
    setChatMessages((prev) => [...prev.slice(-99), msg]);
    sendDataMessage({ t: 'msg', ...msg });
    setChatInput('');
  };

  const handleCopyId = async () => {
    const ok = await copyText(myDeskId);
    if (ok) {
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    }
  };

  const handleCopyPin = async () => {
    const ok = await copyText(myPin);
    if (ok) {
      setCopiedPin(true);
      window.setTimeout(() => setCopiedPin(false), 1800);
    }
  };

  const [resolvedApkUrl, setResolvedApkUrl] = useState('');
  const [resolvedApkFileName, setResolvedApkFileName] = useState(
    'Al-Amin-Hardware-Academy-v5.0.8.apk'
  );
  const [resolvedExeUrl, setResolvedExeUrl] = useState('');
  const [resolvedExeFileName, setResolvedExeFileName] = useState(
    'Al-Amin-Hardware-Academy-Setup.exe'
  );

  useEffect(() => {
    let cancelled = false;
    if (isManagedGitHubReleaseUrl(apkDownloadUrl)) {
      void fetchLatestAppRelease('android').then((release) => {
        if (!cancelled && release?.downloadUrl) {
          setResolvedApkUrl(release.downloadUrl);
          setResolvedApkFileName(release.fileName);
        }
      });
    } else {
      setResolvedApkUrl('');
      setResolvedApkFileName('Al-Amin-Hardware-Academy.apk');
    }
    if (isManagedGitHubReleaseUrl(exeDownloadUrl)) {
      void fetchLatestAppRelease('windows').then((release) => {
        if (!cancelled && release?.downloadUrl) {
          setResolvedExeUrl(release.downloadUrl);
          setResolvedExeFileName(release.fileName);
        }
      });
    } else {
      setResolvedExeUrl('');
      setResolvedExeFileName('Al-Amin-Hardware-Academy-Setup.exe');
    }
    return () => {
      cancelled = true;
    };
  }, [apkDownloadUrl, exeDownloadUrl]);

  const effectiveApkDownloadUrl = (resolvedApkUrl || apkDownloadUrl).trim();
  const effectiveExeDownloadUrl = (resolvedExeUrl || exeDownloadUrl).trim();

  const hasLocalMic = Boolean(localStreamRef.current?.getAudioTracks().length);
  const hasOwnExeDownload = Boolean(
    effectiveExeDownloadUrl && /^https?:\/\//i.test(effectiveExeDownloadUrl)
  );

  // Active Live Session View
  if (mode !== 'idle') {
    return (
      <section className="max-w-[1600px] w-full mx-auto px-2 sm:px-4 lg:px-8 py-3 sm:py-5 space-y-3">
        <div
          ref={stageRef}
          className={`bg-[#0B1220] text-white rounded-xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col ${
            isFullscreen ? 'h-screen rounded-none border-0' : 'min-h-[76vh] lg:min-h-[78vh]'
          }`}
        >
          {/* Studio Top Control Toolbar */}
          <div className="bg-[#0F172A] border-b border-slate-800 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  phase === 'connected'
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-amber-400 animate-pulse'
                }`}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-bold tracking-tight truncate">
                    {mode === 'hosting'
                      ? isScreenshotMode
                        ? 'স্ক্রিনশট লাইভ শেয়ার চলছে'
                        : shareMode === 'camera'
                          ? 'ক্যামেরা শেয়ার চলছে'
                          : 'স্ক্রিন শেয়ার চলছে'
                      : hostCanBeControlled
                        ? 'ফুল মাউস ও কিবোর্ড কন্ট্রোল'
                        : 'রিমোট ভিউ সেশন'}
                  </span>
                  <span className="hidden sm:inline font-mono text-[11px] font-semibold text-blue-200 bg-blue-950/80 border border-blue-800/70 px-2 py-0.5 rounded tabular-nums">
                    ID: {formatDeskId(mode === 'hosting' ? myDeskId : partnerIdInput)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  {phase === 'waiting' && `পার্টনারের অপেক্ষায় • পিন: ${myPin}`}
                  {phase === 'connecting' && 'সংযোগ স্থাপন করা হচ্ছে...'}
                  {phase === 'connected' && `লাইভ সংযুক্ত • ${formatDuration(elapsedSeconds)}`}
                </p>
              </div>
            </div>

            {/* Tools & Controls */}
            <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
              {/* Host One-Click Kill Switch for Windows OS Control */}
              {mode === 'hosting' && supportsHostOsControl && (
                <button
                  type="button"
                  onClick={() => void handleToggleHostRemoteControl()}
                  className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    allowRemoteControl
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  {allowRemoteControl ? (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  ) : (
                    <ShieldOff className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {allowRemoteControl ? 'মাউস কন্ট্রোল চালু' : 'মাউস কন্ট্রোল বন্ধ'}
                  </span>
                </button>
              )}

              {/* Viewer Tool Switcher */}
              <div className="flex items-center gap-0.5 bg-slate-900 border border-slate-700/80 rounded-lg p-0.5">
                {mode === 'viewing' && hostCanBeControlled && (
                  <button
                    type="button"
                    onClick={() => setActiveTool('control')}
                    title="উইন্ডোজ মাউস ও কিবোর্ড কন্ট্রোল"
                    className={`min-h-[34px] px-2.5 rounded-md text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      activeTool === 'control'
                        ? 'bg-emerald-600 text-white'
                        : 'text-emerald-300 hover:bg-slate-800'
                    }`}
                  >
                    <MousePointer className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline">মাউস কন্ট্রোল</span>
                  </button>
                )}

                {(
                  [
                    { id: 'pointer', icon: MousePointer2, title: 'পয়েন্টার' },
                    { id: 'click', icon: Sparkles, title: 'ক্লিক মার্ক' },
                    { id: 'draw', icon: PenLine, title: 'আঁকা' },
                  ] as const
                ).map((tool) => {
                  const Icon = tool.icon;
                  const active = activeTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveTool(tool.id)}
                      title={tool.title}
                      aria-label={tool.title}
                      className={`min-h-[34px] px-2 sm:px-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden lg:inline">{tool.title}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleClearDrawings}
                  title="দাগ মুছুন"
                  aria-label="দাগ মুছুন"
                  className="min-h-[34px] px-2 rounded-md text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Mobile Right-Click Helper when controlling Windows from Phone */}
              {isRealControlActive && deviceType === 'mobile' && (
                <button
                  type="button"
                  onClick={() => setTouchRightClickMode((v) => !v)}
                  className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    touchRightClickMode
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'bg-slate-900 border-slate-700 text-slate-200'
                  }`}
                >
                  ডান ক্লিক
                </button>
              )}

              {activeTool === 'draw' && (
                <div className="flex items-center gap-1 px-1.5 py-1 bg-slate-900 border border-slate-700/80 rounded-lg">
                  {DRAW_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDrawColor(c)}
                      aria-label={`রঙ ${c}`}
                      className={`w-5 h-5 rounded-full cursor-pointer border-2 ${
                        drawColor === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              )}

              {hasLocalMic && (
                <button
                  type="button"
                  onClick={handleToggleMic}
                  title={micMuted ? 'মাইক চালু করুন' : 'মাইক মিউট করুন'}
                  className={`min-h-[34px] min-w-[34px] px-2 rounded-lg border text-xs font-semibold inline-flex items-center justify-center cursor-pointer transition-colors ${
                    micMuted
                      ? 'bg-amber-600/20 border-amber-500/60 text-amber-300'
                      : 'bg-slate-900 border-slate-700 text-emerald-300 hover:bg-slate-800'
                  }`}
                >
                  {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              )}

              {mode === 'viewing' && (
                <button
                  type="button"
                  onClick={handleToggleRemoteAudio}
                  title={remoteAudioMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
                  className="min-h-[34px] min-w-[34px] px-2 rounded-lg border bg-slate-900 border-slate-700 text-blue-300 hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
                >
                  {remoteAudioMuted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                </button>
              )}

              {mode === 'hosting' && shareMode === 'camera' && !isScreenshotMode && (
                <button
                  type="button"
                  onClick={() => void handleSwitchCamera()}
                  title="ক্যামেরা ঘোরান"
                  className="min-h-[34px] min-w-[34px] px-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
                >
                  <SwitchCamera className="w-3.5 h-3.5" />
                </button>
              )}

              {mode === 'hosting' && isScreenshotMode && (
                <button
                  type="button"
                  onClick={() => screenshotInputRef.current?.click()}
                  title="নতুন স্ক্রিনশট দিন"
                  className="min-h-[34px] px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">ছবি বদলান</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setVideoFit((f) => (f === 'contain' ? 'cover' : 'contain'))}
                title="স্ক্রিন ফিট পরিবর্তন"
                className="hidden sm:inline-flex min-h-[34px] px-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 text-[11px] font-semibold items-center cursor-pointer"
              >
                {videoFit === 'contain' ? 'Fit' : 'Fill'}
              </button>

              {supportsPip && (
                <button
                  type="button"
                  onClick={() => void handleTogglePip()}
                  title={isPipActive ? 'PiP বন্ধ করুন' : 'Picture-in-Picture (ভাসমান ছোট স্ক্রিন)'}
                  aria-label="Picture-in-Picture"
                  className={`min-h-[34px] px-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    isPipActive
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <PictureInPicture2 className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">PiP</span>
                </button>
              )}

              {supportsMiniWindow && (
                <button
                  type="button"
                  onClick={() => void handleToggleMiniWindow()}
                  title={isMiniWindow ? 'বড় উইন্ডোতে ফিরুন' : 'ছোট ভাসমান উইন্ডো (Always on Top)'}
                  aria-label="ছোট ভাসমান উইন্ডো"
                  className={`min-h-[34px] px-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    isMiniWindow
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <AppWindow className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">{isMiniWindow ? 'বড়' : 'মিনি'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleFullscreen}
                title={isFullscreen ? 'ফুলস্ক্রিন বন্ধ করুন' : 'ফুলস্ক্রিন করুন'}
                className="min-h-[34px] min-w-[34px] px-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setChatOpen((o) => !o)}
                className={`relative min-h-[34px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  chatOpen
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">চ্যাট ও ফাইল</span>
                {unreadChat + unreadFiles > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none tabular-nums">
                    {unreadChat + unreadFiles}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => void cleanupConnection(true, 'সেশন বন্ধ করা হয়েছে।')}
                className="min-h-[34px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                <span>{mode === 'hosting' ? 'বন্ধ করুন' : 'ডিসকানেক্ট'}</span>
              </button>
            </div>
          </div>

          {/* Main Workspace Area */}
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative overflow-hidden">
            <div className="flex-1 relative bg-black flex items-center justify-center min-h-[340px] sm:min-h-[460px] overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className={`w-full h-full ${
                  videoFit === 'contain' ? 'object-contain' : 'object-cover'
                } ${suppressSelfMirror ? 'hidden' : ''} ${
                  mode === 'hosting' && shareMode === 'camera' && cameraFacing === 'user'
                    ? 'scale-x-[-1]'
                    : ''
                }`}
              />

              {suppressSelfMirror && (
                <div className="relative z-20 flex flex-col items-center justify-center text-center px-6 py-10 max-w-md mx-auto">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center mb-4">
                    <MonitorUp className="w-8 h-8 text-emerald-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    {t.desk.sharingTitle}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {t.desk.sharingDesc}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowHostScreenPreview(true)}
                      className="min-h-[38px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t.desk.showPreview}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setChatOpen(true);
                        setDrawerTab('chat');
                      }}
                      className="min-h-[38px] px-3.5 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] border border-blue-500/50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{t.desk.chatAndFiles}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void cleanupConnection(true, 'স্ক্রিন শেয়ার বন্ধ করা হয়েছে।')}
                      className="min-h-[38px] px-3.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      <span>{t.desk.stopSharing}</span>
                    </button>
                  </div>
                </div>
              )}

              {mode === 'hosting' && shareMode === 'screen' && !isScreenshotMode && showHostScreenPreview && (
                <button
                  type="button"
                  onClick={() => setShowHostScreenPreview(false)}
                  className="absolute top-3 left-3 z-30 min-h-[32px] px-3 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-600 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{t.desk.hidePreview}</span>
                </button>
              )}

              {/* Interactive Input & Drawing Overlay */}
              <div
                ref={overlayRef}
                tabIndex={0}
                onPointerDown={handleOverlayPointerDown}
                onPointerMove={handleOverlayPointerMove}
                onPointerUp={handleOverlayPointerUp}
                onPointerCancel={handleOverlayPointerUp}
                onDoubleClick={handleOverlayDoubleClick}
                onContextMenu={handleOverlayContextMenu}
                onWheel={handleOverlayWheel}
                onKeyDown={handleOverlayKeyDown}
                onPointerLeave={() => setSelfPointer(null)}
                className={`absolute inset-0 z-10 outline-none ${
                  suppressSelfMirror ? 'pointer-events-none' : ''
                } ${
                  isRealControlActive
                    ? 'cursor-crosshair touch-none'
                    : activeTool === 'draw'
                      ? 'cursor-crosshair touch-none'
                      : activeTool === 'click'
                        ? 'cursor-pointer'
                        : 'cursor-default'
                }`}
              >
                <svg
                  className="w-full h-full pointer-events-none"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {strokes.map((stroke) => (
                    <polyline
                      key={stroke.id}
                      fill="none"
                      stroke={stroke.color}
                      strokeWidth="0.65"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={stroke.points.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
                    />
                  ))}
                  {activeStroke && activeStroke.points.length > 1 && (
                    <polyline
                      fill="none"
                      stroke={activeStroke.color}
                      strokeWidth="0.65"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={activeStroke.points
                        .map((p) => `${p.x * 100},${p.y * 100}`)
                        .join(' ')}
                    />
                  )}
                </svg>

                {ripples.map((r) => (
                  <span
                    key={r.id}
                    className={`absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-4 animate-ping ${
                      r.from === 'remote' ? 'border-amber-400' : 'border-emerald-400'
                    }`}
                    style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%` }}
                  />
                ))}

                {remotePointer && (
                  <div
                    className="absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center gap-1"
                    style={{ left: `${remotePointer.x * 100}%`, top: `${remotePointer.y * 100}%` }}
                  >
                    <span className="w-4 h-4 rounded-full bg-rose-500 border-2 border-white shadow-[0_0_12px_rgba(244,63,94,0.9)]" />
                    <span className="text-[10px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded shadow">
                      পার্টনার
                    </span>
                  </div>
                )}

                {selfPointer && dataChannelOpen && activeTool === 'click' && (
                  <span
                    className="absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-emerald-400 border border-white/90"
                    style={{ left: `${selfPointer.x * 100}%`, top: `${selfPointer.y * 100}%` }}
                  />
                )}
              </div>

              {/* Waiting / Ringing / Connecting Overlay */}
              {(phase === 'ringing' || phase === 'waiting' || phase === 'connecting') && (
                <div className="absolute inset-0 z-20 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4">
                  <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-xl p-6 text-center space-y-4 shadow-2xl">
                    <div
                      className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center border ${
                        phase === 'ringing'
                          ? 'bg-emerald-500/20 border-emerald-400/50'
                          : 'bg-blue-600/20 border-blue-500/40'
                      }`}
                    >
                      {phase === 'ringing' ? (
                        <PhoneCall className="w-6 h-6 text-emerald-400 animate-pulse" />
                      ) : (
                        <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-lg font-bold text-white">
                        {phase === 'ringing'
                          ? 'পার্টনারের অনুমতির অপেক্ষায়…'
                          : phase === 'waiting'
                            ? 'পার্টনার কানেক্ট হওয়ার অপেক্ষায়'
                            : 'P2P সংযোগ তৈরি হচ্ছে...'}
                      </h2>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {phase === 'ringing'
                          ? 'পার্টনারের স্ক্রিনে এক্সেপ্ট রিকোয়েস্ট পাঠানো হয়েছে। তিনি Accept ক্লিক করলেই অটোমেটিক স্ক্রিন শেয়ার ও কানেকশন চালু হবে।'
                          : phase === 'waiting'
                            ? 'নিচের ৯ সংখ্যার আইডি এবং ৬ সংখ্যার পিন আপনার পার্টনারকে দিন—কানেক্ট করলেই সরাসরি লাইভ দেখা ও কন্ট্রোল করা যাবে।'
                            : 'দয়া করে কয়েক সেকেন্ড অপেক্ষা করুন...'}
                      </p>
                    </div>

                    {mode === 'hosting' && (
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 grid grid-cols-2 gap-3 text-start">
                        <div>
                          <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                            আপনার আইডি
                          </p>
                          <p className="text-base sm:text-lg font-mono font-extrabold text-white tabular-nums mt-0.5">
                            {formatDeskId(myDeskId)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                            পিন কোড
                          </p>
                          <p className="text-base sm:text-lg font-mono font-extrabold text-emerald-400 tabular-nums mt-0.5">
                            {myPin}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {mode === 'hosting' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleCopyId()}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId ? 'আইডি কপি হয়েছে' : 'আইডি কপি'}</span>
                          </button>
                          <QuickShareLinkButton
                            variant="dark"
                            pathQuery={`?view=desk&desk=${myDeskId}`}
                            title={`Remote Desk ID: ${formatDeskId(myDeskId)}`}
                            subtitle="পিন কোড আলাদাভাবে পাঠিয়ে কানেক্ট করুন"
                            badge="SHARE DESK LINK"
                            shareMessage={`আমার Remote Desk-এ কানেক্ট করুন\nআইডি: ${formatDeskId(myDeskId)}`}
                            referrerUid={referrerUid}
                            label="লিংক পাঠান"
                          />
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => void cleanupConnection(true)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                      >
                        বাতিল করুন
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {autoplayBlocked && mode === 'viewing' && (
                <button
                  type="button"
                  onClick={() => {
                    if (videoRef.current) {
                      videoRef.current.play().then(() => setAutoplayBlocked(false)).catch(() => undefined);
                    }
                  }}
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-lg cursor-pointer"
                >
                  ভিডিও ও শব্দ চালু করতে ট্যাপ করুন
                </button>
              )}

              {phase === 'connected' && (
                <div className="hidden sm:flex absolute bottom-3 left-3 z-20 bg-slate-950/75 backdrop-blur-xs border border-slate-800 rounded-md px-2.5 py-1 text-[11px] text-slate-200 items-center gap-2 pointer-events-none">
                  {isRealControlActive ? (
                    <>
                      <Keyboard className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        সরাসরি মাউস, ক্লিক, স্ক্রল ও কিবোর্ড কন্ট্রোল সক্রিয় (ক্লিক করে টাইপ করুন)
                      </span>
                    </>
                  ) : (
                    <>
                      <Wifi className="w-3.5 h-3.5 text-blue-400" />
                      <span>
                        {mode === 'hosting' && supportsHostOsControl && allowRemoteControl
                          ? 'পার্টনার এখন আপনার মাউস ও কিবোর্ড কন্ট্রোল করতে পারবেন (বন্ধ করতে উপরের বাটনে ক্লিক করুন)'
                          : 'লাইভ স্ক্রিন, ভয়েস, চ্যাট ও পয়েন্টার/ড্রয়িং গাইড চালু আছে'}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Collapsible Live Chat / File Transfer / Clipboard Sync Drawer */}
            {chatOpen && (
              <aside className="w-full lg:w-80 bg-[#0F172A] border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col max-h-[46vh] lg:max-h-none shrink-0 z-30">
                <div className="px-2 py-2 border-b border-slate-800 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => setDrawerTab('chat')}
                      className={`flex-1 min-h-[32px] px-2 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        drawerTab === 'chat'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>চ্যাট</span>
                      {unreadChat > 0 && drawerTab !== 'chat' && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold leading-none tabular-nums">
                          {unreadChat}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerTab('files')}
                      className={`flex-1 min-h-[32px] px-2 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        drawerTab === 'files'
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>ফাইল ও ক্লিপ</span>
                      {unreadFiles > 0 && drawerTab !== 'files' && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold leading-none tabular-nums">
                          {unreadFiles}
                        </span>
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChatOpen(false)}
                    aria-label="প্যানেল বন্ধ করুন"
                    className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {drawerTab === 'chat' ? (
                  <>
                    <div
                      ref={chatScrollRef}
                      className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[140px]"
                    >
                      {chatMessages.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-6">
                          সেশনে দ্রুত নির্দেশনা বা লিংক পাঠাতে মেসেজ লিখুন।
                        </p>
                      ) : (
                        chatMessages.map((msg) => {
                          const isSelf =
                            (mode === 'hosting' && msg.sender === 'host') ||
                            (mode === 'viewing' && msg.sender === 'viewer');
                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                            >
                              <div
                                className={`max-w-[85%] px-3 py-2 rounded-lg text-xs leading-relaxed break-words ${
                                  isSelf
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-800 text-slate-100 border border-slate-700'
                                }`}
                              >
                                {msg.text}
                              </div>
                              <span className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                                {isSelf ? 'আপনি' : 'পার্টনার'} ·{' '}
                                {new Date(msg.ts).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <form
                      onSubmit={handleSendChat}
                      className="p-2.5 border-t border-slate-800 flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder={
                          dataChannelOpen ? 'মেসেজ লিখুন...' : 'কানেক্ট হলে চ্যাট চালু হবে'
                        }
                        disabled={!dataChannelOpen}
                        className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-blue-500 disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={!dataChannelOpen || !chatInput.trim()}
                        aria-label="মেসেজ পাঠান"
                        className="min-h-[36px] min-w-[36px] rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white inline-flex items-center justify-center cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 overflow-y-auto p-3 space-y-4 min-h-[160px]">
                    {/* File Transfer Section */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                          ফাইল ট্রান্সফার (সর্বোচ্চ ১০ MB)
                        </span>
                        <input
                          ref={fileInputRef}
                          type="file"
                          className="hidden"
                          onChange={(e) => void handleSendFile(e)}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={!dataChannelOpen}
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full min-h-[38px] px-3 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FileUp className="w-3.5 h-3.5" />
                        <span>ফাইল বেছে নিয়ে পাঠান</span>
                      </button>

                      {transferItems.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {transferItems.map((item) => (
                            <div
                              key={item.id}
                              className="bg-slate-900 border border-slate-700 rounded-lg p-2.5 space-y-1.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[11px] font-semibold text-white truncate">
                                    {item.name}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {item.direction === 'sent' ? 'পাঠানো' : 'প্রাপ্ত'} ·{' '}
                                    {formatFileSize(item.size)}
                                  </p>
                                </div>
                                {item.status === 'done' && item.blobUrl && (
                                  <a
                                    href={item.blobUrl}
                                    download={item.name}
                                    className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>সেভ</span>
                                  </a>
                                )}
                              </div>
                              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all ${
                                    item.status === 'error'
                                      ? 'bg-rose-500'
                                      : item.status === 'done'
                                        ? 'bg-emerald-500'
                                        : 'bg-blue-500'
                                  }`}
                                  style={{ width: `${item.progress}%` }}
                                />
                              </div>
                              {item.status === 'error' && (
                                <p className="text-[10px] text-rose-400">ট্রান্সফার ব্যর্থ হয়েছে</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Clipboard Sync Section */}
                    <div className="space-y-2 pt-3 border-t border-slate-800">
                      <span className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                        ক্লিপবোর্ড কপি-পেস্ট সিঙ্ক
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={!dataChannelOpen}
                          onClick={() => void handleSendLocalClipboard()}
                          className="flex-1 min-h-[36px] px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ClipboardPaste className="w-3.5 h-3.5" />
                          <span>ক্লিপবোর্ড পাঠান</span>
                        </button>
                        <button
                          type="button"
                          disabled={!dataChannelOpen}
                          onClick={() => setShowClipboardBox((v) => !v)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-semibold cursor-pointer"
                        >
                          লিখুন
                        </button>
                      </div>

                      {showClipboardBox && (
                        <div className="space-y-1.5">
                          <textarea
                            rows={2}
                            value={clipboardDraft}
                            onChange={(e) => setClipboardDraft(e.target.value)}
                            placeholder="টেক্সট বা লিংক এখানে পেস্ট করুন..."
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white placeholder:text-slate-500 outline-none focus:border-emerald-500 resize-none"
                          />
                          <button
                            type="button"
                            disabled={!clipboardDraft.trim() || !dataChannelOpen}
                            onClick={() => pushClipboardText(clipboardDraft)}
                            className="w-full min-h-[32px] rounded-md bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                          >
                            পার্টনারকে পাঠান
                          </button>
                        </div>
                      )}

                      {clipboardItems.length === 0 ? (
                        <p className="text-[11px] text-slate-500">
                          কপি করা টেক্সট, সিরিয়াল বা লিংক সরাসরি দুই ডিভাইসে আদান-প্রদান করুন।
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {clipboardItems.map((clip) => {
                            const isSelf =
                              (mode === 'hosting' && clip.sender === 'host') ||
                              (mode === 'viewing' && clip.sender === 'viewer');
                            return (
                              <div
                                key={clip.id}
                                className="bg-slate-900 border border-slate-700 rounded-lg p-2.5 space-y-1.5"
                              >
                                <p className="text-[11px] text-slate-100 whitespace-pre-wrap break-words max-h-24 overflow-y-auto font-mono">
                                  {clip.text}
                                </p>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] text-slate-500">
                                    {isSelf ? 'আপনি পাঠিয়েছেন' : 'পার্টনার পাঠিয়েছেন'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void handleCopySyncedClip(clip)}
                                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-100 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    {copiedClipId === clip.id ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-400" />
                                        <span>কপি হয়েছে</span>
                                      </>
                                    ) : (
                                      <>
                                        <Clipboard className="w-3 h-3" />
                                        <span>কপি করুন</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </aside>
            )}
          </div>
        </div>

        {(errorMsg || statusNotice) && (
          <div
            className={`rounded-lg px-4 py-2.5 text-xs font-medium border ${
              errorMsg
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            {errorMsg || statusNotice}
          </div>
        )}

        {/* Hidden image picker kept mounted during active session for live screenshot swap */}
        <input
          ref={screenshotInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void handleScreenshotFileSelected(e)}
        />
      </section>
    );
  }

  // Pre-Connection Dual-Pane Dashboard
  return (
    <section className="max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-6 sm:py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-700 font-bold">
            Built-In Remote Desk · Windows EXE, Desktop & Android
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            লাইভ রিমোট ডেস্ক ও স্ক্রিন কন্ট্রোল
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            বাইরের কোনো থার্ড-পার্টি সফটওয়্যার ছাড়াই যে কেউ নিজের{' '}
            <strong className="text-slate-900">৯ সংখ্যার আইডি ও পিন</strong> দিয়ে
            স্ক্রিন/ক্যামেরা শেয়ার করতে পারবেন—আর আমাদের Windows EXE অ্যাপের ভেতর থেকে
            শেয়ার করলে পার্টনার সরাসরি <strong>মাউস, ক্লিক, স্ক্রল ও কিবোর্ড</strong>{' '}
            নিয়ন্ত্রণ করতে পারবেন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <QuickShareLinkButton
            variant="light"
            pathQuery="?view=desk"
            title="লাইভ রিমোট ডেস্ক ও স্ক্রিন কন্ট্রোল"
            subtitle="Al Amin Hardware Academy · আইডি ও পিন দিয়ে সরাসরি কানেক্ট করুন"
            badge="SHARE REMOTE DESK"
            referrerUid={referrerUid}
          />
          {onBackToRemoteServices && (
            <button
              type="button"
              onClick={onBackToRemoteServices}
              className="min-h-[40px] px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              পেইড রিমোট সার্ভিস
            </button>
          )}
        </div>
      </div>

      {(errorMsg || statusNotice) && (
        <div
          className={`rounded-lg px-4 py-3 text-xs sm:text-sm font-medium border flex items-start justify-between gap-3 ${
            errorMsg
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <span>{errorMsg || statusNotice}</span>
          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setStatusNotice('');
            }}
            aria-label="বন্ধ করুন"
            className="p-0.5 text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 items-stretch">
        {/* LEFT PANE: Share Your Device */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="bg-[#0B1F4D] text-white px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <MonitorUp className="w-5 h-5 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold leading-tight">
                  আপনার ডিভাইস শেয়ার করুন
                </h2>
                <p className="text-[11px] text-blue-200 mt-0.5">
                  Allow Remote Control · এই আইডি ও পিন পার্টনারকে দিন
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="text-[11px] font-mono font-bold text-emerald-300 uppercase tracking-wider">
                {isInsideDesktopExe ? 'WIN EXE' : deviceType === 'mobile' ? 'Mobile' : 'Browser'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-blue-100">
                <span
                  className={`w-2 h-2 rounded-full ${
                    standbyStatus === 'online'
                      ? 'bg-emerald-400 animate-pulse'
                      : standbyStatus === 'connecting'
                        ? 'bg-amber-400'
                        : 'bg-slate-400'
                  }`}
                />
                <span>
                  {standbyStatus === 'online'
                    ? 'অনলাইন · রিকোয়েস্টের অপেক্ষায়'
                    : standbyStatus === 'connecting'
                      ? 'রেডি হচ্ছে...'
                      : 'ম্যানুয়াল শেয়ার'}
                </span>
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                  আপনার ৯ সংখ্যার আইডি (Your ID)
                </label>
                <button
                  type="button"
                  onClick={() => setMyDeskId(regenerateMyDeskId())}
                  className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>নতুন আইডি</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-lg px-4 py-3 font-mono text-2xl sm:text-3xl font-extrabold text-[#0B1F4D] tracking-[0.06em] tabular-nums select-all">
                  {formatDeskId(myDeskId)}
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyId()}
                  className={`min-h-[54px] px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 text-white ${
                    copiedId ? 'bg-emerald-700' : 'bg-[#0B1F4D] hover:bg-[#132F73]'
                  }`}
                >
                  {copiedId ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span className="hidden sm:inline">{copiedId ? 'কপি হয়েছে' : 'কপি'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                  পিন / পাসওয়ার্ড (Password)
                </label>
                <button
                  type="button"
                  onClick={() => setMyPin(generateDeskPin())}
                  className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>পিন পরিবর্তন</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-lg px-4 py-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-xl font-extrabold text-slate-900 tracking-[0.18em] tabular-nums select-all">
                    {showMyPin ? myPin : '••••••'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowMyPin((v) => !v)}
                    aria-label={showMyPin ? 'পিন লুকান' : 'পিন দেখান'}
                    className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer"
                  >
                    {showMyPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyPin()}
                  className={`min-h-[48px] px-4 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                    copiedPin
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {copiedPin ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span className="hidden sm:inline">{copiedPin ? 'কপি হয়েছে' : 'কপি'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {supportsHostOsControl && (
                <label className="flex items-center gap-2.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowRemoteControl}
                    onChange={(e) => setAllowRemoteControl(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <MousePointer className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>পার্টনারকে সরাসরি আমার উইন্ডোজ মাউস ও কিবোর্ড কন্ট্রোলের অনুমতি দিন</span>
                </label>
              )}

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shareMic}
                  onChange={(e) => setShareMic(e.target.checked)}
                  className="w-4 h-4 accent-[#0B1F4D]"
                />
                <Mic className="w-3.5 h-3.5 text-slate-500" />
                <span>কথা বলার জন্য মাইক্রোফোন চালু রাখুন (Voice Support)</span>
              </label>
            </div>

            <div className="pt-2 mt-auto space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={phase === 'starting'}
                  onClick={() => void startHosting('screen')}
                  className="min-h-[48px] px-3.5 py-3 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {phase === 'starting' && shareMode === 'screen' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MonitorUp className="w-4 h-4 shrink-0" />
                  )}
                  <span>স্ক্রিন শেয়ার</span>
                </button>

                <button
                  type="button"
                  disabled={phase === 'starting' || !cameraSupported}
                  onClick={() => void startHosting('camera')}
                  className="min-h-[48px] px-3.5 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {phase === 'starting' && shareMode === 'camera' && !isScreenshotMode ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4 shrink-0" />
                  )}
                  <span>ক্যামেরা শেয়ার</span>
                </button>

                <button
                  type="button"
                  disabled={phase === 'starting'}
                  onClick={() => screenshotInputRef.current?.click()}
                  className="min-h-[48px] px-3.5 py-3 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {phase === 'starting' && isScreenshotMode ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4 shrink-0" />
                  )}
                  <span>স্ক্রিনশট শেয়ার</span>
                </button>
              </div>

              {!screenSupported && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 flex items-start gap-2">
                  <Smartphone className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    এই মোবাইল ব্রাউজারে ফুল স্ক্রিন শেয়ার বন্ধ আছে। তাই <strong>“ক্যামেরা শেয়ার”</strong> অথবা{' '}
                    <strong>“স্ক্রিনশট শেয়ার”</strong> দিয়ে সরাসরি লাইভ দেখিয়ে গাইড নিন।
                  </span>
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>পিন হ্যাশ ছাড়া কেউ আপনার সেশনে ঢুকতে পারবে না।</span>
                </p>
                <QuickShareLinkButton
                  variant="compact"
                  pathQuery={`?view=desk&desk=${myDeskId}`}
                  title={`Remote Desk ID: ${formatDeskId(myDeskId)}`}
                  subtitle="লিংক পাঠিয়ে দিন, পিন আলাদাভাবে জানান"
                  shareMessage={`আমার Remote Desk আইডি: ${formatDeskId(myDeskId)}`}
                  referrerUid={referrerUid}
                  label="আইডি লিংক"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Connect to Partner */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5 text-blue-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold leading-tight">
                  পার্টনারের সাথে কানেক্ট করুন
                </h2>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Control Remote Device · ডেস্কটপ বা মোবাইল থেকে কন্ট্রোল করুন
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleConnectToPartner}
            className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="partner-desk-id"
                className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold"
              >
                পার্টনারের ৯ সংখ্যার আইডি (Partner ID)
              </label>
              <input
                id="partner-desk-id"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="যেমন: 482 910 357"
                value={formatDeskId(partnerIdInput)}
                onChange={(e) => setPartnerIdInput(sanitizeDeskId(e.target.value))}
                className="w-full min-h-[52px] px-4 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0B1F4D] focus:ring-2 focus:ring-blue-100 outline-none font-mono text-xl font-bold text-slate-900 tracking-[0.06em] tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="partner-desk-pin"
                className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold"
              >
                পার্টনারের পিন / পাসওয়ার্ড (Password)
              </label>
              <div className="relative">
                <input
                  id="partner-desk-pin"
                  type={showPartnerPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="৬ সংখ্যার পিন লিখুন"
                  value={partnerPinInput}
                  onChange={(e) =>
                    setPartnerPinInput(e.target.value.replace(/\s+/g, '').slice(0, 12))
                  }
                  className="w-full min-h-[48px] pl-4 pr-12 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0B1F4D] focus:ring-2 focus:ring-blue-100 outline-none font-mono text-lg font-bold text-slate-900 tracking-[0.12em] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setShowPartnerPin((v) => !v)}
                  aria-label={showPartnerPin ? 'পিন লুকান' : 'পিন দেখান'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer"
                >
                  {showPartnerPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={phase === 'connecting'}
              className="w-full min-h-[48px] px-5 py-3 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {phase === 'connecting' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wifi className="w-4 h-4" />
              )}
              <span>কানেক্ট করুন</span>
            </button>

            <div className="pt-2 border-t border-slate-100 mt-auto space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                <History className="w-3.5 h-3.5" />
                <span>সাম্প্রতিক কানেকশন (Recent IDs)</span>
              </div>
              {recentDesks.length === 0 ? (
                <p className="text-xs text-slate-400">
                  আগে যেসব আইডিতে যুক্ত হয়েছেন, সেগুলো দ্রুত ব্যবহারের জন্য এখানে দেখাবে।
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recentDesks.map((entry) => (
                    <div
                      key={entry.deskId}
                      className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-md overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setPartnerIdInput(entry.deskId)}
                        className="px-2.5 py-1.5 text-xs font-mono font-bold text-slate-800 hover:bg-blue-50 hover:text-[#0B1F4D] cursor-pointer tabular-nums"
                      >
                        {formatDeskId(entry.deskId)}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecentDesks(removeRecentDesk(entry.deskId))}
                        aria-label="রিমুভ করুন"
                        className="px-1.5 py-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer border-l border-slate-200"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Built-in Academy Windows EXE Status Strip (Zero External Apps) */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <p className="text-xs font-bold text-slate-900">
            {supportsHostOsControl
              ? 'বিল্ট-ইন উইন্ডোজ মাউস ও কিবোর্ড কন্ট্রোল সক্রিয় আছে'
              : 'বিল্ট-ইন মাউস ও কিবোর্ড কন্ট্রোল (আমাদের নিজস্ব Windows অ্যাপ)'}
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            {supportsHostOsControl
              ? 'আপনি Al Amin Hardware Academy-এর নিজস্ব Windows অ্যাপে আছেন। স্ক্রিন শেয়ার চালু করে উপরের অনুমতি টিক দিলেই পার্টনার সরাসরি আপনার মাউস, ক্লিক, স্ক্রল ও কিবোর্ড চালাতে পারবেন—বাইরের কোনো সফটওয়্যার লাগবে না।'
              : 'সাধারণ ওয়েব ব্রাউজারের নিজস্ব নিরাপত্তার কারণে অন্য কম্পিউটারের মাউস সরাসরি চালানো যায় না। তবে এই পেজ থেকেই আপনি অন্যের Windows EXE-তে কানেক্ট হয়ে মাউস-কিবোর্ড নিয়ন্ত্রণ করতে পারবেন; আর আপনার পিসির মাউস কন্ট্রোল শেয়ার করতে আমাদের নিজস্ব Windows PC অ্যাপটি ব্যবহার করুন।'}
          </p>
        </div>

        {!supportsHostOsControl && hasOwnExeDownload && (
          <a
            href={effectiveExeDownloadUrl}
            download={resolvedExeFileName}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>আমাদের Windows PC অ্যাপ (.EXE)</span>
          </a>
        )}
      </div>

      {/* Local Browser Session History Log (Stored locally, zero PINs saved) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#0B1F4D]" />
            <h3 className="text-xs sm:text-sm font-bold text-slate-900">
              সাম্প্রতিক সেশন লগ (শুধু এই ব্রাউজারে)
            </h3>
          </div>
          {sessionLogs.length > 0 && (
            <button
              type="button"
              onClick={() => setSessionLogs(clearDeskSessionLogs())}
              className="text-[11px] font-semibold text-rose-700 hover:text-rose-900 inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>লগ মুছুন</span>
            </button>
          )}
        </div>

        {sessionLogs.length === 0 ? (
          <p className="text-xs text-slate-500">
            কোনো সেশন কানেক্ট হলে কার সাথে, কখন এবং কতক্ষণ যুক্ত ছিলেন তার অস্থায়ী তালিকা এখানে শুধু আপনার ডিভাইসেই জমা থাকবে (কোনো পিন সেভ হয় না)।
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3">দিক</th>
                  <th className="py-2 pr-3">আইডি</th>
                  <th className="py-2 pr-3">ডিভাইস / মোড</th>
                  <th className="py-2 pr-3">সময়</th>
                  <th className="py-2 pr-3">স্থায়িত্ব</th>
                  <th className="py-2 text-right">অবস্থা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessionLogs.slice(0, 8).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 whitespace-nowrap font-semibold text-slate-700">
                      {log.direction === 'incoming' ? '↙ ইনকামিং' : '↗ আউটগোয়িং'}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap font-mono font-bold text-[#0B1F4D] tabular-nums">
                      {log.direction === 'outgoing' ? (
                        <button
                          type="button"
                          onClick={() => setPartnerIdInput(log.partnerDeskId)}
                          className="hover:underline cursor-pointer"
                          title="আইডি বসান"
                        >
                          {formatDeskId(log.partnerDeskId)}
                        </button>
                      ) : (
                        formatDeskId(log.partnerDeskId)
                      )}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap text-slate-600">
                      {log.deviceType === 'mobile' ? 'মোবাইল' : 'ডেস্কটপ'} ·{' '}
                      {log.shareMode === 'screenshot'
                        ? 'স্ক্রিনশট'
                        : log.shareMode === 'camera'
                          ? 'ক্যামেরা'
                          : 'স্ক্রিন'}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap text-slate-500 tabular-nums">
                      {new Date(log.startedAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap text-slate-700 font-mono tabular-nums">
                      {log.durationSec > 0 ? formatDuration(log.durationSec) : '—'}
                    </td>
                    <td className="py-2 whitespace-nowrap text-right font-semibold">
                      {log.outcome === 'connected' ? (
                        <span className="text-emerald-700">সম্পন্ন</span>
                      ) : log.outcome === 'declined' ? (
                        <span className="text-rose-700">প্রত্যাখ্যাত</span>
                      ) : (
                        <span className="text-amber-700">বাতিল</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Hidden image picker for universal mobile screenshot canvas streaming */}
      <input
        ref={screenshotInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleScreenshotFileSelected(e)}
      />

      {/* Incoming Connection Request Modal (Accept / Decline) */}
      {incomingCall &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] bg-slate-950/75 backdrop-blur-[2px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="নতুন কানেকশন রিকোয়েস্ট"
          >
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden text-slate-900">
              <div className="px-5 py-4 bg-[#0B1F4D] text-white flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shrink-0">
                  <PhoneIncoming className="w-5 h-5 text-emerald-300 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300 font-bold">
                    Incoming Request
                  </p>
                  <h3 className="text-base font-bold leading-tight">
                    কেউ আপনার ডিভাইসে কানেক্ট হতে চাইছেন
                  </h3>
                </div>
              </div>

              <div className="p-5 space-y-4 text-xs text-slate-700">
                <p className="leading-relaxed">
                  একটি{' '}
                  <strong className="text-slate-900">
                    {incomingCall.viewerDeviceType === 'mobile'
                      ? 'মোবাইল ডিভাইস'
                      : 'ডেস্কটপ PC'}
                  </strong>{' '}
                  আপনার সঠিক আইডি ও পিন দিয়ে কানেকশন রিকোয়েস্ট পাঠিয়েছে।
                </p>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-slate-700">
                    কী শেয়ার করবেন বেছে নিন:
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setAcceptShareMode('screen')}
                      className={`min-h-[38px] px-2 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        acceptShareMode === 'screen'
                          ? 'bg-[#0B1F4D] border-[#0B1F4D] text-white'
                          : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <MonitorUp className="w-3.5 h-3.5" />
                      <span>স্ক্রিন</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAcceptShareMode('camera')}
                      className={`min-h-[38px] px-2 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        acceptShareMode === 'camera'
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>ক্যামেরা</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAcceptShareMode('screenshot')}
                      className={`min-h-[38px] px-2 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        acceptShareMode === 'screenshot'
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>স্ক্রিনশট</span>
                    </button>
                  </div>
                </div>

                {supportsHostOsControl && (
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allowRemoteControl}
                      onChange={(e) => setAllowRemoteControl(e.target.checked)}
                      className="w-4 h-4 accent-emerald-700"
                    />
                    <MousePointer className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>মাউস ও কিবোর্ড কন্ট্রোলের অনুমতি দিন</span>
                  </label>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={acceptingCall}
                    onClick={() => void handleDeclineIncomingCall()}
                    className="min-h-[46px] px-4 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <PhoneOff className="w-4 h-4" />
                    <span>প্রত্যাখ্যান</span>
                  </button>
                  <button
                    type="button"
                    disabled={acceptingCall}
                    onClick={() => void handleAcceptIncomingCall()}
                    className="min-h-[46px] px-4 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {acceptingCall ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span>এক্সেপ্ট ও শেয়ার</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Browser Screen-Share Options Modal */}
      {mobileShareModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] bg-slate-950/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="মোবাইলে স্ক্রিন শেয়ার অপশন"
            onClick={() => setMobileShareModalOpen(false)}
          >
            <div
              className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden text-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-[#0B1F4D] text-white flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300 font-bold">
                    Mobile Browser Guide
                  </p>
                  <h3 className="text-base font-bold mt-0.5">
                    মোবাইলে সরাসরি স্ক্রিন শেয়ার যেভাবে করবেন
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileShareModalOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="p-1.5 rounded-lg text-blue-100 hover:bg-white/15 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3.5 text-xs text-slate-700 leading-relaxed">
                <p>
                  Chrome, Edge ও Firefox-এর মোবাইল ভার্সনে কোনো ওয়েবসাইটকে ফোনের
                  ব্যাকগ্রাউন্ড ফুল স্ক্রিন শেয়ার করার অনুমতি Android দেয় না (পুরো
                  ফোনের লাইভ স্ক্রিন শেয়ার করতে শুধু Android-এর নিজস্ব{' '}
                  <strong>MediaProjection APK</strong> লাগে)। তবে এখনই নিচের
                  যেকোনো উপায়ে শেয়ার চালু করতে পারবেন:
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setMobileShareModalOpen(false);
                    screenshotInputRef.current?.click();
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4 shrink-0" />
                  <span>স্ক্রিনশট / ছবি লাইভ শেয়ার করুন</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileShareModalOpen(false);
                    void startHosting('camera');
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  <span>লাইভ ক্যামেরা শেয়ার করুন</span>
                </button>

                {effectiveApkDownloadUrl &&
                  /^https?:\/\//i.test(effectiveApkDownloadUrl) && (
                    <a
                      href={effectiveApkDownloadUrl}
                      download={resolvedApkFileName}
                      target="_blank"
                      rel="noopener noreferrer"
                    className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4 text-[#0B1F4D]" />
                    <span>আমাদের Android অ্যাপ (APK) ডাউনলোড</span>
                  </a>
                )}

                <p className="text-[11px] text-slate-500 pt-1">
                  স্ক্রিনশট শেয়ার করলে পার্টনার আপনার ছবি লাইভ দেখবেন এবং তার ওপর
                  লেজার পয়েন্টার, ক্লিক মার্ক ও এঁকে আপনাকে ধাপে ধাপে দেখিয়ে দিতে পারবেন।
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
