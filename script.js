const STATE_KEY = 'vdo_ninja_config_v2';
const LEGACY_STATE_KEY = 'vdo_ninja_config';
const BASE_URL = 'https://vdo.ninja/';

/**
 * Generates a random unambiguous session password.
 * @param {number} length
 * @returns {string}
 */
function generatePassword(length = 6) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

/**
 * Normalizes a string into a safe VDO.Ninja room/stream ID (ASCII alphanumeric, _, -).
 * @param {string} raw
 * @param {string} fallback
 * @returns {string}
 */
function sanitizeId(raw, fallback = 'MyStudio') {
    const cleaned = (raw || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 50);

    return cleaned || fallback;
}

/**
 * Normalizes a buffer value in milliseconds to [0, 4000], or null if unset/invalid.
 * @param {string|number} rawBuffer
 * @returns {string|null}
 */
function normalizeBuffer(rawBuffer) {
    if (rawBuffer === '' || rawBuffer === null || rawBuffer === undefined) {
        return null;
    }
    const parsed = Number(rawBuffer);
    if (Number.isNaN(parsed) || parsed < 0) {
        return null;
    }
    return String(Math.min(4000, Math.max(0, Math.round(parsed))));
}

/**
 * Builds Host and Guest VDO.Ninja URLs from the current generator state.
 * @param {object} state
 * @returns {{ hostUrl: string, guestUrl: string, isListenOnly: boolean, roomId: string }}
 */
function buildUrls(state) {
    const roomId = sanitizeId(state.roomName, 'MyStudio');
    const hostPushId = `${roomId}_Host`;
    const hostLabel = (state.roomName || '').trim() || 'MyStudio';
    const guestLabel = (state.clientLabel || '').trim() || 'CLIENTE';
    const audioBitrate = String(state.audioBitrate || '256');
    const talkbackBitrate = String(state.talkbackBitrate || '48');
    const bufferVal = normalizeBuffer(state.buffer);

    // 1. Host URL (Studio publisher)
    // stereo=3 applies pro-audio/stereo ONLY outbound (disables AEC/denoise/AGC on DAW feed).
    // Screen sharing stays always ready via ssb=1 + detail hint without needing a separate link.
    const hostParams = new URLSearchParams();
    hostParams.append('room', roomId);
    hostParams.append('password', state.password);
    hostParams.append('push', hostPushId);
    hostParams.append('stereo', '3');
    hostParams.append('oab', audioBitrate);

    if (!state.hostCamera) {
        hostParams.append('videomute', '1');
    }
    hostParams.append('ssb', '1');
    hostParams.append('screensharequality', '-1');
    hostParams.append('screensharecontenthint', 'detail');

    const audioDevice = (state.hostAudioDevice || '').trim();
    if (audioDevice) {
        hostParams.append('audiodevice', audioDevice.replace(/\s+/g, '_'));
    }
    if (state.sampleRate === '48000') {
        hostParams.append('micsamplerate', '48000');
    }

    hostParams.append('label', hostLabel);
    if (state.hostAutostart) {
        hostParams.append('autostart', '1');
    }

    // 2. Guest URL (Listener or active participant)
    // stereo=2 applies pro-audio/stereo ONLY inbound so the guest hears HQ stereo
    // while keeping AEC/denoise intact on their mono talkback mic.
    const isListenOnly = !state.guestMic && !state.guestCamera;
    const guestParams = new URLSearchParams();
    guestParams.append('room', roomId);
    guestParams.append('password', state.password);

    if (isListenOnly) {
        guestParams.append('scene', '0');
        guestParams.append('stereo', '2');
        guestParams.append('audiobitrate', audioBitrate);
        if (bufferVal !== null) {
            guestParams.append('buffer', bufferVal);
        }
        guestParams.append('screensharecontenthint', 'detail');
        if (state.sampleRate === '48000') {
            guestParams.append('samplerate', '48000');
        }
    } else {
        guestParams.append('label', guestLabel);
        guestParams.append('stereo', '2');
        guestParams.append('audiobitrate', audioBitrate);

        if (state.guestMic) {
            guestParams.append('oab', talkbackBitrate);
        } else {
            guestParams.append('audiodevice', '0');
        }

        if (!state.guestCamera) {
            guestParams.append('videodevice', '0');
        }
        if (bufferVal !== null) {
            guestParams.append('buffer', bufferVal);
        }
        guestParams.append('screensharecontenthint', 'detail');
        if (state.sampleRate === '48000') {
            guestParams.append('samplerate', '48000');
        }
        guestParams.append('autostart', '1');
    }

    return {
        hostUrl: `${BASE_URL}?${hostParams.toString()}`,
        guestUrl: `${BASE_URL}?${guestParams.toString()}`,
        isListenOnly,
        roomId
    };
}

