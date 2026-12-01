<template>
    <div
        :class="{
            'kiwi-nicklist--filtering': userFilterVisible,
            'kiwi-nicklist--avatars': shouldShowAvatars,
        }"
        class="kiwi-nicklist"
    >
        <div class="kiwi-nicklist-filter" @click="toggleUserFilter">
            <div class="kiwi-nicklist-usercount">
                {{
                    userFilterVisible
                        ? sortedUsers.length
                        : $t('person', { count: sortedUsers.length })
                }}
            </div>
            <input
                ref="user_filter"
                v-model="userFilter"
                :placeholder="$t('filter_users')"
                @click.stop
                @blur="onFilterBlur"
            >
            <i class="fa fa-search" aria-hidden="true" />
            <div class="kiwi-nicklist-usercount-width">
                {{ allUsersCount }}
            </div>
        </div>
        <!--
            A new scroller for each buffer: after a jump (restoring a buffer's position), its rows
            for the previous range stay in place until a continuous update, and switching to a
            small buffer showed them over the new rows
        -->
        <RecycleScroller
            :key="buffer.id"
            ref="scroller"
            :items="sortedUsers"
            :item-size="itemSize"
            :key-field="'id'"
            class="kiwi-nicklist-users"
            @scroll.native.passive="onScroll"
            @hook:mounted="onScrollerMounted"
        >
            <template #default="{ item }">
                <nicklist-user :key="item.id" :user="item" :nicklist="self" :network="network" />
            </template>
        </RecycleScroller>
    </div>
</template>

<script>
'kiwi public';

import Logger from '@/libs/Logger';
import * as Misc from '@/helpers/Misc';

import NicklistUser from './NicklistUser';

const log = Logger.namespace('Nicklist');

// Above this many joins/parts/changes at once (netsplit, reconnect), sorting the whole list again
// is cheaper than inserting each user
const MAX_INCREMENTAL_CHANGES = 200;

// Where the nicklist of each buffer was scrolled to (buffer id -> anchor, see captureAnchor), so
// that coming back to a buffer shows the same users
const savedPositions = new Map();

// Sort order: highest prefix first, then (if nicklistGroupAway) present before away, then nick
function compareEntries(a, b) {
    return (a.rank - b.rank) || (a.away - b.away) || Misc.strCompare(a.key, b.key);
}

export default {
    components: {
        NicklistUser,
    },
    props: ['network', 'buffer', 'sidebarState'],
    data() {
        return {
            self: this,
            userFilter: '',
            userFilterVisible: false,
            // Bumped when the sorted list changes. The list itself is not reactive: see syncUsers()
            listVersion: 0,
        };
    },
    computed: {
        sortedUsers() {
            // eslint-disable-next-line no-unused-expressions
            this.listVersion;
            return this.sorted.list.map((entry) => entry.user);
        },
        allUsersCount() {
            return Object.keys(this.buffer.users).length;
        },
        shouldShowAvatars() {
            return this.buffer.setting('nicklist_avatars');
        },
        // Height of a row in px. All rows have this height: a row's offset is index * itemSize
        itemSize() {
            return this.shouldShowAvatars ? 38 : 26;
        },
        useColouredNicks() {
            return this.buffer.setting('coloured_nicklist');
        },
    },
    created() {
        // The sorted users, kept up to date incrementally. Sorting a big channel again on every
        // join or part took ~16 ms for 3000 users (mostly Intl.Collator comparisons), plus a
        // reactive getter call for each user property every comparison read.
        // list: entries { user, key, rank, away, stamp } in display order. entries: user -> entry
        // Set outside data() so that Vue does not observe it
        this.sorted = { list: [], entries: new Map(), signature: '', stamp: 0 };
        // The list's scroll offset at its last scroll event, see scrollOffset()
        this.lastScrollTop = 0;
        this.resetUsers();
        // Created before the render watcher, so it runs first in a flush: captureAnchor() sees
        // the list as it is on screen
        this.$watch(() => this.trackUsers(), () => this.syncUsers());
    },
    beforeDestroy() {
        // The sidebar shows something else or closes
        this.savePosition();
    },
    methods: {
        // Reads everything the order depends on, so that the watcher set in created() runs
        // syncUsers() when a user joins, leaves, or changes nick, channel modes or away status
        trackUsers() {
            // Reading buffer.users depends on its keys ($set / $delete, or the object being
            // replaced by a batch of joins), then each user's modes and away status
            const bufferId = this.buffer.id;
            const groupAway = this.$state.setting('nicklistGroupAway');
            const users = this.buffer.users;
            let tracked = this.userFilter.length;
            Object.keys(users).forEach((key) => {
                const user = users[key];
                const userBuffer = user.buffers[bufferId];
                if (userBuffer) {
                    tracked += userBuffer.modes.length;
                }
                if (groupAway && user.away) {
                    tracked++;
                }
            });
            // A new object each time, so that every change runs the watcher callback
            return { tracked };
        },
        // What the whole order depends on: when it changes, the list is sorted again
        sortSignature() {
            const prefixes = this.network.ircClient.network.options.PREFIX;
            return [
                this.buffer.id,
                this.userFilter.toUpperCase(),
                this.$state.setting('nicklistGroupAway') ? 1 : 0,
                prefixes.map((prefix) => prefix.mode).join(''),
            ].join('|');
        },
        // Position of the user's highest prefix in the network PREFIX list, or after all known
        // prefixes for unknown modes, or last without modes
        rankOf(user) {
            const s = this.sorted;
            const userBuffer = user.buffers[s.bufferId];
            if (!userBuffer) {
                log.error('Nicklist: user does not have the buffer in its list!', user.nick, user.buffers);
                return s.noModeRank;
            }
            if (userBuffer.modes.length === 0) {
                return s.noModeRank;
            }
            let rank = s.noModeRank - 1;
            userBuffer.modes.forEach((mode) => {
                const order = s.prefixOrders[mode];
                if (order !== undefined && order < rank) {
                    rank = order;
                }
            });
            return rank;
        },
        makeEntry(user, key) {
            const away = this.sorted.groupAway && user.away ? 1 : 0;
            return { user, key, rank: this.rankOf(user), away, stamp: this.sorted.stamp };
        },
        resetUsers() {
            const s = this.sorted;
            const prefixes = this.network.ircClient.network.options.PREFIX;
            s.signature = this.sortSignature();
            s.bufferId = this.buffer.id;
            s.filter = this.userFilter.toUpperCase();
            s.groupAway = !!this.$state.setting('nicklistGroupAway');
            s.prefixOrders = Object.create(null);
            prefixes.forEach((prefix, idx) => {
                s.prefixOrders[prefix.mode] = idx;
            });
            s.noModeRank = prefixes.length + 1;

            const users = this.buffer.users;
            const list = [];
            s.entries = new Map();
            Object.keys(users).forEach((key) => {
                if (s.filter && key.indexOf(s.filter) === -1) {
                    return;
                }
                const entry = this.makeEntry(users[key], key);
                s.entries.set(entry.user, entry);
                list.push(entry);
            });
            s.list = list.sort(compareEntries);
            this.listVersion++;
        },
        // Applies joins, parts and changes to the sorted list: each changed user is removed and
        // inserted again at its place, instead of sorting the whole list
        syncUsers() {
            const s = this.sorted;
            if (this.sortSignature() !== s.signature) {
                // The scroller of the new buffer restores its position when it mounts
                if (s.bufferId !== this.buffer.id) {
                    this.savePosition();
                }
                this.resetUsers();
                return;
            }

            const users = this.buffer.users;
            const stale = new Set();
            const added = [];
            // Entries still in the channel get the new stamp, the others have left
            s.stamp++;
            Object.keys(users).forEach((key) => {
                if (s.filter && key.indexOf(s.filter) === -1) {
                    return;
                }
                const user = users[key];
                const current = s.entries.get(user);
                if (current) {
                    current.stamp = s.stamp;
                    const away = s.groupAway && user.away ? 1 : 0;
                    const unchanged = current.key === key &&
                        current.away === away &&
                        current.rank === this.rankOf(user);
                    if (unchanged) {
                        return;
                    }
                    stale.add(current);
                }
                added.push(this.makeEntry(user, key));
            });
            s.entries.forEach((entry) => {
                if (entry.stamp !== s.stamp) {
                    stale.add(entry);
                }
            });
            if (stale.size === 0 && added.length === 0) {
                return;
            }

            const anchor = this.captureAnchor(stale);
            if (stale.size + added.length > MAX_INCREMENTAL_CHANGES) {
                this.resetUsers();
            } else {
                if (stale.size > 0) {
                    s.list = s.list.filter((entry) => !stale.has(entry));
                    stale.forEach((entry) => s.entries.delete(entry.user));
                }
                added.forEach((entry) => {
                    // Binary search for the first entry that sorts after this one
                    let low = 0;
                    let high = s.list.length;
                    while (low < high) {
                        const middle = Math.floor((low + high) / 2);
                        if (compareEntries(s.list[middle], entry) <= 0) {
                            low = middle + 1;
                        } else {
                            high = middle;
                        }
                    }
                    s.list.splice(low, 0, entry);
                    s.entries.set(entry.user, entry);
                });
                this.listVersion++;
            }
            this.restoreAnchor(anchor);
        },
        // The user shown at the top of the list, and how far it is scrolled past its row. Joins
        // and parts above it would otherwise shift every visible row up or down
        captureAnchor(stale) {
            const offset = this.scrollOffset();
            // At the very top, let new users (ops joining...) show instead of keeping the position
            if (offset <= 0) {
                return null;
            }
            const size = this.itemSize;
            const list = this.sorted.list;
            for (let i = Math.floor(offset / size); i < list.length; i++) {
                if (!stale.has(list[i])) {
                    return { user: list[i].user, shift: offset - i * size, offset };
                }
            }
            return null;
        },
        // How far the list is scrolled. When the sidebar closes, Vue 2 takes the list out of the
        // page before beforeDestroy runs, and a detached element reads 0: the offset seen at the
        // last scroll event is used instead
        scrollOffset() {
            const scroller = this.$refs.scroller;
            if (scroller && scroller.$el.isConnected) {
                return scroller.$el.scrollTop;
            }
            return this.lastScrollTop;
        },
        onScroll(event) {
            this.lastScrollTop = event.target.scrollTop;
        },
        // A scroller is mounted with the nicklist, then for each buffer (see its key)
        onScrollerMounted() {
            this.lastScrollTop = 0;
            // RecycleScroller sets its height in a $nextTick of its own mount, then renders it:
            // wait for that, or scrolling down would be clamped to 0
            this.$nextTick(() => this.restorePosition());
        },
        // Scrolls so that the anchor user stays where it was on screen. Runs after the render, so
        // that the scroller has its new height, and before the browser paints
        restoreAnchor(anchor) {
            if (!anchor) {
                return;
            }
            this.$nextTick(() => {
                const scroller = this.$refs.scroller;
                if (!scroller) {
                    return;
                }
                const entry = this.sorted.entries.get(anchor.user);
                const index = entry ? this.sorted.list.indexOf(entry) : -1;
                // The anchor user left meanwhile: the same scroll offset is the closest
                const offset = index === -1 ?
                    anchor.offset :
                    index * this.itemSize + anchor.shift;
                if (Math.abs(offset - scroller.$el.scrollTop) >= 1) {
                    scroller.scrollToPosition(offset);
                }
            });
        },
        // Remembers which users this buffer's nicklist shows (sorted.bufferId: the list may
        // already have the props of the next buffer)
        savePosition() {
            const anchor = this.captureAnchor(new Set());
            if (anchor) {
                savedPositions.set(this.sorted.bufferId, anchor);
            } else {
                savedPositions.delete(this.sorted.bufferId);
            }
        },
        // Shows the users seen last time in this buffer, or the top of the list
        restorePosition() {
            const anchor = savedPositions.get(this.buffer.id);
            if (anchor) {
                this.restoreAnchor(anchor);
                return;
            }
            this.$nextTick(() => {
                const scroller = this.$refs.scroller;
                if (scroller && scroller.$el.scrollTop > 0) {
                    scroller.scrollToPosition(0);
                }
            });
        },
        openQuery(user) {
            const buffer = this.$state.addBuffer(this.buffer.networkid, user.nick);
            this.$state.setActiveBuffer(buffer.networkid, buffer.name);
            if (this.$state.ui.is_narrow) {
                this.sidebarState.close();
            }
        },
        openUserbox(user) {
            this.$state.$emit('userbox.show', user, {
                buffer: this.buffer,
            });
        },
        toggleUserFilter() {
            this.userFilterVisible = !this.userFilterVisible;
            if (this.userFilterVisible) {
                this.$nextTick(() => this.$refs.user_filter.focus());
            } else {
                this.userFilter = '';
            }
        },
        onFilterBlur() {
            if (!this.userFilter.trim()) {
                this.userFilter = '';
                this.userFilterVisible = false;
            }
        },
        userMode(user) {
            return this.buffer.userMode(user);
        },
        userModePrefix(user) {
            return this.buffer.userModePrefix(user);
        },
    },
};
</script>

<style lang="less">
// Adjust the sidebars width when this nicklist is in view
.kiwi-container .kiwi-sidebar.kiwi-sidebar-section-nicklist {
    width: 250px;
    max-width: 250px;

    @media screen and (max-width: 769px) {
        width: 100%;
        max-width: 300px;
    }
}

.kiwi-nicklist {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    overflow: hidden;
}

.kiwi-nicklist-filter {
    box-sizing: border-box;
    display: grid;
    grid-template-rows: 100% 0;
    grid-template-columns: max-content auto max-content;
    align-items: center;
    width: 100%;
    cursor: pointer;
    min-height: 42px;
    padding: 0 12px;
    border-bottom: 1px solid;

    > div {
        overflow: hidden;
        font-weight: 600;
        white-space: nowrap;
    }

    .kiwi-nicklist-usercount {
        grid-column: span 2;

        .kiwi-nicklist--filtering & {
            grid-column: span 1;
        }
    }

    input {
        box-sizing: border-box;
        display: none;
        width: 100%;
        height: 100%;
        padding: 0 8px;
        font-weight: normal;
        background: none;
        border: none;
        outline: 0;

        .kiwi-nicklist--filtering & {
            display: block;
        }
    }

    .fa-search {
        font-size: 1.2em;
        opacity: 0.3;
        transition: opacity 0.3s;

        &:hover,
        .kiwi-nicklist--filtering & {
            opacity: 1;
        }
    }

    .kiwi-nicklist-usercount-width {
        height: 0;
        visibility: hidden;
    }
}

.kiwi-nicklist-users {
    flex: 1;
    width: 100%;
    padding: 4px 0;
    overflow: hidden scroll;
    scrollbar-width: thin;
    scrollbar-color: var(--comp-scroller-fg, #cdcdcd) var(--comp-scroller-bg, #f0f0f0);

    &::-webkit-scrollbar {
        width: 8px;
    }

    &::-webkit-scrollbar-thumb {
        background-color: var(--comp-scroller-fg, #cdcdcd);
    }

    &::-webkit-scrollbar-track {
        background-color: var(--comp-scroller-bg, #f0f0f0);
    }
}
</style>
