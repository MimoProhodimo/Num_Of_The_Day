const AppNotify = {
    async ensurePermission() {
        if (!('Notification' in window)) return false;
        if (Notification.permission === 'granted') return true;
        if (Notification.permission === 'denied') return false;
        const result = await Notification.requestPermission();
        return result === 'granted';
    },

    showToast(title, body) {
        let container = document.querySelector('.toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<div class="toast-title">${this._escape(title)}</div><div>${this._escape(body)}</div>`;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
    },

    async notify(title, body, url = null) {
        this.showToast(title, body);

        const allowed = await this.ensurePermission();
        if (!allowed) return;

        const options = {
            body,
            icon: 'logo.jpg',
            badge: 'logo.jpg',
            data: { url }
        };

        if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
                await reg.showNotification(title, options);
                return;
            }
        }

        const n = new Notification(title, options);
        if (url) {
            n.onclick = () => {
                window.focus();
                window.location.href = url;
            };
        }
    },

    _escape(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
};