function getElements() {
    return {
        roomName: document.getElementById('roomName'),
        sessionPassword: document.getElementById('sessionPassword'),
        clientLabel: document.getElementById('clientLabel'),
        btnNewSession: document.getElementById('btnNewSession'),
        audioBitrate: document.getElementById('audioBitrate'),
        buffer: document.getElementById('buffer'),
        hostCamera: document.getElementById('hostCamera'),
        guestMic: document.getElementById('guestMic'),
        guestCamera: document.getElementById('guestCamera'),
        talkbackBitrate: document.getElementById('talkbackBitrate'),
        sampleRate: document.getElementById('sampleRate'),
        hostAudioDevice: document.getElementById('hostAudioDevice'),
        hostAutostart: document.getElementById('hostAutostart'),
        hostBadge: document.getElementById('hostBadge'),
        guestBadge: document.getElementById('guestBadge'),
        hostLink: document.getElementById('hostLink'),
        guestLink: document.getElementById('guestLink'),
        openHostLink: document.getElementById('openHostLink'),
        copyButtons: document.querySelectorAll('.btn-copy')
    };
}

function readState(els) {
    return {
        roomName: els.roomName.value,
        password: els.sessionPassword.value.trim(),
        clientLabel: els.clientLabel.value,
        audioBitrate: els.audioBitrate.value,
        buffer: els.buffer.value,
        hostCamera: els.hostCamera.checked,
        guestMic: els.guestMic.checked,
        guestCamera: els.guestCamera.checked,
        talkbackBitrate: els.talkbackBitrate.value,
        sampleRate: els.sampleRate.value,
        hostAudioDevice: els.hostAudioDevice.value,
        hostAutostart: els.hostAutostart.checked
    };
}

function updateSummaryUI(els, state, isListenOnly) {
    els.hostBadge.textContent = `${state.audioBitrate}k Estéreo · ${state.hostCamera ? 'Cámara' : 'Cámara off'}`;

    if (isListenOnly) {
        els.guestBadge.textContent = `Solo escucha · ${state.audioBitrate}k Estéreo · Sin mic/cámara`;
    } else {
        const guestParts = [`Recibe ${state.audioBitrate}k Estéreo`];
        guestParts.push(state.guestMic ? `Talkback ${state.talkbackBitrate}k mono` : 'Sin mic');
        guestParts.push(state.guestCamera ? 'Cámara' : 'Sin cámara');
        els.guestBadge.textContent = guestParts.join(' · ');
    }
}

function setSelectIfValid(selectEl, value) {
    if (value === undefined || value === null) return;
    const strVal = String(value);
    const exists = Array.from(selectEl.options).some((opt) => opt.value === strVal);
    if (exists) {
        selectEl.value = strVal;
    }
}

function saveConfig(state) {
    const persisted = {
        roomName: state.roomName,
        clientLabel: state.clientLabel,
        audioBitrate: state.audioBitrate,
        buffer: state.buffer,
        hostCamera: state.hostCamera,
        guestMic: state.guestMic,
        guestCamera: state.guestCamera,
        talkbackBitrate: state.talkbackBitrate,
        sampleRate: state.sampleRate,
        hostAudioDevice: state.hostAudioDevice,
        hostAutostart: state.hostAutostart
    };
    localStorage.setItem(STATE_KEY, JSON.stringify(persisted));
}

