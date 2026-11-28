import { computed } from 'vue';
import state from '@/libs/state';

function setup() {
    const s = state.create();
    const network = s.addNetwork('Net', 'me', {});
    const user = s.addUser(network, { nick: 'Alice' });
    return { network, user };
}

describe('typing status', () => {
    afterEach(() => jest.useRealTimers());

    it('updates computeds that read it', () => {
        const { user } = setup();
        const status = computed(() => user.typingStatus('#chan').status);
        expect(status.value).toBe('');

        user.typingStatus('#Chan', 'active');
        expect(status.value).toBe('active');
        user.typingStatus('#chan', 'paused');
        expect(status.value).toBe('paused');
        user.typingStatus('#chan', 'done');
        expect(status.value).toBe('');
    });

    it('lists the users typing somewhere on their network', () => {
        const { network, user } = setup();
        const typing = computed(() => Array.from(network.typingUsers));

        user.typingStatus('#a', 'active');
        user.typingStatus('#b', 'active');
        expect(typing.value).toEqual([user]);
        user.typingStatus('#a', 'done');
        expect(typing.value).toEqual([user]);
        user.typingStatus('#b', 'done');
        expect(typing.value).toEqual([]);
    });

    it('ignores done for a user who is not typing', () => {
        const { network, user } = setup();
        user.typingStatus('#a', 'done');
        expect(user.typingState).toEqual({});
        expect(network.typingUsers.size).toBe(0);
    });

    it('expires when no further typing status arrives', () => {
        jest.useFakeTimers();
        const { network, user } = setup();
        user.typingStatus('#a', 'active');
        jest.advanceTimersByTime(4000);
        // Still typing: the timeout starts again
        user.typingStatus('#a', 'active');
        jest.advanceTimersByTime(4000);
        expect(user.typingStatus('#a').status).toBe('active');
        jest.advanceTimersByTime(3000);
        expect(user.typingStatus('#a').status).toBe('');
        expect(network.typingUsers.size).toBe(0);
    });
});
