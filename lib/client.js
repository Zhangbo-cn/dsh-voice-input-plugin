window.__ModuleLoader__.load({
	id: "@zhangbo-cn/dsh-client-ui-voice-input",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;

var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  resolveMicConfig: () => resolveMicConfig
});
module.exports = __toCommonJS(index_exports);

// src/client/MicButton.tsx
var import_react = require("react");

// src/client/speech.ts
function resolveSpeechRecognition() {
  if (typeof window === "undefined") return void 0;
  const anyWindow = window;
  const ctor = anyWindow.SpeechRecognition ?? anyWindow.webkitSpeechRecognition;
  return ctor;
}
function createBrowserRecognition() {
  const ctor = resolveSpeechRecognition();
  return ctor === void 0 ? null : new ctor();
}
var TranscriptAccumulator = class {
  finalParts = [];
  interimText = "";
  /** Commit one final segment. */
  appendFinal(text) {
    this.finalParts.push(text);
    this.interimText = "";
  }
  /** Replace the current interim segment (live, non-committed). */
  setInterim(text) {
    this.interimText = text;
  }
  /** The full accumulated transcript (final segments + latest interim). */
  get transcript() {
    return [...this.finalParts, this.interimText].filter((part) => part.length > 0).join(" ");
  }
  /** Whether any final segment has committed. */
  get isFinal() {
    return this.finalParts.length > 0;
  }
  /** Start a fresh recognition session. */
  reset() {
    this.finalParts = [];
    this.interimText = "";
  }
};
function applyResults(acc, event) {
  let committed = false;
  for (let i = event.resultIndex; i < event.results.length; i++) {
    const result = event.results[i];
    if (result === void 0) continue;
    const text = result[0]?.transcript ?? "";
    if (result.isFinal) {
      acc.appendFinal(text);
      committed = true;
    } else {
      acc.setInterim(text);
    }
  }
  return committed;
}
function pickPreferredVoice() {
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  if (voices.length === 0) return void 0;
  const natural = voices.find((v) => /natural/i.test(v.name) || v.name.includes("Online"));
  if (natural !== void 0) return natural;
  return voices.find((v) => /zh/i.test(v.lang)) ?? voices[0];
}
function createBrowserSpeaker() {
  const synth = window.speechSynthesis;
  const voice = pickPreferredVoice();
  return {
    get speaking() {
      return synth.speaking;
    },
    onend: null,
    speak(text) {
      if (text.trim().length === 0) return;
      synth.cancel();
      synth.resume();
      const utterance = new SpeechSynthesisUtterance(text);
      if (voice !== void 0) utterance.voice = voice;
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onend = () => this.onend?.();
      utterance.onerror = () => this.onend?.();
      synth.speak(utterance);
    },
    stop() {
      synth.cancel();
    }
  };
}
function stripMarkdownForSpeech(text) {
  return text.replace(/```[\s\S]*?```/g, " ").replace(/`([^`]+)`/g, "$1").replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/__([^_]+)__/g, "$1").replace(/_([^_]+)_/g, "$1").replace(/~~([^~]+)~~/g, "$1").replace(/^#{1,6}\s+/gm, "").replace(/^\s*[-*+]\s+/gm, "").replace(/^\s*>\s?/gm, "").replace(/&(amp|lt|gt|quot|#39);/g, (m) => ({ "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" })[m] ?? m).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}]/gu, "").replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, "").replace(/\s+/g, " ").trim();
}
var replyAudioCtx;
function unlockReplyAudio() {
  try {
    replyAudioCtx ??= new AudioContext();
    if (replyAudioCtx.state === "suspended") void replyAudioCtx.resume();
  } catch {
    replyAudioCtx = void 0;
  }
}
function createReplySpeaker(fetchImpl = globalThis.fetch.bind(globalThis)) {
  const audio = new Audio();
  let browser;
  let speaking = false;
  let onEnd = null;
  let activeSource = null;
  let activeUrl = null;
  const finish = () => {
    speaking = false;
    activeSource = null;
    activeUrl = null;
    onEnd?.();
  };
  const playBuffer = async (buffer) => {
    const ctx = replyAudioCtx;
    if (ctx !== void 0) {
      try {
        const decoded = await ctx.decodeAudioData(buffer.slice(0));
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        source.connect(ctx.destination);
        source.onended = () => {
          activeSource = null;
          finish();
        };
        activeSource = source;
        source.start();
        return;
      } catch {
      }
    }
    const url = URL.createObjectURL(new Blob([buffer], { type: "audio/mpeg" }));
    activeUrl = url;
    audio.src = url;
    audio.onended = () => {
      activeUrl = null;
      finish();
    };
    audio.onerror = () => {
      const u = activeUrl;
      activeUrl = null;
      if (u !== null) URL.revokeObjectURL(u);
      finish();
    };
    try {
      await audio.play();
    } catch (error) {
      const u = activeUrl;
      activeUrl = null;
      if (u !== null) URL.revokeObjectURL(u);
      throw error;
    }
  };
  const stopAll = () => {
    if (activeSource !== null) {
      activeSource.onended = null;
      try {
        activeSource.stop();
      } catch {
      }
      activeSource = null;
    }
    audio.onended = null;
    audio.pause();
    const url = activeUrl;
    activeUrl = null;
    if (url !== null) URL.revokeObjectURL(url);
    browser?.stop();
    browser = void 0;
    speaking = false;
  };
  return {
    get speaking() {
      return speaking;
    },
    get onend() {
      return onEnd;
    },
    set onend(callback) {
      onEnd = callback;
    },
    speak(text) {
      const clean = stripMarkdownForSpeech(text);
      if (clean.trim().length === 0) return;
      stopAll();
      speaking = true;
      void fetchImpl(`/api/tts?text=${encodeURIComponent(clean)}`).then((response) => {
        if (!response.ok) throw new Error(`host TTS responded ${response.status}`);
        return response.arrayBuffer();
      }).then((buffer) => playBuffer(buffer)).catch(() => {
        console.warn("[dsh-voice] host /api/tts failed; falling back to browser speechSynthesis");
        const fallback = createBrowserSpeaker();
        fallback.onend = finish;
        browser = fallback;
        fallback.speak(clean);
      });
    },
    stop() {
      stopAll();
    }
  };
}

// src/client/MicButton.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var HOLD_THRESHOLD = 250;
var DEEPSEEK_BLUE = "#4d6bfe";
function extractPartialText(partial) {
  if (partial === null || partial === void 0) return "";
  return partial.blocks.filter((block) => block.kind === "text").map((block) => block.text ?? "").join("");
}
var SENTENCE_END = /[。！？!?…\n]$/;
var STREAM_FLUSH_CHARS = 30;
function splitStreamSegments(text) {
  const result = [];
  const pattern = /[^。！？!?…\n]+[。！？!?…\n]*/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const part = match[0];
    const trimmed = part.trim();
    if (trimmed.length === 0) continue;
    if (SENTENCE_END.test(trimmed) || trimmed.length >= STREAM_FLUSH_CHARS) {
      result.push({ segment: trimmed, end: pattern.lastIndex });
    }
  }
  return result;
}
function commonPrefixLength(left, right) {
  const max = Math.min(left.length, right.length);
  let i = 0;
  while (i < max && left.charCodeAt(i) === right.charCodeAt(i)) i++;
  return i;
}
function MicButton({ useInput, useSession, inputActions, t, language, interimResults, autoSendOnSilenceMs }) {
  const draft = useInput((state) => state.draft);
  const chatNodes = useSession((state) => state.chat.legacy.nodes);
  const chatNodesRef = (0, import_react.useRef)(chatNodes);
  chatNodesRef.current = chatNodes;
  const [micState, setMicState] = (0, import_react.useState)("idle");
  const [readingReply, setReadingReply] = (0, import_react.useState)(false);
  const recRef = (0, import_react.useRef)(null);
  const monitoringRef = (0, import_react.useRef)(false);
  const baseRef = (0, import_react.useRef)("");
  const accRef = (0, import_react.useRef)(new TranscriptAccumulator());
  const holdTimerRef = (0, import_react.useRef)(null);
  const holdingRef = (0, import_react.useRef)(false);
  const wasListeningRef = (0, import_react.useRef)(false);
  const setByUsRef = (0, import_react.useRef)(false);
  const lastDraftRef = (0, import_react.useRef)("");
  const chatArmedRef = (0, import_react.useRef)(false);
  const replySeqRef = (0, import_react.useRef)(-1);
  const lastUserSeqRef = (0, import_react.useRef)(-1);
  const micUsedAtRef = (0, import_react.useRef)(0);
  const speakerRef = (0, import_react.useRef)(null);
  if (speakerRef.current === null) speakerRef.current = createReplySpeaker();
  const silenceTimerRef = (0, import_react.useRef)(null);
  const pauseRecognizer = () => {
    cancelSilenceSend();
    const rec = recRef.current;
    recRef.current = null;
    if (rec !== null) {
      rec.onend = () => {
      };
      rec.onerror = () => {
      };
      rec.stop();
    }
  };
  const partial = useSession((state) => state.partial);
  const readingPausedRef = (0, import_react.useRef)(false);
  const ttsQueueRef = (0, import_react.useRef)([]);
  const ttsSpeakingRef = (0, import_react.useRef)(false);
  const ttsSpokenPrefixRef = (0, import_react.useRef)("");
  const ttsFinalizedRef = (0, import_react.useRef)(false);
  const stopTapRef = (0, import_react.useRef)(false);
  const finishReading = () => {
    setReadingReply(false);
    if (readingPausedRef.current) {
      readingPausedRef.current = false;
      if (monitoringRef.current) startRecognizer();
    }
  };
  const pumpQueue = () => {
    const sp = speakerRef.current;
    if (sp === null || ttsSpeakingRef.current) return;
    const segment = ttsQueueRef.current.shift();
    if (segment === void 0) {
      if (ttsFinalizedRef.current) finishReading();
      return;
    }
    ttsSpeakingRef.current = true;
    sp.onend = () => {
      ttsSpeakingRef.current = false;
      pumpQueue();
    };
    console.info(`[dsh-voice] reading reply aloud: ${segment.slice(0, 40)}${segment.length > 40 ? "\u2026" : ""}`);
    sp.speak(segment);
  };
  const enqueueReplySegments = (segments) => {
    for (const segment of segments) {
      if (segment.trim().length > 0) ttsQueueRef.current.push(segment);
    }
    if (ttsQueueRef.current.length === 0) return;
    if (!readingPausedRef.current) {
      const wasMonitoring = monitoringRef.current;
      if (wasMonitoring) pauseRecognizer();
      readingPausedRef.current = wasMonitoring;
    }
    setReadingReply(true);
    pumpQueue();
  };
  const stopReading = () => {
    ttsQueueRef.current = [];
    ttsFinalizedRef.current = true;
    speakerRef.current?.stop();
    finishReading();
  };
  (0, import_react.useEffect)(() => {
    if (!chatArmedRef.current) return;
    const current = extractPartialText(partial);
    if (current.length === 0) return;
    const covered = commonPrefixLength(current, ttsSpokenPrefixRef.current);
    ttsSpokenPrefixRef.current = current.slice(0, covered);
    const newText = current.slice(covered);
    const parts = splitStreamSegments(newText);
    if (parts.length === 0) return;
    const segments = [];
    let lastEnd = 0;
    for (const part of parts) {
      segments.push(part.segment);
      lastEnd = part.end;
    }
    ttsSpokenPrefixRef.current = current.slice(0, covered + lastEnd);
    enqueueReplySegments(segments);
  }, [partial]);
  const armReplyReading = (afterSeq) => {
    const maxSeq = chatNodesRef.current.reduce(
      (max, node) => node.kind === "assistant" && node.seq < afterSeq ? Math.max(max, node.seq) : max,
      -1
    );
    replySeqRef.current = maxSeq;
    chatArmedRef.current = true;
  };
  (0, import_react.useEffect)(() => {
    if (draft === lastDraftRef.current) return;
    if (!setByUsRef.current) {
      baseRef.current = draft;
      accRef.current.reset();
      if (monitoringRef.current) restartRecognizer();
    }
    lastDraftRef.current = draft;
    setByUsRef.current = false;
  }, [draft]);
  (0, import_react.useEffect)(() => {
    for (let i = chatNodes.length - 1; i >= 0; i--) {
      const node = chatNodes[i];
      if (node.kind === "user" && node.seq > lastUserSeqRef.current) {
        lastUserSeqRef.current = node.seq;
        if (Date.now() - micUsedAtRef.current < 5 * 60 * 1e3) armReplyReading(node.seq);
        break;
      }
    }
  }, [chatNodes]);
  (0, import_react.useEffect)(() => {
    if (!chatArmedRef.current) return;
    for (let i = chatNodes.length - 1; i >= 0; i--) {
      const node = chatNodes[i];
      if (node.kind === "assistant" && node.seq > replySeqRef.current) {
        ttsFinalizedRef.current = true;
        replySeqRef.current = node.seq;
        chatArmedRef.current = false;
        const fullText = extractPartialText(node);
        const remaining = fullText.slice(commonPrefixLength(fullText, ttsSpokenPrefixRef.current));
        if (remaining.trim().length > 0) {
          enqueueReplySegments([remaining]);
        } else if (ttsQueueRef.current.length === 0 && !ttsSpeakingRef.current) {
          finishReading();
        }
        break;
      }
    }
  }, [chatNodes]);
  (0, import_react.useEffect)(() => cancelSilenceSend, []);
  const startRecognizer = () => {
    const rec = createBrowserRecognition();
    if (rec === null) {
      setMicState("unsupported");
      return;
    }
    const acc = accRef.current;
    rec.lang = language;
    rec.continuous = false;
    rec.interimResults = interimResults;
    rec.onresult = (event) => {
      if (applyResults(acc, event)) cancelSilenceSend();
      setByUsRef.current = true;
      inputActions.setDraft([baseRef.current, acc.transcript].filter((part) => part.length > 0).join(" "));
    };
    rec.onend = () => {
      recRef.current = null;
      if (!monitoringRef.current) {
        setMicState("idle");
        return;
      }
      if (autoSendOnSilenceMs > 0 && !holdingRef.current && acc.isFinal) armSilenceSend();
      startRecognizer();
    };
    rec.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") setMicState("unsupported");
      else if (monitoringRef.current) startRecognizer();
    };
    rec.start();
    recRef.current = rec;
    setMicState("listening");
  };
  const beginMonitoring = () => {
    monitoringRef.current = true;
    accRef.current = new TranscriptAccumulator();
    baseRef.current = draft;
    lastDraftRef.current = draft;
    startRecognizer();
  };
  const stopMonitoring = () => {
    monitoringRef.current = false;
    cancelSilenceSend();
    const rec = recRef.current;
    recRef.current = null;
    rec?.stop();
  };
  const restartRecognizer = () => {
    const old = recRef.current;
    if (old !== null) {
      recRef.current = null;
      old.onend = () => {
      };
      old.onerror = () => {
      };
      old.stop();
    }
    startRecognizer();
  };
  const submitTranscript = (text) => {
    monitoringRef.current = false;
    cancelSilenceSend();
    armReplyReading(Infinity);
    const rec = recRef.current;
    recRef.current = null;
    rec?.stop();
    setMicState("idle");
    if (text.length > 0) {
      inputActions.setDraft(text);
      inputActions.submit();
    }
  };
  const submitChat = () => {
    submitTranscript(accRef.current.transcript);
  };
  const cancelSilenceSend = () => {
    if (silenceTimerRef.current !== null) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };
  const armSilenceSend = () => {
    cancelSilenceSend();
    silenceTimerRef.current = window.setTimeout(() => {
      silenceTimerRef.current = null;
      if (!monitoringRef.current) return;
      const text = accRef.current.transcript;
      if (text.trim().length === 0) return;
      submitTranscript(text);
    }, autoSendOnSilenceMs);
  };
  const onPointerDown = () => {
    if (micState === "unsupported") return;
    if (readingReply) {
      stopTapRef.current = true;
      stopReading();
      return;
    }
    stopTapRef.current = false;
    unlockReplyAudio();
    micUsedAtRef.current = Date.now();
    wasListeningRef.current = micState === "listening";
    holdingRef.current = false;
    if (!wasListeningRef.current) {
      beginMonitoring();
      holdTimerRef.current = window.setTimeout(() => {
        holdingRef.current = true;
      }, HOLD_THRESHOLD);
    }
  };
  const onPointerUp = () => {
    if (stopTapRef.current) {
      stopTapRef.current = false;
      return;
    }
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (wasListeningRef.current) {
      stopMonitoring();
    } else if (holdingRef.current) {
      holdingRef.current = false;
      submitChat();
    }
  };
  const onPointerLeave = () => {
    if (holdingRef.current) {
      holdingRef.current = false;
      submitChat();
    }
  };
  const listening = micState === "listening";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-voice-control", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type: "button",
      className: "dsh-voice-input",
      onPointerDown,
      onPointerUp,
      onPointerLeave,
      "aria-pressed": listening,
      "aria-label": t("mic.label"),
      "data-reading": readingReply || void 0,
      title: readingReply ? t("mic.title.reading") : listening ? t("mic.title.listening") : t("mic.title"),
      disabled: micState === "unsupported",
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicIcon, { listening, readingReply })
    }
  ) });
}
function MicIcon({ listening, readingReply }) {
  const active = listening || readingReply;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsh-voice-icon", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { children: `@keyframes dsh-mic-pulse{0%,100%{opacity:1}50%{opacity:.45}}.dsh-voice-input{border:none;background:transparent;padding:4px;cursor:pointer;display:inline-flex;align-items:center;line-height:0;color:inherit;border-radius:6px}.dsh-voice-input:hover{background:var(--dsw-alias-interactive-bg-hover);opacity:1}.dsh-voice-icon{display:inline-flex;width:17px;height:17px;color:${active ? DEEPSEEK_BLUE : "var(--dsw-alias-label-secondary)"}}.dsh-voice-icon svg{width:100%;height:100%}.dsh-voice-input[aria-pressed="true"] .dsh-voice-icon{animation:dsh-mic-pulse 1s ease-in-out infinite}.dsh-voice-input[data-reading] .dsh-voice-icon{animation:dsh-mic-pulse 1s ease-in-out infinite}` }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M19 10v2a7 7 0 0 1-14 0v-2" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", { x1: "12", y1: "19", x2: "12", y2: "23" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", { x1: "8", y1: "23", x2: "16", y2: "23" })
    ] })
  ] });
}

// src/client/locales.ts
var zh = {
  "mic.label": "\u8BED\u97F3\u8F93\u5165",
  "mic.title": "\u8BED\u97F3\u8F93\u5165\uFF08\u70B9\u51FB\u8BF4\u8BDD\uFF0C\u8BF4\u5B8C\u81EA\u52A8\u505C\u6B62\uFF1B\u6309\u4F4F\u8BF4\u8BDD\uFF0C\u677E\u5F00\u53D1\u9001\uFF09",
  "mic.title.listening": "\u6B63\u5728\u8046\u542C\u2026\uFF08\u8BF4\u5B8C\u81EA\u52A8\u505C\u6B62\uFF09",
  "mic.title.reading": "\u6B63\u5728\u6717\u8BFB\u56DE\u590D\u2026\uFF08\u70B9\u51FB\u9EA6\u514B\u98CE\u505C\u6B62\uFF09",
  "mic.unsupported": "\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u8BED\u97F3\u8F93\u5165"
};
var en = {
  "mic.label": "Voice input",
  "mic.title": "Voice input (click to speak; hold to talk, release to send)",
  "mic.title.listening": "Listening\u2026 (auto-stops on silence)",
  "mic.title.reading": "Reading the reply aloud\u2026 (tap the mic to stop)",
  "mic.unsupported": "Voice input is not supported in this browser"
};

// src/client/index.ts
var NS = "voice";
function resolveMicConfig(config = {}) {
  return {
    language: config.language ?? "zh-CN",
    interimResults: config.interimResults ?? true,
    autoSendOnSilenceMs: config.autoSendOnSilenceMs ?? 0
  };
}
var inject = ["slots", "locale"];
var applied = false;
function apply(ctx, config = {}) {
  if (applied) return;
  applied = true;
  const resolved = resolveMicConfig(config);
  ctx.effect(() => {
    try {
      return ctx.locale.register(NS, { zh, en });
    } catch (error) {
      if (error instanceof Error && error.message.includes("already has locale")) return () => {
      };
      throw error;
    }
  }, "ui-voice-input: dictionaries");
  ctx.slots.inject("conversation.input.left", () => {
    try {
      return ctx.slots.register({
        name: "conversation.input.left",
        id: "voice-input",
        order: 100,
        locale: NS,
        inject: (_sessionId) => resolved
      }, MicButton);
    } catch (error) {
      if (error instanceof Error && /already|duplicate/i.test(error.message)) return () => {
      };
      throw error;
    }
  });
}

		return module.exports;
	}
});