function loadConfig(els) {
    try {
        const saved = localStorage.getItem(STATE_KEY);
        if (saved) {
            const config = JSON.parse(saved);
            if (typeof config.roomName === 'string') els.roomName.value = config.roomName;
            if (typeof config.clientLabel === 'string') els.clientLabel.value = config.clientLabel;
            setSelectIfValid(els.audioBitrate, config.audioBitrate);
            if (config.buffer !== undefined && config.buffer !== null) els.buffer.value = String(config.buffer);
            if (typeof config.hostCamera === 'boolean') els.hostCamera.checked = config.hostCamera;
            if (typeof config.guestMic === 'boolean') els.guestMic.checked = config.guestMic;
            if (typeof config.guestCamera === 'boolean') els.guestCamera.checked = config.guestCamera;
            setSelectIfValid(els.talkbackBitrate, config.talkbackBitrate);
            setSelectIfValid(els.sampleRate, config.sampleRate);
            if (typeof config.hostAudioDevice === 'string') els.hostAudioDevice.value = config.hostAudioDevice;
            if (typeof config.hostAutostart === 'boolean') els.hostAutostart.checked = config.hostAutostart;
            return;
        }

        const legacy = localStorage.getItem(LEGACY_STATE_KEY);
        if (legacy) {
            const legacyConfig = JSON.parse(legacy);
            if (typeof legacyConfig.roomName === 'string') els.roomName.value = legacyConfig.roomName;
            if (typeof legacyConfig.clientLabel === 'string') els.clientLabel.value = legacyConfig.clientLabel;
        }
    } catch {
        // Ignore malformed localStorage entries and stick to defaults.
    }
}

async function copyToClipboard(input) {
    const value = input.value;
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(value);
            return true;
        } catch {
            // Fall through to legacy selection copy.
        }
    }
    input.select();
    input.setSelectionRange(0, 99999);
    return document.execCommand('copy');
}

function init() {
    const els = getElements();
    loadConfig(els);

    if (!els.sessionPassword.value) {
        els.sessionPassword.value = generatePassword();
    }

    const updateLinks = () => {
        const state = readState(els);

        if (!state.password) {
            els.hostLink.value = 'Generando...';
            els.guestLink.value = 'Generando...';
            els.openHostLink.href = '#';
            return;
        }

        const { hostUrl, guestUrl, isListenOnly } = buildUrls(state);
        els.hostLink.value = hostUrl;
        els.guestLink.value = guestUrl;
        els.openHostLink.href = hostUrl;

        updateSummaryUI(els, state, isListenOnly);
        saveConfig(state);
    };

    updateLinks();

    const inputs = [
        els.roomName,
        els.clientLabel,
        els.audioBitrate,
        els.buffer,
        els.hostCamera,
        els.guestMic,
        els.guestCamera,
        els.talkbackBitrate,
        els.sampleRate,
        els.hostAudioDevice,
        els.hostAutostart
    ];

    inputs.forEach((input) => {
        input.addEventListener('input', updateLinks);
        input.addEventListener('change', updateLinks);
    });

    els.btnNewSession.addEventListener('click', () => {
        els.sessionPassword.value = generatePassword();
        updateLinks();
    });

    els.copyButtons.forEach((btn) => {
        btn.addEventListener('click', async () => {
            const targetId = btn.getAttribute('data-target');
            const input = document.getElementById(targetId);
            if (!input) return;

            const copied = await copyToClipboard(input);
            if (!copied) return;

            const originalText = btn.textContent;
            btn.textContent = '¡Copiado!';
            setTimeout(() => {
                btn.textContent = originalText;
            }, 2000);
        });
    });
}

if (typeof document !== 'undefined') {
    init();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { buildUrls, sanitizeId };
}
