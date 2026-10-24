import db from '#db';

const SPAM_WINDOW_MS = 7000;
const SPAM_MAX_MESSAGES = 5;
const REPEAT_LIMIT = 3;

const STICKER_WINDOW_MS = 10000;
const STICKER_MAX = 5;

const trackers = globalThis.__antispamTrackers ??= new Map();

function getTracker(chat, user) {
    const key = `${chat}:${user}`;

    if (!trackers.has(key)) {
        trackers.set(key, {
            timestamps: [],
            lastText: '',
            repeatCount: 0,
            stickerTimestamps: [],
            stickerKeys: []
        });
    }

    return trackers.get(key);
}

async function applyPenalty({ sock, msg, chat, reason }) {
    db.setCreate('chats', msg.chat, 'warnLimit', 3);
    db.setCreate('chats', msg.chat, 'expulsar', 1);
    db.setCreate('chat_users', [msg.chat, msg.sender], 'warnings', []);

    chat = db.getChat(msg.chat) || chat;

    let user = db.getChatUser(msg.chat, msg.sender);
    let warnings = user?.warnings ?? [];

    if (typeof warnings === 'string') {
        try {
            warnings = JSON.parse(warnings);
        } catch {
            warnings = [];
        }
    }

    if (!Array.isArray(warnings)) {
        warnings = [];
    }

    const nowDate = new Date();

    const timestamp = nowDate.toLocaleString('es-CO', {
        timeZone: 'America/Bogota',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    warnings.unshift({
        reason,
        timestamp,
        by: 'Sistema'
    });

    const total = warnings.length;
    const warnLimit = 3;
    db.setChatUser(
        msg.chat,
        msg.sender,
        'warnings',
        warnings
    );

    let message =
        `> ꕥ Se eliminaron mensajes de @${msg.sender.split('@')[0]} por \`Anti-Spam\`.\n` +
        `✿ Advertencias totales \`(${total}/${warnLimit})\``;

    if (total >= warnLimit) {
        try {
            await sock.groupParticipantsUpdate(
                msg.chat,
                [msg.sender],
                'remove'
            );

            db.setChatUser(
                msg.chat,
                msg.sender,
                'warnings',
                []
            );

            message +=
                `\n\n> ❖ El usuario alcanzó las ${warnLimit} advertencias y fue expulsado del grupo.`;

        } catch (e) {
            console.error('[antispam] fallo al expulsar:', e);

            message +=
                `\n\n> ❖ El usuario alcanzó el límite, pero no se pudo expulsar automáticamente.`;
        }
    }

    await sock.reply(
        msg.chat,
        message,
        msg,
        {
            mentions: [msg.sender]
        }
    );
}

export async function before({
    msg,
    sock,
    groupMetadata,
    isAdmins,
    isBotAdmins
}) {
    if (!msg.isGroup || !msg.message) return;
    if (msg.isBot) return;
    if (!groupMetadata) return;

    const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';

    const chat = db.getChat(msg.chat) || {};
    const settings = db.getSettings(botId) || {};

    const isSelf =
        (settings.self ?? false) ||
        (chat.isMute ?? false);

    if (isSelf) return;

    const primaryBotId = chat?.primaryBot;
    const isPrimary =
        !primaryBotId ||
        primaryBotId === botId;

    if (
        !chat?.antispam ||
        isAdmins ||
        !isBotAdmins ||
        !isPrimary
    ) return;

    const now = Date.now();
    const tracker = getTracker(msg.chat, msg.sender);

    // --- Stickers ---
    if (msg.type === 'stickerMessage') {
        tracker.stickerTimestamps.push(now);

        tracker.stickerKeys.push({
            id: msg.key.id,
            participant: msg.key.participant
        });

        const validIdx =
            tracker.stickerTimestamps.findIndex(
                t => now - t < STICKER_WINDOW_MS
            );

        if (validIdx > 0) {
            tracker.stickerTimestamps =
                tracker.stickerTimestamps.slice(validIdx);

            tracker.stickerKeys =
                tracker.stickerKeys.slice(validIdx);
        }

        if (tracker.stickerTimestamps.length > STICKER_MAX) {
            const toDelete = tracker.stickerKeys;

            tracker.stickerTimestamps = [];
            tracker.stickerKeys = [];

            for (const k of toDelete) {
                await sock.sendMessage(msg.chat, {
                    delete: {
                        remoteJid: msg.chat,
                        fromMe: false,
                        id: k.id,
                        participant: k.participant
                    }
                }).catch(() => {});
            }

            await applyPenalty({
                sock,
                msg,
                chat,
                reason: 'Flood de Stickers (AntiSpam)'
            });
        }

        return;
    }

    // --- Texto ---
    if (!msg.text) return;

    tracker.timestamps.push(now);

    tracker.timestamps =
        tracker.timestamps.filter(
            t => now - t < SPAM_WINDOW_MS
        );

    if (tracker.lastText === msg.text) {
        tracker.repeatCount++;
    } else {
        tracker.repeatCount = 1;
        tracker.lastText = msg.text;
    }

    const isFloodByCount =
        tracker.timestamps.length > SPAM_MAX_MESSAGES;

    const isFloodByRepeat =
        tracker.repeatCount >= REPEAT_LIMIT;

    if (!isFloodByCount && !isFloodByRepeat) return;

    tracker.timestamps = [];
    tracker.repeatCount = 0;

    await sock.sendMessage(msg.chat, {
        delete: {
            remoteJid: msg.chat,
            fromMe: false,
            id: msg.key.id,
            participant: msg.key.participant
        }
    }).catch(() => {});

    await applyPenalty({
        sock,
        msg,
        chat,
        reason: 'Flood / Spam (AntiSpam)'
    });
}
