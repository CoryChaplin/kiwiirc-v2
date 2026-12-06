'kiwi public';

/**
 * Captcha verified by an IRC bot ("ctcp" captcha mode).
 *
 * The welcome screen solves a captcha (Cloudflare Turnstile, ideally in invisible mode)
 * before connecting. Once connected, when the bot named in startupOptions.captchaBot
 * sends its CTCP VERSION request, we answer it as usual and then send the token in
 * CTCP replies, split into chunks so each line fits in an IRC message:
 *     NOTICE <bot> :\x01CAPTCHA <i>/<n> <chunk>\x01
 * The bot verifies the token with the captcha provider and answers with a ticket:
 *     NOTICE <us> :\x01CAPTCHA TICKET <ticket>\x01
 * The ticket is kept in memory only, so it lasts until the page is reloaded. Later
 * connections send it instead of a new token:
 *     NOTICE <bot> :\x01CAPTCHA TICKET <ticket>\x01
 * If the bot refuses the ticket it replies "CAPTCHA RETRY" and we solve a new captcha.
 *
 * The widget lives in a container attached to the document rather than inside a
 * component, because the welcome screen is destroyed once connected and a new token
 * may be needed later on (reconnection without ticket, ticket refused).
 *
 * Nothing here runs unless startupOptions.captchaMode is 'ctcp'.
 */

import Logger from '@/libs/Logger';

const log = Logger.namespace('CaptchaTicket');

// Leaves room for the prefix the server adds when relaying the line
const CHUNK_SIZE = 350;
// How many times a failed challenge is retried before giving up
const MAX_RETRIES = 1;
const LOADED_CALLBACK = 'kiwiCaptchaTicketLoaded';

let token = '';
let ticket = '';
// 'idle', 'pending', 'ready' or 'failed'
let status = 'idle';
let retries = 0;
let widgetId = null;
let scriptPromise = null;
let listeners = [];
// Sends waiting for a token: [{ client, nick }]
let waitingSends = [];

export function isEnabled(options) {
    return !!options && options.captchaMode === 'ctcp';
}

export function getStatus() {
    return status;
}

/**
 * Listen for status changes. Returns a function that removes the listener.
 */
export function onStatus(fn) {
    listeners.push(fn);
    return () => {
        listeners = listeners.filter((l) => l !== fn);
    };
}

/**
 * Make sure a captcha is solved or being solved, unless we already have a ticket.
 */
export function start(options) {
    if (!isEnabled(options)) {
        return;
    }
    if (ticket || token) {
        setStatus('ready');
        return;
    }
    if (status === 'pending') {
        return;
    }

    retries = 0;
    challenge(options);
}

/**
 * Called after we answered a CTCP VERSION request. Sends the ticket or the token
 * to the bot if the request came from it.
 */
export function onVersionRequest(client, event, options) {
    if (!isEnabled(options) || event.from_server || !isBot(client, event, options)) {
        return;
    }

    if (ticket) {
        client.ctcpResponse(event.nick, 'CAPTCHA', 'TICKET', ticket);
        return;
    }

    sendTokenWhenReady(client, event.nick, options);
}

/**
 * Called for every CTCP reply. Returns true if it was a captcha message from the bot,
 * which should then not be shown to the user.
 */
export function onCtcpResponse(client, event, options) {
    if (!isEnabled(options) || event.type !== 'CAPTCHA' || !isBot(client, event, options)) {
        return false;
    }

    let params = event.message.split(' ');
    let subcommand = (params[1] || '').toUpperCase();

    if (subcommand === 'TICKET' && params[2]) {
        ticket = params[2];
        setStatus('ready');
    } else if (subcommand === 'RETRY') {
        log('bot refused our ticket or token, solving a new captcha');
        ticket = '';
        token = '';
        sendTokenWhenReady(client, event.nick, options);
    }

    return true;
}

function isBot(client, event, options) {
    let bot = options.captchaBot || {};
    if (!bot.nick || !bot.host || !event.nick || !event.hostname) {
        return false;
    }

    return client.caseCompare(event.nick, bot.nick) &&
        event.hostname.toLowerCase() === bot.host.toLowerCase();
}

function sendTokenWhenReady(client, nick, options) {
    if (token) {
        sendToken(client, nick);
        return;
    }

    waitingSends.push({ client, nick });
    if (status !== 'pending') {
        retries = 0;
        challenge(options);
    }
}

function sendToken(client, nick) {
    let count = Math.ceil(token.length / CHUNK_SIZE);
    for (let i = 0; i < count; i++) {
        let chunk = token.substr(i * CHUNK_SIZE, CHUNK_SIZE);
        client.ctcpResponse(nick, 'CAPTCHA', (i + 1) + '/' + count, chunk);
    }

    // A token can only be verified once
    token = '';
}

function setStatus(newStatus) {
    if (status === newStatus) {
        return;
    }
    status = newStatus;
    listeners.forEach((fn) => fn(status));
}

function getProvider() {
    return window.grecaptcha ?? window.turnstile ?? window.hcaptcha;
}

function loadScript(options) {
    if (scriptPromise) {
        return scriptPromise;
    }

    scriptPromise = new Promise((resolve, reject) => {
        if (getProvider()) {
            resolve();
            return;
        }

        let url;
        try {
            url = new URL(options.captchaUrl || options.recaptchaUrl || 'https://www.google.com/recaptcha/api.js');
        } catch (error) {
            reject(error);
            return;
        }
        url.searchParams.set('onload', LOADED_CALLBACK);
        url.searchParams.set('render', 'explicit');

        window[LOADED_CALLBACK] = () => resolve();

        let scr = document.createElement('script');
        scr.src = url.toString();
        scr.defer = true;
        scr.onerror = () => reject(new Error('failed to load ' + url.origin));
        document.head.appendChild(scr);
    });

    // Allow a later attempt if loading failed
    scriptPromise.catch(() => {
        scriptPromise = null;
    });

    return scriptPromise;
}

function challenge(options) {
    setStatus('pending');

    loadScript(options).then(() => {
        let provider = getProvider();
        if (widgetId !== null) {
            provider.reset(widgetId);
            return;
        }

        let container = document.createElement('div');
        container.className = 'kiwi-captcha-ticket';
        document.body.appendChild(container);

        let params = {
            'sitekey': options.captchaSiteId || options.recaptchaSiteId || '',
            'callback': onSolved,
            'expired-callback': onExpired,
            'error-callback': () => onError(options),
        };
        if (provider === window.turnstile) {
            // We do our own retry so we can tell the user when it keeps failing
            params.retry = 'never';
            params['refresh-expired'] = 'auto';
        }
        widgetId = provider.render(container, params);
    }).catch((error) => {
        log.error('failed to load the captcha', error);
        fail();
    });
}

function onSolved(newToken) {
    token = newToken;
    retries = 0;
    setStatus('ready');

    let sends = waitingSends;
    waitingSends = [];
    sends.forEach((send) => {
        if (token) {
            sendToken(send.client, send.nick);
        }
    });
}

function onExpired() {
    token = '';
    if (!ticket) {
        // Turnstile renews the token itself and calls onSolved again
        setStatus('pending');
    }
}

function onError(options) {
    if (retries < MAX_RETRIES) {
        retries++;
        log('captcha challenge failed, retrying');
        challenge(options);
    } else {
        log.error('captcha challenge failed');
        fail();
    }

    // Tells Turnstile the error was handled
    return true;
}

function fail() {
    token = '';
    waitingSends = [];
    setStatus('failed');
}
