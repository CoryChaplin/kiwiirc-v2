<template>
    <div class="kiwi-typinguserslist">
        <span
            v-for="(user, idx) in typingUsers"
            :key="user.id"
            :style="{ color: userColour(user) }"
        >
            {{ user.nick }}{{ typingUsers.length - 1 > idx ? ',' : '' }}
        </span><span v-if="typingUsers.length > 0" class="kiwi-typing" />
    </div>
</template>
<script>
'kiwi public';

import TypingStatusIndicator from './TypingStatusIndicator';

export default {
    components: {
        TypingStatusIndicator,
    },
    props: ['buffer'],
    computed: {
        typingUsers() {
            // Only goes through the users typing somewhere, not through every user of the
            // channel: big channels would be scanned again on every join or part
            const network = this.buffer.getNetwork();
            const myNick = network.nick.toUpperCase();
            const bufferName = this.buffer.name.toUpperCase();
            return Array.from(network.typingUsers).filter((user) => {
                const nick = user.nick.toUpperCase();
                // In a query, only the other side. In a channel, only users still in it
                const inBuffer = this.buffer.isQuery() ?
                    nick === bufferName :
                    this.buffer.users[nick] === user;
                return nick !== myNick && inBuffer && user.typingStatus(bufferName).status;
            });
        },
    },
    methods: {
        userColour(user) {
            return user && this.buffer.setting('colour_nicknames_in_messages') ? user.getColour() : '';
        },
    },
};
</script>
<style>

.kiwi-typinguserslist {
    position: absolute;
    top: -24px;
    background: var(--brand-default-bg);
    font-size: 0.9em;
    overflow: hidden;
    max-height: 23px;
}

</style>
