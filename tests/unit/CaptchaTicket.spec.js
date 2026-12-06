const BOT = { nick: 'TroBot', host: 'services.example.net' };
const OPTIONS = { captchaMode: 'ctcp', captchaSiteId: 'site-key', captchaBot: BOT };

let CaptchaTicket;
let widget;

// Fresh module state and a fake Turnstile for each test
beforeEach(() => {
    jest.resetModules();
    // eslint-disable-next-line global-require
    CaptchaTicket = require('@/libs/CaptchaTicket');

    widget = {};
    window.turnstile = {
        render: jest.fn((el, params) => {
            widget.params = params;
            return 'widget-1';
        }),
        reset: jest.fn(),
    };
});

afterEach(() => {
    delete window.turnstile;
    document.body.innerHTML = '';
});

function flush() {
    return new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
}

function mockClient() {
    return {
        caseCompare: (a, b) => (a || '').toLowerCase() === (b || '').toLowerCase(),
        ctcpResponse: jest.fn(),
    };
}

function fromBot(over = {}) {
    return { nick: 'trobot', hostname: BOT.host, from_server: false, ...over };
}

function ticketReply(ticket, over = {}) {
    return fromBot({ type: 'CAPTCHA', message: 'CAPTCHA TICKET ' + ticket, ...over });
}

async function solve(token) {
    CaptchaTicket.start(OPTIONS);
    await flush();
    widget.params.callback(token);
}

describe('CaptchaTicket', () => {
    it('does nothing outside the ctcp captcha mode', async() => {
        let client = mockClient();
        let options = { ...OPTIONS, captchaMode: undefined };

        CaptchaTicket.start(options);
        await flush();
        CaptchaTicket.onVersionRequest(client, fromBot(), options);

        expect(window.turnstile.render).not.toHaveBeenCalled();
        expect(client.ctcpResponse).not.toHaveBeenCalled();
        expect(CaptchaTicket.onCtcpResponse(client, ticketReply('abc'), options)).toBe(false);
    });

    it('sends the token in chunks to the bot, once', async() => {
        let client = mockClient();
        let token = 'a'.repeat(350) + 'b'.repeat(350) + 'c'.repeat(100);
        await solve(token);

        CaptchaTicket.onVersionRequest(client, fromBot(), OPTIONS);

        expect(client.ctcpResponse.mock.calls).toEqual([
            ['trobot', 'CAPTCHA', '1/3', 'a'.repeat(350)],
            ['trobot', 'CAPTCHA', '2/3', 'b'.repeat(350)],
            ['trobot', 'CAPTCHA', '3/3', 'c'.repeat(100)],
        ]);

        // The token was used: a second request asks for a new one
        client.ctcpResponse.mockClear();
        CaptchaTicket.onVersionRequest(client, fromBot(), OPTIONS);
        await flush();
        expect(client.ctcpResponse).not.toHaveBeenCalled();
        expect(window.turnstile.reset).toHaveBeenCalledWith('widget-1');
    });

    it('never sends the token to someone else', async() => {
        let client = mockClient();
        await solve('secret-token');

        CaptchaTicket.onVersionRequest(client, fromBot({ hostname: 'evil.example.net' }), OPTIONS);
        CaptchaTicket.onVersionRequest(client, fromBot({ nick: 'Someone' }), OPTIONS);
        CaptchaTicket.onVersionRequest(client, fromBot({ from_server: true }), OPTIONS);

        expect(client.ctcpResponse).not.toHaveBeenCalled();
    });

    it('sends the token once solved when the bot asks too early', async() => {
        let client = mockClient();
        CaptchaTicket.start(OPTIONS);
        await flush();

        CaptchaTicket.onVersionRequest(client, fromBot(), OPTIONS);
        expect(client.ctcpResponse).not.toHaveBeenCalled();

        widget.params.callback('late-token');
        expect(client.ctcpResponse).toHaveBeenCalledWith('trobot', 'CAPTCHA', '1/1', 'late-token');
    });

    it('keeps the ticket from the bot and sends it on the next connection', async() => {
        let client = mockClient();
        await solve('token');
        CaptchaTicket.onVersionRequest(client, fromBot(), OPTIONS);

        expect(CaptchaTicket.onCtcpResponse(client, ticketReply('12345.abcdef'), OPTIONS)).toBe(true);

        client.ctcpResponse.mockClear();
        CaptchaTicket.onVersionRequest(client, fromBot(), OPTIONS);
        expect(client.ctcpResponse.mock.calls).toEqual([
            ['trobot', 'CAPTCHA', 'TICKET', '12345.abcdef'],
        ]);
    });

    it('ignores a ticket sent by someone else', async() => {
        let client = mockClient();
        await solve('token');
        CaptchaTicket.onVersionRequest(client, fromBot(), OPTIONS);

        let fake = ticketReply('forged', { hostname: 'evil.example.net' });
        expect(CaptchaTicket.onCtcpResponse(client, fake, OPTIONS)).toBe(false);

        client.ctcpResponse.mockClear();
        CaptchaTicket.onVersionRequest(client, fromBot(), OPTIONS);
        expect(client.ctcpResponse).not.toHaveBeenCalledWith('trobot', 'CAPTCHA', 'TICKET', 'forged');
    });

    it('solves a new captcha when the bot refuses the ticket', async() => {
        let client = mockClient();
        await solve('token');
        CaptchaTicket.onVersionRequest(client, fromBot(), OPTIONS);
        CaptchaTicket.onCtcpResponse(client, ticketReply('old'), OPTIONS);

        client.ctcpResponse.mockClear();
        let retry = fromBot({ type: 'CAPTCHA', message: 'CAPTCHA RETRY' });
        expect(CaptchaTicket.onCtcpResponse(client, retry, OPTIONS)).toBe(true);
        await flush();
        expect(window.turnstile.reset).toHaveBeenCalled();

        widget.params.callback('new-token');
        expect(client.ctcpResponse.mock.calls).toEqual([
            ['trobot', 'CAPTCHA', '1/1', 'new-token'],
        ]);
    });

    it('retries a failed challenge once, then reports the failure', async() => {
        let statuses = [];
        CaptchaTicket.onStatus((s) => statuses.push(s));

        CaptchaTicket.start(OPTIONS);
        await flush();
        expect(widget.params.retry).toBe('never');

        widget.params['error-callback']();
        await flush();
        expect(window.turnstile.reset).toHaveBeenCalledTimes(1);
        expect(CaptchaTicket.getStatus()).toBe('pending');

        widget.params['error-callback']();
        await flush();
        expect(CaptchaTicket.getStatus()).toBe('failed');
        expect(statuses).toEqual(['pending', 'failed']);
    });
});
