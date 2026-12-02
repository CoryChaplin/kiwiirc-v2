<template>
    <div
        class="kiwi-lazyembed"
        :class="{ 'kiwi-lazyembed--pending': !isVisible }"
    >
        <slot v-if="isVisible" />
    </div>
</template>

<script>
'kiwi public';

// Distance outside the message list within which a preview starts loading, so it is
// usually ready by the time it scrolls into view
const ROOT_MARGIN = '300px 0px';

// Renders its content (an inline link preview) only once it comes near the visible part of
// the message list. Mounting every preview of a buffer at once loads all their iframes in
// parallel and resizes the list many times while it opens. Once shown, the content stays
// mounted so scrolling away and back does not reload it.
export default {
    data() {
        return {
            isVisible: false,
        };
    },
    mounted() {
        if (typeof window.IntersectionObserver !== 'function') {
            this.isVisible = true;
            return;
        }

        // Use the scrolling message list as the root rather than the viewport. Look it up
        // from the DOM: the list's $el may not be updated yet when its element is replaced
        // (buffer switch)
        let root = this.$el.closest('.kiwi-messagelist');
        this.observer = new IntersectionObserver(this.onIntersection, {
            root: root || null,
            rootMargin: ROOT_MARGIN,
        });
        this.observer.observe(this.$el);
    },
    beforeDestroy() {
        this.disconnect();
    },
    methods: {
        onIntersection(entries) {
            if (entries.some((entry) => entry.isIntersecting)) {
                this.isVisible = true;
                this.disconnect();
            }
        },
        disconnect() {
            if (this.observer) {
                this.observer.disconnect();
                this.observer = null;
            }
        },
    },
};
</script>

<style>
/* Reserve some room for a preview that has not loaded yet so that the list height, and which
   previews are near the visible area, are closer to what they will be once loaded */
.kiwi-lazyembed--pending {
    min-height: var(--kiwi-lazyembed-placeholder-height, 150px);
}
</style>
